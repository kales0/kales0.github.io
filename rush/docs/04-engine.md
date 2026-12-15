# How the engine works, adding things, traps and limits

(Sections 6, 7, 8 of the old HANDOFF.md. Newer engine notes, by subject, are in `shared/`.)

## 6. How the engine works

### 6.1 Build and layout

    npm install
    node tools/build.mjs                                   # dist/index.html, minified
    node tools/build.mjs src/main.js dist/index.html --dev # unminified

The built file is the whole game. Outside Claude it runs by opening that one HTML file in a
browser; nothing needs to be installed or served.

`README.md` has the directory map and the full list of headless tools. In brief: `src/core`
(maths, input, settings), `src/track` (builder, runtime track, layouts), `src/physics`,
`src/game` (race director, AI, stunts), `src/render`, `src/world` (themes, scenery, terrain,
props), `src/audio`, `src/ui`, and `src/Game.js`, which owns the frame loop and all state.

### 6.2 Track

- `TrackBuilder` is a turtle that lays down a centre line from pieces: `straight`, `turn`,
  `slope`, `loop`, `corkscrew`, `toPipe`/`toFlat`, `gap`, `pad`, and `orbit` (a spiral round the outside of a
  cylinder under the road: a ship's hull). `buildClosed` solves three "flex" lengths so the lap closes exactly;
  `export-track` warns if it had to shorten a straight to do it.
- `Track` resamples that to points 2 m apart in typed arrays with a frame at each (position,
  tangent, normal, right, half-width, flags). Everything queries the road through it.
- Flags: SURFACE, MAGNET (gravity follows the road normal), RAIL, BOOST, NORESPAWN, GATES, WIDE,
  LAUNCH (cars are driven to an exact speed so jumps land), ICE, WATER, OPEN_R, OPEN_L (6.2a).
- `src/track/tracks.js` lists circuits, cups, the grid size and the points table.
- Built `Track` objects are cached for the session and are treated as immutable.

### 6.2a Routes, lanes, holes and obstacles (the Crossroads Cup)

The third cup is the first four circuits again with a wider road (`W = 13` half-width against 9; `layouts/kit.js`)
and more than one way round. The first cup's layouts are untouched; the `…2.js` layouts were derived from them.

- **Aimed boost strips:** `b.lane(back, len, frac)` and `b.lanes(back, [fracs…])` put a narrow strip `back` metres
  behind the turtle at `frac` (−1 left edge … +1 right edge). None of these circuits uses full-width `boost: true`.
- **Width:** `hw` on any segment eases to a new half-width. Open areas are just very wide road (22–27 m) with things on it.
- **Obstacles:** `b.obstacle(back, frac, r, { kind, amp, period, phase })`: a circle in road coordinates, sliding from
  side to side if `amp` is set (driven by `track.time`, the race clock). A car is shouldered round it and loses speed;
  it is never bounced back. Rivals steer round them.
- **Holes:** `b.hole(back, frac, r, 'Route name')` drops a car on to the named route underneath.
- **Routes** (`track/Routes.js`, declared by a layout's `routes()`): open `Track` objects hung on `track.routes`.
  Two kinds. *Turtle* routes are drawn with the same builder from a lane beside mark `from` to a lane beside mark
  `to` (`b.mark(name)` in the layout); both marks must sit on straight road of constant width with ~100 m of
  straight after `from` and before `to`, and the route's own `flex` lengths are solved so it lands. *Offset* routes
  are the circuit's centre line displaced per sample (`offset(t, frame)` → `{ lat, lift, hw, flags }`): a road
  underneath (`under: true`), or a twin beside (`enterTo`/`mergeFrom` give the fractions that are open lane).
- **Changing road:** a car is on one path at a time (`vehicle.path`). It moves to a route by crossing the open edge
  of its lane, by touching a hole, or by drifting on to a rejoining lane; it comes back across the exit lane or off
  the route's end. Race position is always the circuit's coordinate (`route.toMain`). Rails are left off the open side
  (`OPEN_L`/`OPEN_R` flags). Respawns always go to the circuit.
- **How a fork or a merge must look:** one surface. Where a lane joins the road neither has a kerb, an edge line, a rim
  or a rail-top light on that side (`TrackMesh`: the `OPEN_L/R` flags), a lane tapers to a true point (`W0` in
  `Routes.js`), and `gore()` holds both rails off for the few metres after a lane ends where the roads are still edge to
  edge. No solid pale lines at merges: they read as walls. Nothing painted on the ground at a fork either: running
  arrows there were tried and read as boost strips. An announced (non-secret) fork has a straight before it, a lane of
  100 m or more and a gantry over both roads with an arrow each (`forksStep`). Secret forks get the joined surface only.
  A rim that ends tapers to a point over a few rows; a facet squeezed to nothing borrows its neighbour's normal
  (`pushQuadStrip`), or it is lit black.
- **A route must never share space with the circuit except along its lanes.** It rises beside the road before it
  crosses over it (Over the Barrel, The Cutback), and it goes on the side the road turns away from (The Girder was on
  the wrong side once, and the two crossed at grade). `tools/clip-audit.mjs` finds this.
- **Open areas** are 80–92 m wide, 450–600 m long and bend (`seg(len, { snake: [1, deg, 0], hw })`: one whole cycle, so
  the lap still closes). Road wider than 48 m is drawn as plain ground, not giant lanes. `b.guide([[back, frac], …])`
  paints the line through as running arrows and rivals follow it; boost strips are mostly off it.
  Each has a story: the Lantern Parade (Great Fountain, paper dragons, lantern carp, stalls), the herd crossing Mirror
  Lake (mammoths, ice stands, holes where they have been), the crabs' nesting cavern (pillars, a clutch of eggs, crabs),
  the Freight Deck mid-shift (stacks, tugs, a parked shuttle).
- **Moving obstacles** are large (5–6.5 m radius), slow (22–36 s there and back) and belong to the place. `body: n` makes
  one n circles long (a dragon). They face the way they go and come about at each end.
- **Route options:** `secret` (not drawn on the minimap), `ai` (chance a rival takes it), `rough` (top-speed factor
  unless boosting: the Cutback), `label`/`note` (announced the first time), `pads` on offset routes.
- **`b.helix(len, turns, radius, side)`:** a corkscrew round an axis beside the road, so a twin offset route at twice
  the radius winds round the same axis (Starfall II).
- New flags: WATER (top speed ×0.9, blue cast on screen, no snowfall), OPEN_R, OPEN_L.
- **Jump edges:** `TrackMesh._buildNoses` puts a solid nose (4 m deep, tapering back over 30 m, closed at the front) under
  every lip and landing on every circuit, so the road never reads as a sheet from the air.
- **Scenery for all this** is `world/Extras.js`, switched on by `extras: { kit }` in a theme: piers under routes,
  obstacle and hole props, the roof and light shafts over an `under` route, and something in every jump's gap
  (`gapClear: true` removes the pylons that used to stand there). Each kit is a handful of props in that world's
  colours. `sameWorldAs` on a theme tells boot not to build that world a second time for its shaders.

### 6.3 Physics, race and AI

- `Vehicle` is arcade dynamics on any surface; every handling number is in `tuning.js`.
- `Race` runs the countdown, laps, positions, respawns (falling below a per-world floor) and the
  finish autopilot. Rivals are AI cars on the same track model. `Stunts` scores tricks.
- A fixed-step simulation runs inside the frame loop with an accumulator.
- Cup state lives in `Game` (`startCup`, `_scoreCup`, `cupContinue`, `cupAdvance`).

### 6.4 World and scenery

- `World` owns the sky, the ground (ocean, ice sheet, lava sea or none), the road mesh and one
  scenery object. `themes.js` describes each world: sky preset, ground, road look, scenery
  class, districts, loading labels, music key and tempo.
- `SceneryBase` is the shared machinery; each world subclasses it in `src/world/scenery/` with
  its own prop kit and a list of district "steps".
- **Everything in a scenery build is a generator.** Steps yield between statements; terrain is
  filled a row at a time; scatter loops yield every few dozen placements; props are built the
  first time something asks for them. A normal load drains the generator behind the loading
  screen; a preview drains it in idle time (6.6). Keep new code in that shape.
- `Occupancy` is a coarse grid of where the road is and how high. Terrain is clamped beneath it
  and props check it before being placed. It is cached per circuit. Where a road is rolled or
  inverted (a corkscrew) the scenery passes `clearRows` so the ground stays out of the space
  cars use.
- `Scatter` batches props into instanced meshes. Props can be tinted per instance.
- **Living materials.** A prop can declare `anim` or `glowAnim` (sway, flutter, hang, string,
  lights, swing, breathe, waddle, bob, pulse, spin, turn, wheel, yaw, scan, leap, fall, rise, throb, flicker). That
  selects a copy of the prop material whose vertex or fragment shader moves it, phased by
  instance position. No extra draw calls.
- **Cloth.** A scenery lists its cloth props in `this.cloth`; before the scatter is baked any
  instance whose cloth would be inside another prop or the road is removed. `this.wind` is one
  heading per world.
- Extras: weather particles, smoke, chase lights, gliders and wing-flapping flyers, all driven
  on the GPU or with trivial per-frame work.
- **Rivers and anything else that flows.** `_riverPath` / a hand-made list of points gives a line; `_nearPath`
  turns a line into "how far is this spot from it", which is what terrain uses to cut a river bed, a canyon or
  open water; `_ribbon` lays one mesh along it whose fragment shader slides a pattern down it (faster and whiter
  where it falls, sideways for a curtain). Water, waterfalls and the tarn on Monsoon Falls are all this.
- **Lofts.** `_loft` skins a cross-section along a row of stations: the frozen wave, the ice round the Blue Room,
  the rock round the Borehole and the battleship's hull are each one mesh made this way.
- **A rock with nothing under it.** Terrain tiles take `sea`: cells wholly below it are left out, so an asteroid
  can be a height field with an edge. Its underside is a few big rock props.
- **Things that go off.** A scenery can push `{ x, y, z, size }` on to `this.booms`; the game plays a thump by
  distance and shakes the first-person camera if it was close. The battleship's guns use it.

### 6.5 Rendering

- `Graphics` owns the renderer, the frame graph, cascaded shadows (CSM) and the quality tier.
  `PostFX` does bloom, motion blur, light rays and grading. `Sky` is a baked volumetric cube
  with an analytic layer on top (stars, aurora, ash, deep space, a planet).
- Quality tiers Low, Medium, High, Ultra are budgets in `Settings.js`. A first-boot benchmark
  picks one; a monitor steps down if frames stay slow. Tiers switch live.
- `TrackMesh` builds the road in chunks with two levels of detail. Road textures are painted
  once per look and kept.
- `CarModel` builds the four designs from lists of parts by material. Paint and glass are
  double-sided because lofted skins are wound either way.
- `TrophyRoom` is a second small WebGL stage for the menus: it draws trophies and cars and
  copies them into 2D canvases, or draws a whole results board straight onto its own canvas.

### 6.6 Preparing a world in the background

Used for the cup previews. The principle is that nothing here may hold up a frame.

1. **Build** in the browser's idle time, a few milliseconds at a time.
2. **Compile**: hand its shaders to the driver a little per frame, then wait without asking.
3. **Upload**: draw its meshes, a few per frame, into a scrap target through a camera that only
   sees them, which puts them on the GPU. Bake its sky into a spare cube a strip at a time.
4. **Swap**: fade quickly to black, exchange the two worlds (pointers and layer masks only),
   draw a few frames unseen, fade back. The old world is freed a little at a time afterwards.

A governor times every frame against the usual frame time and holds preparation back when one
runs long. F3 on the cup screen shows the stage and the worst frame seen in each.

**Shaders are kept for the whole session** (`_pinPrograms`, `_keepShaders` in `Game.js`).
three.js frees a program when its last material goes; recompiling it when a world returned was
the main cause of stutter on real hardware.

### 6.7 UI, input, audio, saves

- `UI.js` builds every screen from item lists. Screens can carry a grid of cells (cups, garage).
  `ui.mode` is `pointer` or `keys`.
- `Input.js` has fixed menu keys, rebindable action bindings, gamepad and touch.
- `Audio.js` synthesises the engine, effects and an adaptive soundtrack whose key and tempo
  follow the world. The music scheduler writes notes ahead of time (further ahead outside a
  race) so a busy frame cannot starve it.
- `Settings.js` persists options and records (`tracks` per circuit, `cups` by cup id).

### 6.8 Debugging

URL hash: `#q=low|medium|high|ultra`, `track=<id>`, `autostart=race|timeattack|cup`, `auto=1`,
`tod=dusk`, `nodr`, `sky=<size>x<steps>`. In the page: `window.__game`, `__ready`,
`__debugInfo()`, `__cam`, `__game.debugTeleport(s, speed, a, routeName)`, `__game.debugFinish(pos)`,
`scenery.audit()` (props near the road), `scenery.auditTerrain()` (ground through the road).

### Set pieces (`src/world/Shows.js`)

A theme's `extras.show` names the circuit's set piece; `showSetup` builds it after the other extras and `showTick` runs from `SceneryBase.update`.

| circuit | show | where | what happens |
|---|---|---|---|
| Solstice II | `serpent` | Harbour Slalom | the leviathan breaches, arcs over the road and dives the far side; the player drives under it |
| Frostbite II | `avalanche` | Avalanche Chute | released once, two seconds before the player is in the chute. A roof of snow goes over the chute in ONE world direction (square across the chute's top-to-bottom line, downhill) whatever the chute does under it; small clods ride in it and drop out of it. The release runs down the chute at 150 m/s |
| Cinder II | `dragon` | Dragon's Spine | a ribcage over the rollers lights rib by rib ahead of the car; the skull beside the road past it lifts and breathes fire across |
| Starfall II | `convoy` | Solar Sweep | seven freighters light their drives and jump in turn while still ahead: flash, shock rings, a beam |

How it is built, and what to keep if you add a fifth:

- **`Fx`: GPU particles, one draw call.** Each particle is sixteen floats written once at birth (position, time, velocity, life, sizes, gravity, drag, ramp row, streak, shape, seed) into an instanced interleaved buffer; only the range written this frame is uploaded. The vertex shader does all motion in closed form, so there is no per-frame CPU cost per particle. Colour over life comes from a small float ramp texture (`ROWS`), alpha from a tileable noise texture so puffs billow.
- **Premultiplied alpha** (`ONE, ONE_MINUS_SRC_ALPHA`) lets light (fire, sparks, warp) and matter (smoke, snow, water) share one material unsorted: a row with alpha 0 is additive, a `lit` row is multiplied by the scene's light.
- **Shapes**: `PUFF` (camera-facing, fades before the camera is inside it), `STREAK` (drawn along its velocity, length is distance travelled in `streak` seconds), `RING` and `DISC` (lie in the world facing along the "velocity" vector). `delay` on `emit` schedules a birth for free.
- **Timing follows the player.** `showTick` tracks where the player is along the lap and how fast, and hands each show `ahead(u)` (samples) and `eta(u)` (seconds). Stations trigger on ETA, not distance. The serpent goes further and scales its own clock so the arch is standing when the player is two seconds out whatever they do with the throttle.
- **Asleep unless near.** Outside `reach` samples of the show nothing is drawn or ticked. Everything is drawn once at load (`warm`) so no shader is built mid-race.
- **Creatures and ships use `propMat` / `glowMat`.** The serpent body is one tube skinned on the CPU (about 1100 vertices) only while airborne. Rib veins are an `InstancedMesh` with `instanceColor` as heat.
- **A dense mass is a mesh, not a pile of particles.** The avalanche's body is a two-layer sheet laid on a world grid aligned with its one flow direction, textured in world metres with noise drawn out along the flow (`SHEET_FRAG`), so it is fixed in the world and tears past overhead. Particles are its edges: `CLOUD` puffs whose outline is a warped noise field stretched along their velocity, rags, curtains of loose snow, and an instanced pool of small clods. Owner's rules for it: one direction regardless of the track's curves, across the road and not along it, fixed in the world, visibly snow (chunks, not fog, not cloud, not blue).
- **`FLAMES`** lists every prop point that burns, in any world; each within 340 m of the camera emits fire through the same `Fx`. A world with no set piece still gets an `Fx` if it has flames.
- **Falling snow streaks at speed**: `_weather({ streak })` draws each flake as long as it travels across the screen in that many seconds, from the camera's velocity. Only the ice world asks for it.
- **Mirror Lake** (`TrackMesh._buildLake`): rows of the circuit over an `under` route with an `open` hole become one double-sided translucent sheet with no belly beneath. A hook on a standard material paints frost and cracks from a generated texture, sets opacity by face (about 0.8 to 0.98 from above, 0.3 to 0.8 from below), and discards inside the hole, which is a smooth union of the physics circles with a wobble. The same function in JS traces the outline for the bank of ice round the edge. The tunnel under it has walls and no roof. The lake's two bends are magnet rows, not ice rows, or they could not be driven flat out.
- **Jump-gap rings** (`hoop()` in `Extras.js`, `hoopTick` in `Shows.js`): one `x_hoop` prop per world kit, placed as a mover; the camera passing through the ring's plane inside its radius sets it off. Cinder's hoops are static and registered as flame points.
- **Far mountains** for the Crossroads ice world are eleven terrain islands made in `Frostbite._horizon` (`_island`, res 70, biome `snow`), each with its own height function: three kinds (shoulder, twin, stepped table), warped and cut by ridged noise. A first attempt as displaced icospheres was rejected as prototype-grade.
- **Whiteout**: the owner wants to be *inside* thick fog in the avalanche: scary, barely able to see the road ahead or the avalanche overhead, tons of snow. Three passes of raising fog density were not enough, because exponential-squared fog is thin close to the eye. What it is now (`whiteout()` and the avalanche setup in `Shows.js`): scene fog to white and +0.06 density; the roof sheet takes fog in its own shader (`uFog`, half as much: the owner wants the avalanche faintly visible overhead, and the shells thin out looking up for the same reason); two shells of wind-driven noise carried on the camera at 9 and 18 m (`VEIL_*`, drawn from inside, depth-tested, pattern fixed in the world); three camera-wrapped snow layers made with `_weather` (35,000 flakes, one layer darker so it shows against white), `userData.own`, undrawn otherwise; plus streaks and haze puffs from the show. All restored when it passes. The roof sheet sits on the chute's rims and dips just inside them so no sky shows between. It flows at 15 m/s (10 for the under-layer): at 42 it was disorienting to drive under. The whole thing tapers off from 560 m to 260 m before the end of the chute (measured with `tools/taper.mjs`: clear air by about 150 m out).
- **Keels** (the station structure under the space road) hang square to the road's own frame. Hung upright they put a cross-beam through the surface on every banked or climbing stretch, and the vertex audit could not see it.
- **`tools/ray-audit.mjs <track> <u0> <u1> [step] [margin]`** drops rays onto the driving surface and names anything standing in it. It catches big flat props whose corners are all outside the road, which `clip-audit` (vertices only) misses. Run both.
- **Light strings** (`garland`, `garland_m`, `garland_w` in `Frostbite.js`, hung by `_garland`): one design per road width so the lamps stay round, a pale thread (the first wire was unlit and rendered black), every 60 m, 90 m on the lake. An aurora curtain over the lake was tried in their place and rejected: the owner had not asked for it. It also drew a black line along its top edge, from `pow()` of a slightly negative number at the edge of the strip; clamp before `pow` in any shader.
- **Crabs** (`world/Crabs.js`): an instanced rig, five draw calls for all of them. Feet are driven by distance actually travelled across the road, so they plant and do not slide; two-bone legs solved per frame; alert state from the camera's distance. Any obstacle may take `rest` (share of its cycle spent still at each side); `obstacleLat()` in `Track.js` is the one place an obstacle's position is worked out, for physics, rivals and drawing alike.
- **Firebirds** near the road fly ellipses of their own at 22 to 32 m/s; a circuit is rejected if it touches the cave, another road or any scenery.
- Nothing here has physics. Keep set pieces out of the driving envelope (4 m over the road, more over jumps and rollers) and check `S.roadNear` when placing.
- `tools/show-shot.mjs <track> <s> [frames] [ms] [speed]` films an approach as a strip of stills.

Also since the last full write-up: `TrackMesh._buildStuds` (centre-line and guide lights, replacing painted lines and arrows), `_buildNoses` (thickness under jump lips), `layouts/kit.js` `pipePads` and `dress`, `FEATURE_AKA` in `Track.js` (renamed features still found by scenery and districts), `ui/Fx.js` (flag and celebration canvases), `tools/ui-shot.mjs`, `tools/feat.mjs` (list a circuit's features).

### After the flag

- `Audio.worldBus` / `worldVerb` carry every race sound (loops and one-shots); `ui()` and `fanfare()` set `_direct` and bypass them. `finishMix(true)` takes the world to zero with a 1.4 s time constant and the music to 1.75.
- `Game.scoreDue` is set when the finish timer runs out and cleared only by a new race or the menu. While it is set and no screen is open, the score screen is (re)opened every frame, so nothing can leave the player watching the lap of honour with no way on. `setPaused(true)` is refused once the race is finished.
- `CameraRig.cine` is the film-crew camera; `.scoring` on the root element hides `#hud`, `#announce` and `#feed`.
- `tools/esc-test.mjs` presses Escape during the finish and on the standings and checks the screen survives.

## 7. Adding things

- **A circuit:** a layout file exporting `build()`, `layoutOpen()` and `FLEX`; a scenery class
  with its own kit; entries in `themes.js` and `TRACKS`. Iterate with `export-track` and
  `sim-test` until it closes, clears itself and every lap passes. Run `terrain-audit`.
- **A cup:** one line in `CUPS` plus a trophy function in `Trophy.js`.
- **A route:** two marks in the layout and an entry in its `routes()`. `marks.mjs <id> <from> <to>` says where one
  mark is from the other (forward, right, up) so the pieces can be sized; `export-track` prints each route's length
  against the circuit's and flags any flex it had to drive negative; `sim-test` drives every route as well as the
  six laps and prints the time each way; `tour` takes `name:s` to put the car on a route and `route-shot` gives a
  free camera along one. `race-test` reports which routes rivals took. `clip-audit` tests every solid vertex (props,
  rails, shells) against the space cars drive through on the circuit and every route: run it after any change of width.
- **Shaping a lap:** `open-shot` draws layouts before closure and `plan-shot` after (plan and height profile);
  `tour` takes a contact sheet at chosen distances, from the seat or from a drone. When the flex straights come
  out long, turn the excess into a feature on the same heading rather than leaving a straight.
- **Corkscrews and wall rides near the ground:** lift the road first (`seg(60, { lift: 12, magnet: true })`) and
  drop it after, or the turning road sweeps through the ground. Put a short straight before rollers that follow
  a bend, or cars arrive sideways and leave over the rail.
- **A car:** an entry in `CARS` and `DESIGNS` in `CarModel.js`. Keep the footprint, give it
  axles and a rear light, and check the view from the seat.
- **A prop that should move:** add `anim` or `glowAnim` to its definition.
- **Anything slow at load:** make it a generator step, or compute it once behind the first
  loading screen and keep it.

## 8. Traps and limits

- **Nothing has been measured on a real GPU.** All testing is headless Chrome on a software
  renderer. Frame-time and stutter claims are inferences until someone checks on hardware.
- CSM overwrites `material.onBeforeCompile` whenever quality changes. Lit materials that patch
  their shader use an accessor so both hooks run (`_lifeMat` in `SceneryBase`).
- The garage, the car buttons and the results board share one car model; whatever draws must
  set paint and design first.
- Hand-written shaders must go through `_keepShaders`, or three.js renumbers them and compiles
  them again.
- During a background build two worlds and two skies are in memory at once.
- Audio worklets and some worker features behave differently when the file is opened from disk
  rather than served.
- Motion (flags, wings, staggered rows, rotating cars, water, guns) has been checked in still frames only.
- Boot builds seven other worlds once to compile their shaders (not the four Crossroads worlds, which reuse the
  first cup's). Headless the start screen arrives in about 14 s with twelve circuits; on real hardware it is unmeasured.
- Crossroads Cup: route times come from the simulator's test driver, not from people. As measured there, per lap:
  Lantern Cut −0.5 s, Over the Barrel +1.1 s before its four strips, The Slot −0.2 s, The Low Road +0.75 s before its
  strips, Under the Ice +0.3 s, The Cutback −0.8 s (more with boost), Leap of Faith −1.3 s, The Twin −0.9 s, The Girder
  −3.1 s (six metres wide, upside down, no rails). Expect to retune these once someone has driven them.
- Solstice Circuit II is 14.9 km: about 2 min 30 s a lap.
- `clip-audit` still lists a few rail ends at gores (a banked road peeling away from a level one), the under-ice light
  shafts (meant), and three things that were already there in the first cup (Cinder's `ribs` and `cliffwall`, Starfall's
  `portal`).
- Rivals never fall through holes and are never knocked by obstacles; they steer round both.
- The under-ice roof faces inward only: from the air, where the road climbs out beside the lake, it is an open cutting.
- The Outlands worlds have not been through the cup-preview timing tool; anything slow in their builds would
  show there first (F3 on the cup screen).
