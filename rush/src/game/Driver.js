// A DRIVER FOR THE TESTS: holds a lane, weaves, or takes a named side road (over to its mouth, down the middle of it within
// its pace, back across at the far end). ONE driver, used two ways:
//   · tools/sim-test.mjs: the physics alone, in node, a lap in a second (is every road drivable?);
//   · the game itself (`Game.setTestDriver`, tools/lap-test.mjs): the same laps with EVERYTHING running but the picture: the
//     shows, what they fire, the sound, the HUD, the rivals (does anything in the game throw when a car really does that?).
// The owner, of a show that threw the moment a car left a ramp, which no test had done with the shows running: "the driving
// tests don't run shows .. maybe they should".
import { Track } from '../track/Track.js';
import { buildPace } from './AI.js';
const pace = (p) => p._pace || buildPace(p);

/**
 * @param track the circuit
 * @param o `lateral` metres off the middle; `wobble` metres of weaving; `throttle`; `boost` (held, when there is any);
 *          `route` one of track.routes to take
 * @returns drive(car, t, dt, input) → input, with `.state` {entered, back, onRoute, lim}
 */
export function makeDriver(track, { lateral = 0, boost = false, throttle = 1, wobble = 0, route = null, brake = true } = {}) {
  const n = track.count,
    aim = route && route.holes && route.holes.length ? route.holes[1] || route.holes[0] : null,
    st = { entered: false, back: false, onRoute: 0, lim: 0 };
  const drive = (car, t, dt, input) => {
    // steer towards the target lane with heading damping
    const side = car.tx * (car.fy * car.nz - car.fz * car.ny) + car.ty * (car.fz * car.nx - car.fx * car.nz) + car.tz * (car.fx * car.ny - car.fy * car.nx);
    let target = lateral + wobble * Math.sin(t * 0.7);
    if (!route && car.path !== track) target = 0; // carried into a side road by its lane (a secret mouth on the outside of a bend): drive the middle of it, as anybody would
    const w = ((car.u % n) + n) % n;
    input.throttle = throttle;
    input.brake = 0;
    if (route) {
      // drive at the lane (or the hole), stay in the middle of the route, come back across at the far end
      if (car.path !== track && car.path !== route) {
        target = 0;
      } // fell into something else on the way
      else if (car.path === track) {
        if (st.entered) st.back = true;
        else if (route.entry && route.flags[0] % 2 === 0 && w > route.entry.u0 - 220 && w < route.entry.u1) {
          // a road that begins in the air beside a jump (a deck beyond Broken Span): over to its side of the ramp before the lip
          target = route.entry.side * 14;
        } else if (route.entry && w > route.entry.u0 - 130 && w < route.entry.u1) {
          target = route.entry.side * (track.halfWidth[Math.floor(w)] + (w > route.entry.u0 - 8 ? 6 : -1.4));
        } else if (route.ramp && w > route.ramp.u0 - 230 && w < route.ramp.u1 + 2) {
          // a ramp standing in the road: straight at its foot
          if (route._lat === undefined) {
            const G = new Track.Frame();
            track.locate(route.pos[0], route.pos[1], route.pos[2], route.uA, G);
            route._lat = G.d;
          }
          target = route._lat;
        } else if (route.holes && route.holes.length && w > aim.u - 150 && w < aim.u + 3) target = aim.a;
      } else {
        st.entered = true;
        st.onRoute += dt;
        const lim = (st.lim = pace(route).pace[Math.min(route.count - 1, Math.floor(car.pu) + 3)]);
        if (brake) {
          input.throttle = car.speed > lim ? 0 : throttle;
          input.brake = car.speed > lim + 2 ? 1 : 0;
        }
        target = car.pu > route.jOut + 3 && !route.fall ? route.exit.side * (route.halfWidth[Math.min(route.count - 1, Math.floor(car.pu))] + 5) : 0;
      }
    }
    // (on a road with no rails and nothing beside it, the roofs of a market, the driver holds the middle as closely as a person would)
    input.steer = Math.max(-1, Math.min(1, (target - car.a) * (car.path.fall ? 0.3 : 0.06) + side * 2.2));
    input.boost = boost;
    input.handbrake = false;
    return input;
  };
  drive.state = st;
  return drive;
}
