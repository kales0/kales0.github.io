# Headlamps by day: switched on measured brightness (BUILT, published 15 December as 1797313830-a3f0)

The owner, 14 December, of a first version that switched lamps inside `pipe` and `cave` stretches: "why are we doing stupid
logic by type of track section this implementation is terrible ... can't we just have some measure of brightness for a area
and it turns on if it is not bright enogh ?" and "section based logic is dumb what if I chose to move a thing to suddenly be
in a cave, would you edit the rule for that seciton and it fucks over every map?". He left the method to the assistant
("you decide the best path"). `Game._darkAt` (by kind of section) is removed.

## How it works now

- THE METER (`render/PostFX.js`, `METER_FRAG`, `meterRT`, `meterMat`): one pixel. Three bands of the picture before exposure,
  48 samples each: top (what is overhead and far off), middle (ahead at eye height), low (the road). Drawn one frame in eight
  while `post.meterOn`; read back without waiting (`renderer.readRenderTargetPixelsAsync`: a pixel-pack buffer, a fence, a
  polled wait; WebGL2 core, the same in Firefox). The answer lands in `post.light = [top, mid, low]`; a reading not back in
  240 frames is abandoned.
- THE RULE (`Game._dayLamp`, constants `LAMP` at the top of `Game.js`): the measure is the geometric mean of the top and
  middle bands. Smoothed on a log scale, fast when it falls (0.2 s), slow when it rises (1.2 s). ON under 0.085 (after at
  least 1 s off). OFF once it has been over 0.125 for 3 s without a break and the lamps have been on at least 6 s. All in
  seconds, never frames. No reading ever (a browser that cannot read back): lamps stay off by day.
- Nothing in it knows the circuit, the section or the place. Night circuits are untouched (lamps always on). In the
  avalanche the lamps also light whenever the whiteout is over 0.08 (`wo > 0.08` in the frame), which he accepted: "the
  headlamps would be hitting the snowy fog so visiblity will be bad regardless".
- Rivals' beams by day follow the player's lamp state (`_lampSt.on`).

## What was measured (his card, Chrome, High, 15 December)

- Calibration, a reading every 40 m round every circuit from both seats, lamp off: darkest by day in the open Frostbite 0.137,
  Rapids 0.14, Wake 0.181 (so the lamps cannot light there outside the avalanche). Cinder: Magma Dive 0.038, Glowstone Deep
  0.061. The Deeps: long stretches 0.04 to 0.06, median 0.094. The lamp's own light raises a dark reading by 10 to 30 %.
- Driven laps with the final numbers: Cinder ON 2910 / OFF 3532, ON 5495 / OFF 7196, ON 7436 / OFF 8957. The Deeps (test
  driver on the side roads): ON at 111 m, OFF at 11,674 m, ON again at 12,521: lit for nearly the whole lap, because the
  canyon reads under 0.13 nearly everywhere. Stills with the lamp forced on and off at 600, 3800 and 9500 m show little
  difference from the chase camera: the lamp's pool is modest there.
- Cost: 0.005 ms for the meter's pass, 0.02 ms for the read (worst 0.1 ms), one frame in eight; answers back in 0 to 1 frames.
- Cloud: `check quick` clear on all eight; `lap-test frostbite boost` passed (before the last change to the glow's shape).

## Not verified

- Nothing of this in Firefox (the read-back is WebGL2 core there; not run).
- No driven lap on Frostbite, Rapids or Wake with the final build (the calibration says the lamps cannot light).
- The owner has not seen it. If he finds the Deeps' lamps on all lap wrong, the lever is `LAMP.on` / `LAMP.off` (lower both),
  not a rule about the Deeps.
