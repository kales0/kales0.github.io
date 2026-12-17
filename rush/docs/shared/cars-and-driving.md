# Cars, cameras, driving, rivals, the free camera, headlamps

## Now

Distilled on 15 December 2026 from every note sorted into this file from the old log (all read, none left below), checked
against `src/render/CarModel.js`, `render/CameraRig.js`, `physics/`, `game/` and `Game.js`. Edit this in place when the
subject changes. The raw notes by day are in `../archive/`. Most of what the sorting script had put here was about one
circuit (Obsidian Deeps and Starfall above all): it is no longer here and belongs in those circuits' files. The owner's
taste for cars and cameras is in `../02-owner-rules.md` ("Cars", "Cameras").

### His call only: never change unasked
- THE CAR'S SHAPE, ITS COLOURS AND THE COCKPIT NOSE. The review rounds on his card left them alone on purpose: the cockpit
  nose insets, and the brown block shapes seen on the car's nose at noon on Solstice (a reviewer's finding; the nose is his).
- Also his, and they reach the driver's seat: the speed lines and motion blur, and the boost flash (`flashFx` 0.22 on a pad).

### The cars (`render/CarModel.js`)
- Four designs, one per world, visual only, identical handling (`CARS`): Sunchaser (Halcyon), Snowglobe (Boreas), Firebrand
  (Kessra), Wishbone (High Orbit). Eight paints (`PAINTS`). The grid is the player and seven rivals, the rivals' designs dealt in
  turn (`Game._initActors`).
- The player's car is drawn by its own meshes (its front wheels steer; from the seat it is not drawn and the cockpit is).
  While the car itself is not drawn a proxy casts its shadow; the proxy is drawn into the shadow maps only.
- THE SEVEN RIVALS ARE DRAWN AS SIX INSTANCED MESHES for all of them, one a material (the "fleet"), and their bodies as one
  instanced draw in each shadow cascade. Each mesh holds all four designs and the vertex shader drops the other designs'
  triangles. It is ON. `__review.feature('fleet', false)` draws every car by its own meshes again, to compare. On the triangle
  count it reads 5 to 17 % high (the dropped designs are counted, never drawn). A first try with three.js BatchedMesh cost
  time and was replaced: his card runs WebGL through ANGLE on Direct3D 11, which has no multi-draw.
- A car shown with its fire lit (garage, main menu, winner's step) goes through `UI._burners`: one look for all of them.
- One headlamp colour on every design, a warm white (`HEADLAMP` in CarModel.js: "I think headlamps can all use the same color
  for each car"); tail lights and light strips stay each design's. Every picture of a car outside a race is lit by one rig
  (`render/CarLight.js`).
- `CarModel.front` is how far the bodywork reaches ahead of the car's middle, measured when the car is built.

### Cameras (`render/CameraRig.js`)
- Two views: chase (the default since 17 December) and cockpit; the camera key (C) changes between them. The hood view was taken
  out on 17 December: "can we remove nose camera, third person or cockpit is cycled with c, no third option" (a saved
  'hood' becomes chase); look-behind (V) works in the chase view too
  (the arm cuts to the front of the car, it does not sweep through it). The choice is saved, and the main menu has a toggle.
- CHASE DEFAULT: "can you make third person camera on by default instead of cockpit" (17 December). An install saved before
  then is moved to chase once (`chaseDefault` in Settings); a choice made after stands.
- OPTIONS SLIDERS SHOW THEIR VALUE (17 December, "sliders need a value shown in options"): field of view in degrees, the
  volumes in per cent. A new player's field of view is 74; the chase view uses 27 less (47).
- THE CHASE CAMERA (17 December), after Mario Kart: "games like mariokart where the camera is closer, car a bit lower on
  screen .. it does make sense for boosts to make us move a bit further away so you feel it .. or somewhere between the 2";
  "I can see and appreciate the courses a but better in mariokart ... something about camera angle, height, and fov maybe".
  - MATCHED TO MARIO KART 8, measured from his reference still (the start line's squares fitted to 1.6 px): 48.7 degrees
    tall, tipped down 7.8 degrees, camera 1.8 kart-widths above the road, the kart's rear wheels 2.06 camera-heights ahead.
    Ours: 4.45 m up, 10.6 m behind the car's centre, tipped down 7.8 degrees from the car's heading; field of view the setting
    less 27 (47), plus 2 at full speed and 6 on a boost. Pulled back 0.4 m with speed and 4 m on a boost (the car shrinks to
    about two thirds, as theirs does). Measured on his card at the start: horizon 34 per cent down (theirs 35), rear wheels
    88 per cent down (theirs 86), car 14 per cent of the width (theirs 15.6). Overlay: `issues/reports/cam-overlay-mk.jpg`.
    He said after his own overlay of the first try: our car took more room than theirs, and their horizon sat higher.
  - The arm is smoothed as an OFFSET FROM THE CAR, not as a point in the world. As a world point it trailed the car by
    speed/16 a frame, so with 7.4 m set it sat 12 to 14 m back at speed (measured on his card).
  - KEPT ABOVE THE ROAD: where the road dips and climbs, the point behind along the car's heading is under the road; on
    Frostbite the car vanished. The camera is held at least 2.2 m above the road behind (`CHASE_CLEAR`, the track's `locate`),
    rising at once and settling slowly. Probe (`agents/builds/probe.js`, a segment test from car to camera against the scene):
    Deeps, Cinder, Dreadnought, Rapids, Solstice clear; Frostbite 1 frame in 406 (the car half behind the rail in a banked
    turn). Starfall and Wake NOT probed: he asked for the build first ("who cares just give me the new camera").
  - Stills, before and after: `issues/reports/cam-before.jpg`, `cam-after.jpg`.
- THE COCKPIT'S SHADERS ARE BUILT AT LOAD (`game/Warm.js _precompile`), so the first switch to the seat view builds none. His
  report: "when I toggle cameras mid race I find there is stutter when it switches to cockpit view, why is that?". Cause,
  measured: the cockpit is drawn by its own camera, which sees its own lights, so its six shaders were built on the spot (77
  programs before the first switch, 83 after, none after that). Six small geometries and one texture still go to the card at
  the first switch. NOT timed on a real card. If he still feels a hitch, or feels it on every switch, it is something else:
  ask which. (In Firefox a shader first needed mid-race stalls the frame: `firefox.md`.)
- Shake, the breathing field of view, the lean into corners and the landing spring are the driver's (`CameraRig.update`);
  the Camera shake option scales the shake. The film camera after the flag (`rig.cine`) and the menu's cameras do not shake.
- THE FOLLOWED CAR IS KEPT OUT OF THE SPEED BLUR (17 December): "when I am in first person my cockpit looks pretty crisp, so
  why is it in third person my car is blurry all the time?" The blur reprojects depth taking the world as standing still; the
  car moves with the camera, so it streaked like the road. `PostFX.carMask` (set in `Game.js` with the blur: the car's centre
  and 3 m, only when the camera is outside it) keeps those pixels sharp and keeps them out of the road's streaks. Looked at on his
  card at 380 and 464 km/h: the car sharp, no edge in the road (the sharp zone fades out 1.5 m beyond it).
- THE DRIVER'S-SEAT EFFECTS ARE FOR THE SEAT (`seat` in `Game.js`): speed blur, the boost's colour split and pinch, and the
  streaks are off whenever the film camera or the free camera has the picture. The pad or launch flash and the fade on a fall
  are off in the free camera too.
- TO JUDGE WHAT A DRIVER SEES, use the game's own seat and chase views along the whole approach, not one hand-placed still.
  The lesson is from Starfall's parked ships: one still from a camera placed low against the barrier was taken to show that
  their ramps were hidden from the car. They are visible from the car; the chase camera had been forgotten, and he corrected it.

### Driving (`physics/Vehicle.js`, `physics/tuning.js`)
- Arcade dynamics on any surface; every handling number is in `tuning.js` (`TUNE`): top speed 84 m/s, boost speed 112, a pad
  gives 1.5 s of boost and a kick of 10, a full drift charge takes 2.2 s, grip on ice is 0.34 of tarmac. The speed on the
  dash is metres a second times 4.14 (`DISPLAY_SPEED_SCALE`).
- The simulation runs at a fixed step of 1/120 s inside the frame loop with an accumulator (`DT`; at most 8 steps a frame),
  so frame rate does not change behaviour. The same tick runs behind the title and the menu (the attract race) with the
  player's car hidden; outside a race none of its events sounds, shakes or flashes (`ui-hud-audio.md`).
- THE GAME NEVER PAUSES ITSELF (no pause on a hidden tab, by his request). A paused race is a still picture: the loop drops to
  30 a second and the picture is redrawn 4 times a second.
- `Race.js`: grid, countdown, laps, positions, respawns, the ghost in a time trial, the autopilot after the flag. The start
  line is sample 62 (`START_U`).
- HOW BOOST PADS AND LAUNCH RUNWAYS LOOK is a rendering matter (`road-pads-pipes.md`, and "Said of all maps" in
  `../02-owner-rules.md`): light on the road, nothing built on a strip that shoves a car.

### Roads the car and the rivals must cope with (mechanisms; where each is used is in the circuit's file)
- SEVERAL LINES THROUGH AN OPEN AREA: `b.guideAlt(left, right)` in a layout gives `track.guideAlt`. Rivals whose `laneBias`
  is well off centre (over 0.27) take the left or the right one, the rest the guide.
- A ROAD GOT ON TO BY A RAMP STANDING IN THE CIRCUIT (an offset route with `kind: 'roof'`, `ramp: [from, to]`): `route.ramp`
  is where the foot is; `route.fall` means going off its edge puts the car back on the circuit, in the air
  (`Vehicle` sets `evFall`). Rivals choose it by chance and make for the foot (`AI.js _ramp`). It has no lanes and opens no rail.
- A ROAD THAT BEGINS IN THE AIR BESIDE A JUMP (a route with `air: true`): it starts full width beside the circuit's own
  flight; its builder calls `b.fly(metres)` and then lays its landing. Nothing new in the physics: the circuit's own
  half-width is narrowed over the gap, so the ordinary "crossed the open edge of the lane" test hands the car over in mid-air.
- WALLS MAY BEND AND VARY IN THICKNESS: `b.wall(…, { shape: { a: […], r: […] } })` gives `o.sa`, `o.sr`, `o.rm`; `Vehicle`
  and `AI.js` read the wall as it is where the car is. A wall with no shape is as before.
- A building or a parked row that stands in the road is a wall to a car: the layout puts the wall, the scenery builds on it.
- A FORK IS ANNOUNCED BY A GANTRY, never by paint (`forksStep` in `world/Extras.js`, shared by every circuit's kit). Roads
  that leave the circuit within 45 samples of each other stand under ONE frame whose legs are outside all of them (a frame
  for each fork once put two legs in the middle of the road at Deeps' Trident). The beam is a truss (`x_gantry`: four chords, posts
  and diagonals) on `x_gantryleg`, `x_gantryfoot` and `x_gantrypad`. Over it stand the boards, each on its own mast
  (`x_boardpost`), their middles 16.2 m over the road so a leaning board clears the beam: `x_ahead` over the circuit and one
  `x_fork` over each road that leaves, leaning the way that road goes. A secret route gets no gantry, and nor does a route
  that begins in the air beside a jump. The boards' light is the `sign` glow animation (`LIFE` in `SceneryBase.js`): it
  pulses, and it fades out between 420 m and 760 m from the eye, because in space nothing else dims it and a fork's arrows a
  mile off were bright squares drifting over whatever was behind them.

### Rivals (`game/AI.js`)
- They live in track coordinates (`u` along the lap, `a` across the road), which keeps them cheap and impossible to lose off a
  jump. Seven of them, named in `RIVAL_NAMES`. Difficulty shifts the whole field (base skill 0.915, 0.955, 0.985 for Rookie,
  Pro, Legend), with a spread of talent across the grid.
- `buildPace(track)`: per-sample speed targets from corner limits and a braking look-ahead, and a racing line that drifts to
  the inside of what is coming.
- `tools/jump-test.mjs` watches for a rival moving sideways in one step; `tools/race-test.mjs` runs whole races and says which
  routes rivals took.

### The test driver (`game/Driver.js`)
One driver used two ways: `tools/sim-test.mjs` (the physics alone) and, through `Game.setTestDriver` with `#auto` in the
address, `tools/lap-test.mjs` (the whole game). It holds a lane, weaves, or takes a named side road. See `tools-and-testing.md`.

### Cars on water (`game/Wakes.js`; the foam map itself is `render/Water.js`, see `water-lava-ice.md`)
- A circuit has this when its theme declares a river (`theme.look.river`); the car is on water where the road's flag says so.
  Only Jade Rapids does today, and it is not to be written up as Rapids' alone. His words, 14 December: "car wakes in water
  is from Rapids", and of a note that had filed it under that one circuit: "like other maps may get water so it is not
  rapids only".
- THE WAKE IS WORKED OUT AGAINST THE WATER, which moves: a car standing in the current trails a wake downstream, one
  drifting with it leaves almost none. The foam map is kept in the water's own coordinates, so carrying it downstream never
  resamples it (shifting it a fraction of a texel a frame blurred a moving car's wake to nothing at high frame rates).
- THE SAME AT ANY FRAME RATE. Stamps are drawn with MAX blending (two wakes crossing are no whiter than one; a stamp's
  strength is simply how white the water is under it) and laid per metre of water gone through, not per frame. Nothing in
  `Wakes.js` scales by the frame any more. This was fixed after a wake that looked right at 20 frames a second vanished at
  165, his measured rate. Headless stills now show what a 165 Hz screen shows.
- Numbers that hold: a parked car's lines 0.56, a driving car's 0.46 (times `Sl`); the bow V 0.3 at full speed, laid every
  0.6 m of travel, and ONLY THE PLAYER HAS IT. Rivals' lines are the same strength as the player's. All four wheels trail a
  line when the car is slow; over 16 m/s the fronts stop. A car just placed (the grid, a respawn) has its wake laid down at
  once. Wakes fade in about a second (1.2 s time constant). Rear wheels throw spray.
- The sound of it: the water layer in `ui-hud-audio.md`.

### The free camera (`game/FreeCamera.js`)
- IN: Shift+Alt+C, in a race, and only that. OUT: the same, or the camera key (C) alone. Esc is the ordinary pause menu.
  (While the mouse is held the browser keeps Esc to itself and only lets the mouse go, so the mouse being let go with the
  window still in use is treated as Esc. Leaving the window with Alt+Tab does not close it.)
- Every car keeps lapping, the player's on the autopilot, but nothing counts (`race.spectate`: no clock, laps or finish). On
  leaving, every car is put back where it was. Starting or restarting a race closes it without putting cars back.
- It flies at one speed, 90 m/s: the mouse looks, W A S D fly, Space up, Ctrl down. No other controls, by his request.
- Held to 60 frames a second while it is up. None of the driver's screen effects apply, and no rumble.
- The box at bottom left gives the circuit, the place, metres round the lap and x y z. Use it to tell exactly where
  something is. `tools/freecam-shot.mjs <track> "x,y,z,yaw,pitch" …` takes stills through it.
- With it up, a set piece that minds the cars minds the cars and not the camera (`scenery.watchCars`), and what happens near
  the watcher happens near the camera. The car's sound falls away with the camera's distance from it.
- F3 (or `#fps`) shows frames a second at the top left. F is full screen. Ctrl+W still closes the tab unless full screen is on.
- He has had the browser close twice while flying it on Deeps, in Firefox: `firefox.md`, and the black box in `ui-hud-audio.md`.

### Headlamps (`Game.js`: `headlight`, `LAMP`, `_dayLamp`; the meter is in `render/PostFX.js`)
Built, and published on 15 December 2026 as `1797313830-a3f0`. This is the whole present account; the working note it was
written from is `../../issues/headlamps-by-brightness.md`.

THE LAMP ITSELF
- ONE REAL LAMP IS ALWAYS IN THE SCENE (`Game.headlight`, a spot light), switched by its strength, so no shader is ever
  rebuilt: 760 when on, 0 when off, eased between the two.
- ITS LIGHT SITS AHEAD OF THE CAR, NOT IN IT: 0.15 m ahead of the foremost point of the bodywork (`CarModel.front`, measured
  when the car is built), 0.9 m up. It was inside the car, 1.6 m ahead of its middle where the bodywork reaches 2.55 m, so the
  nose and front wheels were lit by their own lamp. His words: "the car is being lit up by it's own headlights ... the
  lighting suggests we are projecting light from more center of the car instead of in front", "the car should be behind the
  lgiht, no ?".
- IT IS A DIPPED BEAM. A small picture laid over the cone (the spot light's `map`, 8 by 64) masks the light above the lamp's
  own level: it fades out from half a degree below that level to about four above, and the mask is turned with the car's own
  up each frame, so the cut-off stays level with the car on a bank or upside down. The throw ends at 64 m. Why: with a round
  cone the underside of a landing ahead, 10 to 50 m off and square to the lamp, came up as a pale slab from every jump gap
  (Solstice, Wake, Starfall, the Deeps). The pool on the road is what it was: within 25 m it keeps 96 % or more of its light;
  a deck 56 m off gets a fifth (the code's own figures).
- It is aimed at a point 88 m ahead and 3.4 m below the lamp. IN THE AIR it is levelled with the road under the jump, not
  with the car's nose: climbing off a lip the nose points up, and the beam went into the underside of the landing ahead.
- The beams DRAWN on a car are a faint haze gone within 13 m: headlights are to be faint and soft, never a solid cone
  (`../02-owner-rules.md`, the earlier notes).
- THE BEAM SEEN IN SNOW: each frame `Game.js` hands the lamp's place, direction and strength to the renderer
  (`gfx.lamp = { p, d, gain }`), and where there is snow in the air (`gfx.air`, set by the avalanche's whiteout) the picture
  pass draws the light scattered back along the beam. How that is drawn is a rendering matter (`rendering-and-shaders.md`);
  where it is used and how he wants it is Frostbite's (`../circuits/frostbite.md`).

AFTER DARK
- NIGHT CIRCUITS (a sky preset with `night: true`: `dusk`, `orbit`, `armada`, so Solstice, Starfall and Dreadnought): the lamp
  is on for the whole race. In a whiteout after dark it would be dimmed by up to 70 %; no night circuit has a whiteout today.

BY DAY: SWITCHED ON MEASURED BRIGHTNESS, NEVER ON WHERE THE CAR IS
- WHAT HE REJECTED. A first version, published on 14 December, lit the lamps inside `pipe` and `cave` stretches of a circuit.
  His words: "why are we doing stupid logic by type of track section this implementation is terrible and as bad as all the
  other bad implementation issue you keep making where you attach things to tracks that shouldn't be, can't we just have
  some measure of brightness for a area and it turns on if it is not bright enogh ?" and "section based logic is dumb what
  if I chose to move a thing to suddenly be in a cave, would you edit the rule for that seciton and it fucks over every
  map?". On how: "like I guess it could be a value stored near or with track segments but not based on the type of
  segment", then he left it to the assistant: "or is runtime fine? what is performant? you decide the best path". It is
  measured at runtime. That version's `Game._darkAt` is gone from the code. He was right on the evidence too: Cinder's
  Hellmouth, a pipe, is lit by lava and reads 0.3 to 0.5, while its Magma Dive, neither pipe nor cave, reads 0.035.
- THE METER (`METER_FRAG`, `meterRT`, `meterMat` in `PostFX.js`). One pixel holds three readings of the picture as drawn,
  before exposure, bloom or the HUD, each the mean light of 48 places spread over a band of it: top (what is overhead and far
  off), middle (ahead at eye height), low (the road, where the car's own lamp falls). It is drawn one frame in eight while
  `post.meterOn` is set (`Game.js` sets it in a race by day and at no other time) and read back without making the card wait
  (`renderer.readRenderTargetPixelsAsync`: a pixel-pack buffer, a fence, a polled wait; WebGL2 core). The answer lands in
  `post.light = [top, mid, low]` in scene units; never a second reading while one is on its way; a reading not back in 240
  frames is given up and asked for again.
- THE RULE (`Game._dayLamp`, numbers in `LAMP` at the top of `Game.js`). The measure is the geometric mean of the top and
  middle bands. It is smoothed on a logarithmic scale, quickly when it falls (0.2 s) and slowly when it rises (1.2 s). ON when
  it is under 0.085 and the lamps have been off at least 1 s. OFF once it has been over 0.125 for 3 s WITHOUT A BREAK and the
  lamps have been on at least 6 s. Everything is in seconds, never frames. If no reading has ever arrived (a browser that
  cannot read back) the lamps stay off by day. With the free camera up the state is held as it was.
- NOTHING IN IT KNOWS THE CIRCUIT, THE SECTION OR THE PLACE.
- UNDER THE AVALANCHE the lamps also light whenever the whiteout is over 0.08 (`scenery.whiteout`, which the show sets
  itself). He accepted that: "the headlamps would be hitting the snowy fog so visiblity will be bad regardless".
- RIVALS' beams by day are shown when the player's lamps are on by the meter (`_lampSt.on`): they are in the same place.
- WHY THE NUMBERS ARE WHAT THEY ARE (tried on his card and thrown out; do not go back to these): one slow smoothing constant
  never lit the lamps in the Magma Dive at racing speed (a car is in and out in two seconds); a minimum of 3 s on put the
  lamps out and on again inside one cave as a bright bank of crystal went by; the two levels alone, without the 3 s of
  unbroken brightness, hunted in the Deeps' canyon (24 to 34 switches a lap against 10 to 12).

WHAT WAS MEASURED (his card, Chrome, High, 15 December)
- Calibration, a reading every 40 m round every circuit from both seats, lamp off: the darkest by day in the open was
  Frostbite 0.137, Rapids 0.14, Wake 0.181, so on those three the lamps cannot light outside the avalanche. Cinder: Magma Dive
  0.038, Glowstone Deep 0.061. The Deeps: long stretches at 0.04 to 0.06, median 0.094. The lamp's own light raises a dark
  reading by 10 to 30 %, which is why OFF stands well clear of ON.
- Driven laps with the final numbers. Cinder: on at 2910 m, off at 3532; on 5495, off 7196; on 7436, off 8957. The Deeps
  (the test driver took the side roads): on at 111 m, off at 11,674 m, on again at 12,521, so lit for nearly the whole lap,
  because the canyon reads under 0.13 nearly everywhere. Stills there with the lamp forced on and off at 600, 3800 and
  9500 m show little difference from the chase camera: the lamp's pool is modest.
- Cost: 0.005 ms for the meter's pass and 0.02 ms for the read (worst 0.1 ms), one frame in eight; answers back in 0 to 1
  frames.
- In the cloud: `check quick` clear on all eight; `lap-test frostbite boost` passed (before the last change to the shape of
  the glow in snow).
Per circuit, only what was measured there belongs in that circuit's file.

### A rule from the owner that reaches all of this code (14 December)
"well section based logic is dumb what if I chose to move a thing to suddenly be in a cave, would you edit the rule for that
seciton and it fucks over every map? think more about this, don't have a narrow view when planning". A difference is either
MEASURED from the place or DECLARED as a value in that circuit's own file; never a test on kind or name in shared code. The
places found by search that still test a circuit's or a feature's name in shared code are listed in `../04-engine.md`, 6.2b.
(Older notes point to `../../issues/headlamps-by-brightness.md` for that list: the file was rewritten on 15 December and no
longer has one.) Not to be changed unasked.

### Not verified
- HEADLAMPS BY DAY: nothing of it in Firefox (the read-back is WebGL2 core there; not run). No driven lap on Frostbite, Rapids
  or Wake with the final build (the calibration says the lamps cannot light there). THE OWNER HAS NOT SEEN IT.
- The headlamp's light ahead of the nose, and the dipped beam, on his card at night (cloud stills only).
- Rivals close up in motion with the instanced fleet on. No note says anyone has looked.
- The cockpit shader warm-up on a real card, and whether it completes before the race in Firefox.
- Wakes since the MAX blending went in: the strengths were set to match the build he liked at 165 frames a second; no note
  records him looking at them again.

### Open, asked for by the owner
Nothing in this subject is waiting to be built. Headlamps by day are built and waiting for his eyes. If he finds the Deeps'
lamps on for nearly the whole lap wrong, the lever is `LAMP.on` and `LAMP.off` (lower both), not a rule about the Deeps.

### Offered and unanswered
- The turning car on a single race's results (the cup's podium has it). Details in `ui-hud-audio.md`.

### The assistant's list, NOT his tasks
- Brown block shapes on the car's nose at noon on Solstice: seen by a reviewer, left alone because the nose is his.
- A prop near the road can be lit pale by the headlamp at night. It was found on Starfall's `keel` in jump gaps, which has
  since been moved out of them (`../circuits/starfall.md`). Worth a look wherever something stands in a night circuit's gap.
- Which depth buffer his Firefox gets is not known; putting it in the free camera's readout was the assistant's own next
  step on 14 December and was never done (the readout does not show it).

- THE CAR'S REFLECTIONS ARE THE SAME WHATEVER A WORLD'S LIGHTING (17 December, b4): In a race a car's reflection strength is the race scene's `userData.carEnv` (Graphics `_carEnv`, from the sky preset's
  `carEnv`, times the shade under the avalanche or the berg), put in place of the scene's `environmentIntensity` for each car
  draw by `carSky` in CarModel.js. The materials' own `envMapIntensity` is not read in a race (three r170 uses the scene's value
  when a material has no map of its own). The garage, menus and podium light their cars with CarLight.js (CAR_ENV 0.55) in
  their own scenes and are not affected.
