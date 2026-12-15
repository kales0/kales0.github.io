# Cars, cameras, driving, rivals

## Now

Known current on 14 December (the rest is below, undistilled):
- The headlamp's light sits 0.15 m ahead of the foremost point of the bodywork (`CarModel.front`, measured at build), at lamp height. It was inside the car.
- Night circuits (skies dusk, orbit, armada): lamp always on, dipped in a whiteout. Day circuits: lamps switch by KIND OF SECTION (`Game.js _darkAt`), which the owner rejected; the replacement is planned in `issues/headlamps-by-brightness.md`.
- The cockpit's shaders are built at load (`game/Warm.js`), so the first switch to the seat view builds none.
- Free camera: Shift+Alt+C in a race (out with the same, or C). Every car keeps lapping but nothing counts; cars are put back on
  leaving. Flies at 90 m/s: mouse looks, W A S D, Space up, Ctrl down. Held to 60 fps. None of the driver's screen effects apply.
  The box at bottom left gives the place, metres round the lap and x y z. `tools/freecam-shot.mjs` takes stills through it.
- The game never pauses itself (no pause on a hidden tab, by his request). A paused race redraws 4 times a second.
- Offered and unanswered: the turning car on single-race results (Grand Prix has it).

Not yet distilled. The notes below were sorted here by a script from the dated log, oldest first; a later note overrides an earlier one. When this subject is next worked on, write what is true now in this section and delete the notes it replaces.

## Notes from the old log

### 2026-12-07-and-before · 4d-5 — after `1796610676-da50`

- The Stalwart's deck has no boost strip (so there is time to look up at the fireworks); the strip is on the 45 m straight before her bow.


### 2026-12-07-and-before · 4d-6 — after `1796613661-73c0`

- **Wakes at speed**: `WaterInteraction` keeps its map in the water's own coordinates (world less the drift `dx, dz`), so carrying it downstream never resamples it. Shifting it a fraction of a texel a frame blurred a moving car's wake to nothing at high frame rates (only a parked car's, re-stamped in place, survived). Stamps are laid down per metre of water gone through, not per frame; a parked car's is faint by design. Rear wheels throw spray (`Game.sparks`).

- Tools: `chase-shot.mjs` (car from behind, following its own up), `eval.mjs`, `closure.mjs`.


### 2026-12-07-and-before · The Outlands Cup is gone

- Wakes fade in about a second (tau 1.2 s); rivals' wakes at speed are laid at a third of the strength. Look-behind works in the chase view (the arm cuts to the front of the car).

- The foam map multiplies every stamp by min(1, dt*16) (for once-a-frame stampers). Car stamps are weighed per metre, so Game divides that back out (`un`): scaled twice, a parked car's wake was nothing above about 60 fps.

- Rivals' driving wake lines are the same strength as the player's (the x0.66 is gone). Only the player has the bow V.


### 2026-12-08 · 4e · Audit, 8 December 2026 (read `AUDIT.md`)

- **Before every publish: `node tools/check.mjs quick`.** Before anything that touched a road, terrain or physics: `node tools/check.mjs full <circuit>`. Known findings: `tools/check-known.json`.


### 2026-12-09 · 4n · The circuits' pictures are staged shots, and how each was taken is on record (9 December 2026)

The pictures on the course select and Grand Prix screens (`src/ui/thumbs.js`, 640×360 JPEGs) are no longer a view straight down the road. Each is a **staged picture**: the camera rides beside the cars, off to one side, as they come up to a named part of the circuit, and the picture is taken as they reach it, so whatever that place does when somebody comes is happening in it.

"at": "anchor | side,up,back | ahead,across,up | lens | run-up | speed"
      anchor            a feature's name and how far through it (`Harbour Slalom@0.3`), or a fraction of the lap
      side,up,back      where the camera is from the middle car, in metres: to its right (negative: left), above, behind
      ahead,across,up   what it looks at: a point that far on along the road, that far to its right, that far above it
      lens              field of view in degrees (52)      run-up  metres before the anchor that the cars start (260)      speed  m/s (62)


### 2026-12-09 · 4o · Obsidian Deeps rebuilt from nothing (9 December 2026, the long session)

- **Several lines through an open area**: `b.guideAlt(left, right)` → `track.guideAlt`; rivals whose `laneBias` is well off centre take the left or right one, the rest the guide.

- **A road got on to by a ramp standing in the circuit** (an offset route with `kind: 'roof'`, `ramp: [from, to]` metres): `route.ramp` (the circuit's samples where the foot is), `route.fall` (off its edge is back on the circuit, in the air: `Vehicle._locate`, `evFall`). Rivals make for the foot (`AI.js`, `_ramp`). It has no lanes and opens no rail.

- **A road that begins in the air beside a jump** (a turtle route with `air: true`): it starts full width at the mark, beside the circuit's own flight; its builder calls `b.fly(metres)` (the rest of the same flight, at the speed the circuit's cars have there) and then lays its landing. Nothing new in the physics: the circuit's own half-width is narrowed over the gap (the layout does it, see `deckA`), so the ordinary "crossed the open edge of the lane" test hands the car over in mid-air. `forksStep` stands no gantry over one. `tools/sim-test.mjs` lines the car up on the ramp for these, and holds the middle more firmly on a `fall` road.

- **Broken Span's towers** have buttresses, blind arches and slits of light; and **the deck now falls just AHEAD of the car** (`LEAD` 165 m in the show): from the ramp and then from the air you watch it go, length after length. (It used to fall away underneath, where nobody in a cockpit can see.)


### 2026-12-09 · 4p · Obsidian Deeps after the owner drove it (9 December 2026, later)

**The vents' behaviour was rewritten** (`shows/deeps.js`). Each vent has its own height (0.5 to 1.45 of the standard, so the plumes run from a quarter to twice the old height) and its own habit: 42 % throw nothing, 36 % a stone or two now and then, 22 % everything they have (3 to 8). They go off on their own clocks (2 to 7.5 s apart with somebody near, 5 to 13 s otherwise), each time for a different while and to a different height; the one thing left of "as you arrive" is that a thrower may go as you come to it, half the time. A rock goes any way round the compass, 9 to 80 m, 55 % pebbles (0.3 to 0.8), 35 % middling, 10 % the size of a car; a path that would pass through a road or end on one is thrown away and another tried (`lob`: `S.roadNear` at nine points along it), so some go over the road and none come down on it. One that hits rock breaks there; one that reaches the fire makes a crown in proportion to its size. Ninety can be in the air at once (`NR`).

**Grey frames.** A frame washed grey, seen twice in stills and surely seen by the owner: the heat haze (`HEAT`, a big soft disc) of a vent or of a fall's foot, with the camera inside it. Vents in the slot emit none; a fall's foot emits none within 55 m of the camera (`splash(…, haze)`).


### 2026-12-09 · 4q · Obsidian Deeps, the owner's second drive (9 December 2026, later still)

- **Walls may bend and vary in thickness**: `b.wall(…, { shape: { a: […], r: […] } })` (TrackBuilder) → `o.sa`, `o.sr`, `o.rm`; `Vehicle.step` and `AI.js` read the wall as it is where the car is. A wall with no shape is as before.

- **One terrace is dead straight** (`roofLat` −30, from 100 m to 690 m) and its roof is the Rooftops. Streets A and B run along it for the first 130 m (nothing at either edge but the drop), other houses stand against it through the middle (kind `side`: taller than it, so they are its walls; to a car they are a rail: the route sets `RAIL` and opens `OPEN_L` / `OPEN_R` only where `BAZAAR.walled` says there is no house), and street A at about 290 m and street F at about 600 m go UNDER it: the terrace is cut on the skew as the street cuts it, and the roof goes over on a stone arch (`roofbridge`).

- Rivals' lines are streets B (the guide), A and C (`guideAlt`).

**Spitfire Coils** lost its last three bends for **the Blowhole**: a strip, a ramp and 120 m of air over three vents in a row across the slot, which all go as the first car leaves the ramp (`st.blow` in the show). The 12th bend became 40° and the run is 410 m, chosen (the same way as the bends were) so that the lap beyond did not move; what the jump gains in height is given back over the Weave.

- **The vents are on the inside of the bends** (`inside` in `_plan`; the gutter is on the inside too): on a road banked nearly on its side the outside is under the car.


### 2026-12-09 · 4t · A survey of the whole lap, and what was built from it (9–10 December 2026)

- **The Wyrm** (scenery `_wyrm` finds the place and lays the path; show `st.wy` moves it; props `wyrmseg`, `wyrmhead`): forty-four joints and a head, eight metres through and about 340 m long, going round a closed path at 17 m/s: over the road left to right (26 m clear of it at the middle), down into the lake, round under it, back over the road 70–160 m earlier, round again. The path is longer than the Wyrm, so some of it is always in the air. Placed where the road is straight and level, the lake is open both sides at both crossings (`legs`: the arches may be lopsided) and no other road passes over (NOTE `roadNear`'s reach in height is the road's half width plus the search radius: ask well above, narrowly). At s ≈ 9730 now. Two instanced meshes and one head; not drawn or moved when the camera is more than 1.9 km off.


### 2026-12-10 · 4u · The last third reshaped; eruptions; a lake that moves; geode masonry; high flag lines (10 December 2026)

- More boost strips after the Cauldron on all three ways (`lane`/`lanes`: note `lanes(back, …)` must fit inside `back` or it throws).


### 2026-12-10 · 4v · The Cinderback; a continuous roll through the Coils; smoke on the lake; the mesa filled (10 December 2026)

**Smoke on the lake** (render/Lava.js `mistMaterial`; made in `_fire`): three level sheets 1.6, 4 and 7.5 m over the lake, drawn round the camera, each a drifting pattern of wisps; a higher sheet shows what the lower showed 3.5 s before, thinner, so it is seen to rise and thin. Not within 30 m of the eye, gone by 900 m, faded edge-on. At most a third opaque, and only in the wisps.


### 2026-12-10 · 4w · The start line rebuilt; the Cinderback's roar (10 December 2026)

- Six spatter cones behind the stands (`this.startVents`); the show sets one off every second or so while the camera is within 700 m.

- CHECKED: float check clean and full audit only the market's entries (both on the build before the cones were taken out of the bowls; nothing else moved after); sim-test 11/11; `check quick` all 8 circuits, and deeps again on the build published; the other circuits' fingerprints unchanged, deeps saved. Stills of the start from the seat and from a standing camera. NOT checked: race-test was not re-run for this (nothing a car touches changed); the roar has not been heard; frame cost at the start with the fires was not measured.


### 2026-12-10 · 4y · Ten things from an afternoon of his playing it (10 December 2026)

6. **"this split is missing boosts for the start of the middle and right tracks"**. Two strips on the Gorge road after `triA`, two on The Cut's second straight.

7. **"some spots on the map have boosts overlapping"**. `apart(b)` in the layout: on this circuit and its routes a strip that would lie on one already there, or within eight metres of its ends in the same lane, is not laid.


### 2026-12-11 · 4aa · The lava's sounds (11 December 2026)

- `Game.js`: one branch for both. Volume `(√size · 150 | 110 / (d + 60))^0.8`, fading out between 700 and 1200 m; pan from the camera's right vector.


### 2026-12-11 · 4ad · A long round from his playing it (11 December 2026)

1. **The Long Wall** ("can we get rid of the bend in the middle .. and just keep riding the wall there continuous, then continue the bends .. so the car will stay banked to the right for longer, riding the left wall"; "add some more boosts to this part"). In the Coils a right bend of 90°, a kink of 35° left and a right bend of 80° are ONE right bend of 135°: 616 m, one curve, one bank (68°). Its radius (261.371) and the 18.083 m of straight after it were solved with the builder itself so that it ends where the three did, to the millimetre and on the same heading: nothing beyond it moved. Its curvature eases in and out over a tenth of it (`ease: 0.1`). Four strips along it, across the road in turn, and one in each of the two bends after. The roll-from-bank-to-bank code now allows for a straight between two bends (`jn`).

2. **The Blowhole, longer** ("the gap jumped here always felt a bit too short, could the jump start a little earlier .. and end a bit later .. more air .. lots of fire .. take some freedom"). 120 m off a 10° ramp at 110 m/s (1.1 s in the air) is 200 m off a 14° ramp at 116 (1.8 s, twenty metres up at the top). The lip is 38 m nearer the last bend, the landing 42 m further on; the road beyond stands 30 m further along that heading and the lap closes on its flex (B 82→71, E 46→69; every route still closes with nothing left over). Scenery: a GAUNTLET, three rows of three throats down the flight (`this.blow.rows`). Show: the approach and the blast as before off the first row; nine more blasts running ahead of the car; the second and third rows each go as the car comes to them (left, right, then the middle one under the car); from each row's two outer throats a rope of lava thrown up and inward, so the car flies under THREE ARCHES of it; a gate at the landing and one behind it; sixty rocks; all timed to `B.Tf`.

15. **Trucks** ("wanna park some alien trucks and things in these spaces"). `BAZAAR.lots`: two strips against the kerbs from 74 to 12 m before the market, each a wall to a car. On them: haulers, tankers, trikes (new props) and freight sleds, nose in.


### 2026-12-11 · 4ae · The same day, from the build of 4ad (11 December 2026)

1. **The Blowhole's throats** ("this was supposed to be explosions and fire launching out of the lava but you raised the rock up to track height which makes it not look like a big gap we are jumping over, kinda defeats the purpose"). 4ad's throats were chimneys as tall as the flight. They are squat cones three to five metres high on the floor of the slot, forty metres under the cars. Everything now comes UP out of the lava: every blast goes off at the floor with a jet of fire thrown from it to the height of the cars (`jet`); the columns are thrown as high as the flight is; the arches are thrown from the floor (two seconds to their tops, so they start that long before the car).

7. **A shop in the road** ("can you add 1 small shop here .. so it obscures the view of roof a little"). `BAZAAR.kiosk` (40 m along, 23.5 m left of the middle): a wall to a car; prop `kiosk`. Six metres to the right of the line up on to the roofs, seven to the left of the street beside it.


### 2026-12-11 · 4ag · "game broke when I hit this jump": a still picture with the race going on behind it (11 December 2026)

He, of the build of 4af, with a screenshot from the start of the Spitfire Coils at 0:36: "game broke when I hit this jump .. I was seeing text move on screen still and popups appear and hearing the engine .. but the car was stationary on my screen (render not updating?)".


### 2026-12-11 · 4ah · The freeze, found: the Blowhole's `jet` was used before it was made (11 December 2026)

- **Why nothing run in 4ae caught it.** `sim-test` and `race-test` drive without the shows; `check quick` loads and looks at a frame; the stills of 4ae were of the throats before a car left the lip. Nothing took a car off the lip with the shows running.

- CHECKED: `drive-watch deeps 1750`: the real game, the car off the Blowhole's lip and landed, picture changing, no errors; stills from 1470 to 1669; `check quick deeps` clear; deeps' fingerprint the same.


### 2026-12-12 · 4ap. Far versions are the near ones' shapes (12 December)

- Checks: `check quick` clear on all eight; all load at High; `lap-test boost` PASS, nothing thrown, on all eight;
  `inside-out` clean; `zfight`: nothing new. NOT re-run: float, bury, clash, motion audits on the merged build.


### 2026-12-12 · 4at. Narrative placement, the lifter, the pier in three (12 December, seventh round)

- Published (interim: lifter, rocket placement, shuttles, tank footprint, pier in three) as `1797109308-e64d` (build name `tpy9zf`). Checks: check quick clear on all eight; lap-test boost PASS on solstice, cinder, frostbite, rapids, starfall; float audit of solstice clean in four strips; clash: nothing new; zfight and inside-out clean for the lifter and the pier. (Script times in lap-tests are not comparable while helpers run: load average 11 on two cores.)


### 2026-12-12 · 4av. Rapids and Wake round 7, Starfall and Dreadnought round 8 (12 December, late)

- Checks: `check quick` clear on all eight; `lap-test boost` PASS, nothing thrown, on rapids, wake, starfall, dreadnought.


### 2026-12-12 · 4aw. Cinder and Frostbite round 8 (12 December, late)

- Checks: `check quick` clear; `lap-test boost` PASS on cinder and frostbite, nothing thrown.


### 2026-12-13 · 4ax. Solstice and Deeps round 8 (13 December, early)

- Checks: lap-test boost PASS on solstice and deeps, nothing thrown; all eight load.


### 2026-12-13 · 4ay. Starfall and Dreadnought round 9; the fork gantry (13 December)

- Checks: `check quick` clear on all eight; lap-test boost PASS on starfall and dreadnought; inside-out clean on solstice,
  starfall, dreadnought; zfight: nothing on the new x_ parts.


### 2026-12-13 · 4ba. The interceptor (13 December)

- Checks: check quick clear, lap-test boost PASS on solstice and dreadnought, zfight and inside-out clean for it.


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

- The car's cockpit nose insets (STAR-G8/CIN-G7), the speed lines and blur (SOL-G1), the boost flash (flashFx 0.22): the
  owner's call, untouched.


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

- STARFALL: the `keel` prop is lit pale by the headlamp in the Sunfields jump gaps (s 2960/3410/3830: darken or move it);
  s 2400-2460 open; loop deck underside and lattice barrier (TrackMesh U5) not done.


### 2026-12-13 · 4bh. ROUND 14 (13 December, evening): decals, fewer triangles, and what a frame really costs. Built on 4bg.

- The crowd was never watched from the chase camera while driving; the 6 m step may show there (`STEP` in SceneryBase).

- SOLSTICE: H15 (Amber Hairpin trees read as blobs and cones: wants cut-out leaf cards, a `leafcard` cell); the red shapes at
  s 420-480 are the island's LAND under the Solar Crown (flat dark red, stair-stepped shore: land shading); crownpylon leg
  ends not looked at; brown block shapes on the car's nose at noon (the nose is the owner's).


### 2026-12-13 · AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)

- BOOST PADS (render/TrackMesh.js): round 13 had cut a road pad to thin outlines at a third of its light on a dark grating
  in a raised frame. The owner: "used to be bright but they are weirdly dark now"; "they also read more as like holograms or
  something digital on the ground and was gamified and I was fine with that .. a raised edge .. would be a hazard to the
  cars". A road pad is LIGHT ON THE ROAD again: whole bright chevron bands, pulsing, a line down each edge, and NO built parts
  (`fixture` is called for launch runways only). Do not rebuild pads as objects.

- DISTANCE FLICKER, more: forcing the picture's scale to 1.41 by hand did almost nothing because High caps the picture at
  2560x1440 (`maxPixels`), which is about the owner's window already; and `__review.flicker` varies run to run by a factor of
  five at the same place (something passing through the view), so it cannot yet tell a fix from noise: fix the measure first
  (a fixed camera, the shows stopped, several runs).

- Published: `1797178427-a4ca` (over `1797176841-57c2`). check quick clear on 8; lap-test starfall boost PASS.

- Published: `1797179331-78c4` (over `1797178427-a4ca`). check quick starfall clear; lap-test starfall boost PASS.

- Published: `1797179706-b554` (over `1797179331-78c4`). check quick starfall clear; lap-test starfall boost PASS.

- Published: `1797180426-34f8` (over `1797179706-b554`). check quick starfall clear; lap-test starfall boost PASS.

- Published: `1797180855-53be` (over `1797180426-34f8`). check quick starfall clear; lap-test starfall boost PASS.

- Published: `1797181106-2788` (over `1797180855-53be`). check quick starfall clear; lap-test starfall boost PASS (before the last two small changes).

- Published: `1797181309-7a08` (over `1797181106-2788`). check quick starfall clear; lap-test starfall boost PASS.

- Published: `1797181762-0de7` (over `1797181309-7a08`). check quick starfall clear; lap-test starfall boost PASS.

- Published: `1797181904-94d9` (over `1797181762-0de7`). check quick starfall clear; lap-test starfall boost PASS.

- THE PARKED SHIPS, THIRD AND FOURTH CORRECTION (the owner: "why did you place 1 inside a wall .. why can't you put all 3
  where I told you to?"; then "those 3 parked ships can be closer together, why is the left one almost in the wall and the
  right one almost falling off"). "THE WALL" HE MEANT IS THE TOWER STANDING ON THE PIT APRON AT ABOUT z = -165, not the
  portal's leg at -132 (the coordinator guessed, and put a ship's stern inside the tower). His three places are the three
  beyond that tower: they are at z = -197, -224, -251 now (u 98.5, 112, 125.5; 27 m apart), clear of the tower and of the
  deck's end; seen from above. One more stands at the end of the other row (side +1, z = -224): NOT looked at from above.
  LESSON: when he points at a place in a picture, FIND THAT PLACE IN THE WORLD WITH THE CAMERA before placing anything, and
  show him a still from his own angle.

- CORRECTION (the owner): THE PARKED SHIPS' RAMPS ARE VISIBLE FROM THE CAR. Every note above that says they are hidden behind
  the barrier, or that the ships need pads or an opening in the barrier, is WRONG and is not to be acted on. The coordinator
  judged from one still taken with a hand-placed camera low against the barrier, not from the game's own cameras, and forgot
  the chase camera. Nothing is to be changed there. To judge what a driver sees, use the game's driver and chase views along
  the whole approach, not one hand-placed still.

- Published: `1797184615-8b42` (over `1797184221-d43a`). check quick starfall clear; lap-test starfall boost PASS.


### 2026-12-14 · 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

- Rivals close up in motion with the car batches on (they are off). Starfall and Dreadnought at night. Low on Starfall,
  Rapids, Deeps, Dreadnought.


### 2026-12-14 · (no heading)

### RULE from the owner (14 Dec): no behaviour by KIND of section or NAME of circuit in shared code
"well section based logic is dumb what if I chose to move a thing to suddenly be in a cave, would you edit the rule for that seciton and it fucks over every map? think more about this, don't have a narrow view when planning". A difference is either MEASURED from the place (brightness, roof, water) or DECLARED as a value in that circuit's own file; never a test on kind or name in shared code. The places that break this today are listed in `issues/headlamps-by-brightness.md` (two are my own circuit-name tests in TrackMesh.js from this day). Not to be changed unasked.
