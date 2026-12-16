# E2: Wake's whale must swim (helper w-whale)

Working copy /home/claude/w-whale. Report kept as the work goes.

## Every whale-like thing on Wake (from the code)
- `whaleback` (scenery/Leviathan.js `def('whaleback')`, shader `anim: 'bob'`): a rigid back awash. Placed ONCE by Wake.js
  (3d, the lead left of the ramp near s 1196, scale 0.72) and up to 60 times far out at sea by Leviathan.js `_horizon`
  (900-3000 m from the middle, scale 0.7-1.5). Its blow is a CONSTANT `_smoke` fountain at a fixed point (Wake.js, the
  `_emitters('whaleback', [0, 2.4, 9])` call). It never goes anywhere: `bob` lifts it 0.45 m and rocks it 4 degrees on a
  sine. THIS is "just kinda bobbing": the only whale that stays on one spot and only heaves.
- rolling leviathans (`this.rollers`, `_mover('leviathan')`, Wake.js): rigid, travel 150 m on a sine and pitch. They move.
- breach leviathans (shows/breach.js): rigid, jump an arc over the gap. They move.
- fin calves (Creatures.js rig `fin`, The Pack): a rig with back, fin and flukes. They move.
- `whale` (whole, 66 m): placed nowhere.

## Reference (frame by frame, his Chrome, Wikimedia Commons clips stepped at 0.25 s)
- `Humpback whales in Boston.webm`, 28.5-33.25 s, a BREATH: 28.5 head breaks, blow starts at once; 28.75-29.25 blow at full
  height (bushy column), head flattening; 29.5-30.25 blow drifts and thins, back comes up behind the head; 30.5-32.25 back and
  fin roll up and forward, fin highest at about 31.25-31.75 (3 s after the blow); 32.5-33.0 back arches (hump before the stock)
  and goes under; 33.25 gone, a smooth footprint left. 4.75 s from blow to gone (whale ~14 m).
- `Boston Whale Watch Aug 2009.ogv`, 12-20.5 s, a SOUNDING: 12-16 back and fin roll low (4 s); 16.25-17.25 back arches high
  (about 1 s); 17.25 flukes appear, trailing edge first; 18.0-19.25 flukes up, near upright, pale undersides to the camera;
  19.5-19.75 slide straight down; 20+ only the footprint. 2.5 s from flukes first showing to gone.
- Timings carried to the game's whale (27 m at the lead's 0.72, about twice the humpback: times x1.4 by similarity): breath
  blow-to-gone about 7 s; sounding about 9.5 s, flukes up about 2.5 s.

## Change (first pass, built and seen on his card)
- `whaleback` rebuilt as the whole animal with a STRAIGHT spine (rings every ~1.5 m so it bends smoothly), anim `whale`.
- `LIFE.whale` (vertex shader, added from Leviathan.js; SceneryBase.js now exports `LIFE`): the head follows a path through
  the surface (climb, turn over, go down), every point of the body follows where the head has been, spine laid out by summing
  angles from the nose (no stretching); a sounding also turns the rear up so the stock lifts and the flukes stand. Rounds of
  58 s: breath, sounding further on, turn under water, back the other way 5 units to the side, breath, sounding. Hidden (all
  vertices to one point) while under between rounds. Time-based on the shaders' clock.
- `whaleState` / `whalePoint` (JS twin made from the same table): blow at the beat the blowholes clear, foam along the
  waterline, water off the flukes; with the show's `fx` (the circuit's own particles). Old constant `_smoke` spout removed.
- Placement: every whale only where its whole line is open deep water (Leviathan `_whaleFits`). Lead whale: line laid along
  the lead left of the ramp (centred near s 1166, o 21), clear of floe, road and piers, bergs. Far whales: 25-26 (was 39), the
  rest no longer fit their line in open water.

## Second pass and final look on his card (16 December)
- Blow: a mist alone read as a faint wisp against the ice; now a dense white core (FOAM) plus a broader mist (MIST), 60 puffs.
- Foam rate raised; fluke chord 2.3 -> 2.9, undersides paler (white with dark margins); sounding bend 0.75 -> 0.95 (flukes higher).
- AFTER, real time, lead whale, side camera 50 m: blow column at the head as it breaks (0.5 s), head and back (1.8 s), back
  and fin (3.7 s), back arching under with the fin last (5.5 s), gone with foam footprint (7.5 s). Matches the reference
  timings scaled x1.4.
- AFTER, sounding from behind: back and fin with arch (16.6), stock up and flukes appearing with spray (17.8), flukes up with
  water falling off (18.9), flukes up, pale undersides (20.0), gone, footprint (21.2).
- BEFORE (published index.html, same spot, same kind of camera, 4 frames 1.5 s apart): the whole back, fin and flukes lying on
  the water, identical in every frame apart from the heave: the fault he named.
- Cost: whale 1366 triangles (about 980 before: twice the rings so it bends smoothly), 26 copies (39 before) = 35.5k triangles
  in all (38.3k before); 2 draws for the batch (its squares), no new draw; no shadow. Vertex shader: 16-step sum per vertex,
  twice (normal and position); ~1900 vertices a copy. CPU: whaleState per whale within 1400 m a frame, a few whalePoints for
  foam; nothing measured with prof (no feature switch for it).
- `flock /tmp/cloud.lock node tools/check.mjs quick wake`: all clear.
