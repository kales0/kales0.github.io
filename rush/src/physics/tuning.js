// All handling numbers in one place. Units: metres, seconds, radians.
import { G_AIR } from '../track/constants.js';

export const TUNE = {
  gravity: G_AIR, // free-fall gravity (must match the authored jump arcs)
  magnetGravity: 48, // pull towards the road in magnet zones
  magnetRange: 9, // how far above the road the magnet reaches
  magnetSnap: 1.3, // hard stick distance while riding a magnet zone
  magnetSlope: 0.32, // how much real gravity still tugs along a magnet road

  topSpeed: 84, // m/s on the flat, no boost
  boostSpeed: 112,
  engineAccel: 36,
  boostAccel: 70,
  overspeedBleed: 0.42, // 1/s decay of speed above the current top speed
  brake: 62,
  reverseSpeed: 16,
  coastDrag: 0.06, // 1/s
  rolling: 1.5, // m/s²

  steerRateLow: 2.0, // rad/s yaw at low speed
  steerRateHigh: 0.92, // rad/s yaw at boost speed
  steerInSpeed: 7, // 1/s input smoothing (keyboard)
  steerOutSpeed: 9,
  grip: 11, // 1/s slip-angle recovery
  latAccel: 50, // m/s² the tyres can deliver before the car slides wide
  magnetGripScale: 1.7,
  driftGrip: 2.2,
  driftLatAccel: 20,
  driftSteerScale: 1.55,
  scrub: 0.35, // speed lost to slip
  iceGrip: 0.34, // slip recovery on ice, as a fraction of tarmac
  iceLatAccel: 0.55, // cornering force on ice, as a fraction of tarmac

  airSteer: 0.55, // rad/s yaw authority in the air
  airStrafe: 16, // m/s² lateral nudge in the air
  launchAccel: 95, // launcher authority

  carHalfWidth: 1.15,
  railBounce: 0.35,

  boostDrain: 0.2, // meter per second while boosting
  padTime: 1.5, // seconds of boost from a pad
  padKick: 10,
  driftChargeTime: 2.2, // seconds of drifting for a full mini-turbo
};

export const DISPLAY_SPEED_SCALE = 3.6 * 1.15; // m/s -> "km/h" on the dash (a little showmanship)
