# How the engine works, adding things, traps and limits

These were sections 6, 7 and 8 of the old HANDOFF.md, written in early December. On 15 December 2026 every file, function and
option named here was looked up in `src/` and `tools/`, and the file was rewritten to say what the code does now. A name in
this file exists in the source unless it says otherwise. Numbers and behaviour that reading the source could not settle say
so. Newer engine notes by subject are in `shared/`; where one of those says otherwise it wins.

## 6. How the engine works

### 6.1 Build and layout

    npm install
    node tools/build.mjs                                   # dist/index.html, minified
    node tools/build.mjs src/main.js dist/dev.html --dev   # unminified (the profiling tools want dist/dev.html)

The built file is the whole game (about 3.4 MB). Three.js r170, bundled by esbuild. A build that fails ends in `BUILD FAILED`,
removes the output and exits 1. Every build has a NAME (`__BUILD__`, shown by the game beside anything that goes wrong), and
the map from its one long line back to the source is kept under `maps/` by that name, the last dozen builds:
`node tools/where.mjs <name> <line>:<col>` says which line of which file a report is about. The build also runs
`tools/registry.mjs`, which writes the four `index.js` files of circuits, worlds, kits and shows (`03-circuits-and-cups.md`).

Where things are:
- `src/Game.js` owns the frame loop and all state. Its jobs are split into files whose methods are added to it:
  `src/game/Loading.js` (loading a circuit, records migration), `Flow.js` (menu, race, results, a cup from round to round),
  `Warm.js` (preparing other worlds, keeping shaders), `Previews.js` (the circuit behind the menus and its cameras),
  `FreeCamera.js`, `Wakes.js` (cars' wakes on water), `shared.js` (the simulation step, the address-bar options).
  Also in `src/game`: `Race.js`, `AI.js`, `Stunts.js`, `Driver.js`, `districts.js`, `Remote.js` (`window.__review`), `Prof.js`.
- `src/core`: `math.js`, `Input.js`, `Settings.js`, `Benchmark.js`, `Jobs.js` (worker threads), `Slice.js` (the time check
  every build step uses), `Px.js` (pixel-sized effects at any render scale).
- `src/jobs/index.js`: what a worker thread can do (road textures, contact cuts, occupancy, the road itself, declash, props).
- `src/track`: `TrackBuilder.js`, `Track.js`, `Routes.js`, `Section.js`, `Carry.js` (a road sent across from a worker),
  `tracks.js`, `cups.js`, `constants.js`, `layouts/<id>.js` and `layouts/kit.js`.
- `src/physics`: `Vehicle.js`, `tuning.js`.
- `src/render`: `Graphics.js`, `PostFX.js`, `Sky.js`, `Clouds.js`, `World.js`, `TrackMesh.js`, `RoadPaint.js`,
  `RoadDetail.js`, `SurfaceTex.js`, `DecalTex.js`, `CarModel.js`, `CameraRig.js`, `Particles.js`, `Trophy.js`, `Ocean.js`,
  `Ground.js`, `Water.js`, `Swell.js`, `Lava.js`, `Ice.js`, `Plume.js`, `Maelstrom.js`, `Grow.js`, `CardProf.js`.
- `src/world`: `SceneryBase.js`, `scenery/<World>.js`, `themes.js`, `Props.js` (Halcyon's kit), `PropDef.js`, `Geo.js`,
  `Scatter.js`, `Declash.js`, `Terrain.js`, `Occupancy.js`, `Surface.js`, `Extras.js` with `kits/` and `KitTools.js`,
  `Shows.js` with `ShowTools.js` and `shows/`, `Crowd.js`, `Creatures.js`, `Crabs.js`, `Beasts.js`, `Colossus.js`,
  `Stalwart.js`, `Launcher.js`, `Interceptor.js`, `VeilMountain.js`, `LavaRun.js`, `ShadowFar.js`, `ContactCut.js`,
  `NormalsSteps.js`, `VeinPaint.js`, and `props/` (one file per family of props).
- `src/audio`: `Audio.js`, `LavaSounds.js`. `src/ui`: `UI.js`, `Fx.js`, `thumbs.js` (generated), `index.html`, `styles.css`.
- `tools/README.md` lists scripts by purpose, made from each script's own first line by `node tools/index.mjs`. It is stale
  (35 scripts are missing from it): the full list by purpose is `shared/tools-and-testing.md`.

Where each KIND of thing lives, and who does what (checked in `src/` on 15 December):
- A circuit is `src/track/layouts/<id>.js`; a world is `src/world/scenery/<Name>.js` exporting `WORLD`; a kit is
  `src/world/kits/<name>.js`; a set piece is `src/world/shows/<name>.js`. The build finds them (`03-circuits-and-cups.md`).
- `world/Extras.js` PLACES a kit's props (piers under routes, obstacles, holes, fork gantries, something in every jump gap) and
  holds the few props every kit shares (`x_pier`, `x_gantry`, the boards). `world/KitTools.js` is the handful of helpers the
  kits and `Extras.js` share. A kit file exports `props(def)` and `traits`.
- PER-KIT BEHAVIOUR IS THE KIT'S `traits`, NEVER A TEST ON ITS NAME: `pier` (two colours for the shared pier), `hoop` (how its
  jump-gap ring behaves: `fire` on Cinder, `frost` on Frostbite, `ember` on Solstice, `warp` on Starfall; the other four
  give none and get `plain`), `spout` (the colour of the jets beside a gap), `hot` (those jets are fire, not spray),
  `coilDrop`. `Extras.js` reads them through `kitOf(x).traits`.
- `world/Shows.js` is ONLY THE RUNNER of set pieces (and holds the `FLAMES` table and the jump-gap rings' `hoopTick`).
  `world/ShowTools.js` is what every show is made with: the particle system `Fx`, `due`, `tubeGeo`, the avalanche's sheet
  shader, `whiteout()`.

### 6.2 Track

- `TrackBuilder` is a turtle that lays down a centre line from pieces: `straight`, `turn`, `slope`, `loop`, `corkscrew`,
  `toPipe`/`toFlat`, `gap`, `pad`, `orbit` (a spiral round the outside of a cylinder under the road: a ship's hull) and `helix`
  (a corkscrew round an axis beside the road). `buildClosed` solves three "flex" lengths, two horizontal and one vertical, so
  the lap closes exactly; `node tools/flex.mjs <id>` prints what it solved.
- `Track` resamples that to points 2 m apart in typed arrays with a frame at each (position, tangent, normal, right,
  half-width, cross-section curvature, launch speed, flags). Everything queries the road through it.
- Flags (`FLAG` in `TrackBuilder.js`): SURFACE, MAGNET (gravity follows the road normal), RAIL, BOOST, NORESPAWN, GATES, WIDE,
  LAUNCH (cars are driven to an exact speed so jumps land), ICE, WATER, OPEN_R, OPEN_L, RIVER (the surface is river water,
  drawn as water, no kerbs).
- `src/track/tracks.js` gathers the circuits from the layout files and the cups from `cups.js`, and holds the grid size
  (`CUP_GRID`, 6) and the points table (`CUP_POINTS`).
- Built `Track` objects are cached for the session (`_trackFor` in `game/Loading.js`) and treated as immutable. A road built
  behind something on screen is made on a worker thread and comes back as plain data (`track/Carry.js`).

### 6.2a Routes, lanes, holes and obstacles

Every circuit has a wide road (`W = 13` half-width, `NARROW = 10.5`, in `layouts/kit.js`) and more than one way round.

- **Aimed boost strips:** `b.lane(back, len, frac)` and `b.lanes(back, [fracs…])` put a narrow strip `back` metres
  behind the turtle at `frac` (−1 left edge … +1 right edge). No layout uses full-width `boost: true`.
- **Width:** `hw` on any segment eases to a new half-width.
- **Obstacles:** `b.obstacle(back, frac, r, { kind, amp, period, phase, rest, body })`: a circle in road coordinates, sliding
  from side to side if `amp` is set (driven by `track.time`, the race clock). `rest` is the share of its cycle spent still at
  each side; `body: n` makes one n circles long. `obstacleLat()` in `Track.js` is the one place an obstacle's position is
  worked out, for physics, rivals and drawing alike. A car is shouldered round it and loses speed; it is never bounced back
  (not verified). `b.wall(back, len, lat, half, { shape })` is a wall standing in the road and running along it (the market's
  terraces on Deeps); a car slides along it as along a rail. Walls that bend, a road got on to by a ramp standing in the
  circuit (`kind: 'roof'`) and a road that begins in the air beside a jump are set out in `shared/cars-and-driving.md`.
- **Holes:** `b.hole(back, frac, r, 'Route name')` drops a car on to the named route underneath.
- **Routes** (`track/Routes.js`, declared by a layout's `routes()`): open `Track` objects hung on `track.routes`. Two kinds.
  *Turtle* routes are drawn with the same builder from a lane beside mark `from` to a lane beside mark `to` (`b.mark(name)`
  in the layout); both marks must sit on straight road, and the route's own flex lengths are solved so it lands. Inside a
  route, `b.enter(taper, run)` and `b.exit(run, taper)` make the lane in and the lane out; `air: true` starts a route in the
  middle of a jump. *Offset* routes are the circuit's centre line displaced per sample: a road underneath (`under: true`), or
  a twin beside (`enterTo`/`mergeFrom` give the fractions that are open lane).
- **Route options:** `secret` (not drawn on the minimap), `ai` (chance a rival takes it, default 0.3), `rough` (top-speed
  factor unless boosting), `label`/`note` (announced the first time), `pads` on offset routes, `tint` ([r, g, b] times the
  circuit's road, or a colour by name for a plain surface), `bare` (no rim, no edge lights), `hidden` (not drawn as a road at
  all: the scenery draws what it is; the roofs of Deeps' market).
- **Changing road:** a car is on one path at a time. It moves to a route by crossing the open edge of its lane, by touching a
  hole, or by drifting on to a rejoining lane; it comes back across the exit lane or off the route's end. Race position is
  always the circuit's coordinate (`route.toMain`). Rails are left off the open side (`OPEN_L`/`OPEN_R`).
- **How a fork or a merge must look:** one surface. Where a lane joins the road neither has a kerb, an edge line, a rim or a
  rail-top light on that side, a lane tapers to a true point (`W0` in `Routes.js`), and `gore()` holds both rails off for the
  few metres after a lane ends. Where a lane begins or ends, the circuit's rail stays full height to the last row and the
  lane's outer rail carries on as the same wall (`handOver()` in `Routes.js`, read as `track.handover` by `TrackMesh`). No
  solid pale lines at merges. Nothing painted on the ground at a fork. An announced fork has a straight before it and a
  gantry; roads that leave at the same place share one gantry whose legs are outside all of them (`forksStep` in
  `world/Extras.js`). Secret forks get the joined surface only.
- **A route must never share space with the circuit except along its lanes.** It rises beside the road before it crosses over
  it, and it goes on the side the road turns away from. `tools/full-audit.mjs` and `tools/route-gap.mjs` find this.
- **Open areas** are very wide road with things on it. `b.guide([[back, frac], …])` gives the line rivals follow through one,
  and `b.guideAlt(...)` gives them other lines to share out between. The builder's own comment still says the guide is
  painted on the ground. THE OWNER DOES NOT WANT A ROAD FORCED THROUGH AN OPEN AREA, on any circuit
  (`02-owner-rules.md`): Frostbite's lake and Wake's pack ice have no line now; the rest is open work in `NEXT.md`. The early
  text's sizes (80 to 92 m wide, 450 to 600 m long, road over 48 m wide drawn as plain ground) are not verified.
- **Moving obstacles** are large, slow and belong to the place. They face the way they go and come about at each end.
- **Scenery for all this** is `world/Extras.js`, switched on by `extras: { kit }` in a circuit's `meta.theme`: piers under
  routes, obstacle and hole props, the roof and light shafts over an `under` route, fork gantries, and something in every
  jump's gap (`gapClear: true` removes the pylons that used to stand there). Each kit is one file in `world/kits/` with a
  handful of props in that world's colours and its `traits`.
  The shared pier is in three parts: `x_pier` (the stretched shaft), `x_pierfoot` and `x_pierhead` (neither stretched). A
  world with piers of its own says so: `extras.pier = { shaft, head }` for the routes and
  `_pylonsSteps(prop, { head, width })` for the circuit (Deeps: `viapier`, `viahead`).

### 6.2b The road mesh (`render/TrackMesh.js`)

- Built in chunks with two levels of detail. Runs of neighbouring far chunks are kept merged, one mesh a material, because
  the owner's card is bound by draws (`feature('roadRuns')`; `shared/performance.md`). A world may give `farRoad`: beyond that
  many metres only a road's lights are drawn (Deeps).
- Road textures are painted once per look (`render/RoadPaint.js`, a job on a worker thread where there are workers) and kept.
- `_buildGridPaint()`: paint at the start line on every circuit (chequered band, numbered grid boxes at `Race.js`'s own
  slots, rubber, hatching, count-down lines, three chevrons). Lit paint, not light. Skipped where the line is on river, ice
  or water, in a pipe, or on road narrower than 8 m or wider than 24 m half-width.
- Pipes: `_solidHalf()`. In a stretch that closes into a pipe the road keeps the width of the pipe's solid floor and the wings
  that rise from its edges are glass from the first row. The road/glass line runs along a mesh column.
- `_buildStuds` (centre-line and guide lights; there are no painted lane dashes), `_buildNoses` (a solid nose four metres
  deep under every lip and landing, tapering back over thirty, so the road never reads as a sheet), `_buildPads` (boost pads
  and launch runways: LIGHT ON THE ROAD and nothing else, by the owner's word; the `fixture` builder for plates and lamps is
  still in the file but nothing calls it), `_buildGates`, `_buildRailLights`, `_buildLake`.
- Straight road leaves out cross-sections that lie on the line between their neighbours. A facet squeezed to nothing borrows
  its neighbour's normal (`pushQuadStrip`), or it is lit black. A corkscrew's quads are cut along the valley diagonal
  (`twistUp`).
- Each route is a road in its own right, drawn by a copy of the builder, unless it is `hidden`.
- This file is shared code that reaches every circuit. It still tests the kind of stretch in places (`_isLake`, and the
  `PIPE` fill given to every closed pipe). The owner has rejected that way of working (`02-owner-rules.md`): a difference is
  to be measured from the place or declared as a value in the circuit's own file.
- TESTS ON A CIRCUIT'S OR A FEATURE'S NAME IN SHARED CODE, all that a search of `src/` found on 15 December (outside the
  layouts, worlds, kits and shows, which are a circuit's own files). Not to be changed unasked:
  1. `TrackMesh.js`, where the glass is made: `glassLook(this.glassMat, ctx, track && track.id === 'solstice')`, the
     barrel's tinted field on Solstice only.
  2. `TrackMesh.js` `update`: the light a closed pipe gives its road, `PIPE.value[3]`, is 0.03 where the circuit's id is
     `solstice` or `wake` and 0.09 anywhere else (a pattern tested against the id; a search for either name in quotes
     misses it, which is why earlier notes counted one test, not two).
  3. `Game.js` `_tick`: the launch sound is chosen by the feature's NAME (`/Cannon|Eruption|Bow Gun|Updraft|Catapult/`).
  Older notes say this list is in `issues/headlamps-by-brightness.md`: that file was rewritten and no longer has it.

### 6.3 Physics, race and AI

- `Vehicle` is arcade dynamics on any surface; every handling number is in `tuning.js`.
- `Race` runs the countdown, laps, positions, respawns (falling below a per-world floor, `floor` in the world) and the finish
  autopilot. Rivals are AI cars on the same track model (`AI.js`). `Stunts` scores tricks; its popups are hidden since 14
  December and the code stays.
- A fixed-step simulation (`DT` = 1/120 s, `game/shared.js`) runs inside the frame loop with an accumulator. Frame rate must
  never change behaviour: anything laid per frame is wrong (a car's wake once vanished at 165 Hz).
- Cup state: `startCup`, `_scoreCup`, `cupContinue`, `cupAdvance` in `game/Flow.js`.

### 6.4 World and scenery

- `World` (`render/World.js`) owns the sky, the ground (ocean, ice sheet, lava sea or none), the road mesh and one scenery
  object. A world is one file, `world/scenery/<Name>.js`, exporting `WORLD`: sky preset, ground, road look, scenery class,
  districts, loading labels, music key and tempo. `world/themes.js` only gathers them and merges in a circuit's own
  `meta.theme` (`themeFor`). A world may carry `haze: { color, density }`, which replaces the sky preset's fog.
- `SceneryBase` is the shared machinery; each world subclasses it with its own props and a list of steps. The four Frontier
  worlds subclass a base world (`Rapids` extends `Monsoon`, and so on).
- **Everything in a build is a generator.** Steps yield by the clock inside their loops (`spent()` from `core/Slice.js`;
  where a loop's turns are mostly cheap and now and then dear, an `if (spent()) yield;` goes straight before the dear call).
  A normal load drains the generator behind the loading screen; a preview drains it a slice a frame (6.6). Computing normals
  for a big mesh is `yield* normalsSteps(geo)` (`world/NormalsSteps.js`). `_tolerantSteps` cuts a step short with a warning
  when the road lacks the landmark it is built round. Keep new code in that shape: `node tools/warm-cost.mjs` lists every step
  that still takes too long, and `node tools/auto-yield.mjs` adds the time checks. `shared/performance.md`.
- `Occupancy` is a coarse grid of where the road is and how high. Terrain is clamped beneath it and props check it before
  being placed. Where a road is rolled or inverted the scenery passes `clearRows` so the ground stays out of the space cars
  use. One-off meshes protect their ground with `occ._mark` and are built early in `steps()`. `roadNear`, `roadAbove`,
  `airborne(u)` (is this stretch one that throws a car into the air: nothing hangs over it) are the questions scenery asks.
  `roadNear(x, y0, y1, z, r)` counts a road whose middle is within its own half-width plus r in plan, and stretches the
  height window by the same amount at both ends. For things that go UP from where they stand: `occ.skyGap(x, z, max)`
  (metres in plan to the nearest road at any height) and `occ.roadOver(x, z, r, y)` (is any road within r higher than y).
- `Scatter` batches props into instanced meshes, tinted per instance. `Scatter.declashSteps()` runs before the batches are
  built: props that stand in each other are removed by rank (plants before rocks before trees before huts) unless the pair
  is allowed, by kinds worked out from the prop's NAME in `world/Declash.js` (`KIND`, `fine(a, b)`); it is a job on a worker
  thread. `tools/clash-audit.mjs` prints the result. A new prop whose name matches the wrong pattern is ranked wrongly (a
  stand named with "berg" was once treated as rock). `Scatter.anyNear(x, z, r)` asks whether a prop already stands there.
- `_strewSteps(land, rng, n, prop, { flat, sky, slopeMax, ... })`: `flat` needs ground that varies by no more than that under
  the whole footprint and stands the prop on the lowest of it; `sky: r` puts nothing where a road passes over within r.
- What a world may say of itself (read by the base class and the audits): `this.airWhy = { prop: 'why it touches nothing' }`
  (the same as `air:` on each prop), `this.space = true` (Starfall: there is no ground to stand on), `this.strewOnGround`
  (strew only where the land as DRAWN is at the height asked about), `this.landSurf = [flat, steep]` (what the land is made
  of: `world/Surface.js`).
- **Living materials.** A prop can declare `anim` or `glowAnim`: sway, flutter, hang, awn, stream, string, lights, turn,
  swing, breathe, waddle, float, crown, bob, sign, pulse, spin, wheel, yaw, dangle, sweep, scan, leap, ember, fall, rise,
  throb, flicker (`LIFE` in `SceneryBase.js`). That selects a copy of the prop material whose vertex or fragment shader moves
  it, phased by instance position. No extra draw calls. An animal is NOT done by one of these (`shared/animals.md`).
  In `hang` whatever stands within 0.45 m of the prop's middle (x = 0) is taken for the pole and stays still, so hang the
  cloth from further out than that; `awn` (cloth in front of a wall) holds nothing still and only blows outward.
  Two kinds take numbers: `dangle:<height>_<x>_<z>` (a load on a line) and `sweep:<height>` (a searchlight). TWO TRAPS:
  NO `anim` REACHES A MOVER (`_mover` draws a prop with the plain prop material, so a sliding obstacle declared
  `anim: 'waddle'` does not waddle); and a `glowAnim` is a second material with its own motion, so on a prop whose body
  bobs or spins the lamps are left behind in the air (the kits' haulers, drones and mines carry none for that reason).
- **Cloth.** A scenery lists its cloth props in `this.cloth`; before the scatter is baked any instance whose cloth would be
  inside another prop or the road is removed. `this.wind` is one heading per world.
- Extras: weather particles (`_weather`), smoke (`_smoke`), chase lights, gliders and wing-flapping flyers.
- **Rivers and anything else that flows.** `_riverPath` or a hand-made list of points gives a line; `_nearPath` turns a line
  into a measure of how far any spot is from it, which terrain uses to cut a river bed, a canyon or open water; `_ribbon`
  lays one mesh along it. Water itself is `render/Water.js`; a world lists its liquids in `liquids()`
  (`shared/water-lava-ice.md`).
- **Lofts.** `_loft` / `_loftSteps` skin a cross-section along a row of stations. The ring of a profile must go the same way
  round at every station or the skin is inside out and shows nothing.
- **Land.** `world/Terrain.js`: tiles take `sea` (cells wholly below it are left out, so an asteroid can be a height field
  with an edge), `lift` and `shape` hooks, and are tagged `userData.land`. `landColour(biome, x, h, z, slope, maxH)` gives a
  built cliff the land's own colour: it repeats the terrain mesh's sums, so KEEP THE TWO ALIKE. Land cannot overhang and
  cannot stand within about 40 m of a road without leaning through it: close walls are built skins (Deeps' Coils, Rapids' Veil).
- **Things that go off.** A scenery can push `{ x, y, z, size }` on to `this.booms`; the game plays a thump by distance and
  shakes the first-person camera if it was close (`Game._boom`).
- **The crowd** is `world/Crowd.js` and `SceneryBase._buildCrowd`: `shared/general.md`.

### 6.5 Rendering

- `Graphics` owns the renderer, the frame graph, cascaded shadows (CSM) and the quality tier. `PostFX` does bloom, motion
  blur, light rays, corner shading and grading. It also holds the light meter the day headlamps read (`METER_FRAG`:
  `shared/cars-and-driving.md`) and `air()`, snow in the air by depth with the car's lamp shining in it (`gfx.air`,
  `gfx.lamp`: `shared/rendering-and-shaders.md`). `Sky` is a baked volumetric
  cube with an analytic layer on top (stars, aurora, ash, deep space, a planet); `Clouds.js` moves the clouds. Sky presets:
  golden, dawn, noon, dusk, and one signature sky a world (aurora, ashfall, orbit, monsoon, midnightsun, emberdusk, armada).
- Quality tiers Low, Medium, High, Ultra are budgets in `Settings.js`. A first-boot benchmark picks one; a monitor steps down
  if frames stay slow (an option since 14 December). Tiers switch live.
- `CarModel` builds the four designs from lists of parts by material.
- `TrophyRoom` (`render/Trophy.js`) is a second small WebGL stage for the menus: it draws trophies and cars and copies them
  into 2D canvases (how the results board is drawn: not verified).
- Surfaces and lettering: tiling detail is in the surface texture (`render/SurfaceTex.js`, `world/Surface.js`); anything at an
  exact spot is a decal (`world/props/decals.js`, `render/DecalTex.js`). `../CLAUDE.md`.

### 6.6 Preparing a world in the background

The principle is that nothing here may hold up a frame. Two uses.

**The circuit behind the menus** (`game/Previews.js`):
1. **Build** a slice a frame, a few milliseconds at a time.
2. **Compile**: hand its shaders to the driver a few at a time, then wait without asking (asking blocks).
3. **Upload**: draw its meshes, a few per frame, into a scrap target through a camera that only sees them, which puts them on
   the GPU. Bake its sky into a spare cube a strip at a time.
4. **Swap**: fade quickly to black, exchange the two worlds (pointers and layer masks only), draw a few frames unseen, fade
   back. The old world is freed a little at a time afterwards (`_retire`, `_freeStep`).
A governor times every frame against the usual frame time and holds preparation back when one runs long. A world that leaves
the screen behind the menu is PUT ASIDE whole, on the graphics card, so showing it again is a change of places with no
loading: one is kept on the lower tiers and two on High and Ultra (`_parkWorld`).

**Warming the other worlds** (`game/Warm.js`). Each world brings its own shaders, road textures and grids, and the first time
any is wanted the frame that wants it stops. So each other world is built once purely to hand those to the driver, then thrown
away. This is NOT behind the first loading screen any more (it was two thirds of the first load): it runs after the game is
up, behind the menu, a slice a frame (`_bgWarmStep`, `WARM_WHEN_IDLE` in `game/shared.js`), giving way to anything else.
- ONLY WHERE THE BROWSER CAN COMPILE SHADERS QUIETLY (`_quietCompile`: it needs `KHR_parallel_shader_compile`, which Chrome
  and Edge have). FIREFOX, THE OWNER'S BROWSER, DOES NOT: there circuits are prepared only behind loading screens (a cup's
  when the cup is chosen, any circuit's when it is raced), and the menu is left alone. `shared/firefox.md`.
- Choosing a cup (`prepareCup`) puts up a loading screen while those of its circuits not yet warmed are done at full speed
  and its first circuit is put behind the menu. While a cup's screen or Select Course is open the background warm of other
  worlds is held (`_cupFocus`).
- `_precompile` builds the scene's shaders, and the cockpit's too, at load.

**Shaders are kept for the whole session** (`_pinPrograms`, `_keepShaders` in `game/Warm.js`). three.js frees a program when
its last material goes; recompiling it when a world returned was the main cause of stutter on real hardware.

F3 (or `#fps` in the address) shows, at the top left: frames a second, whether there are worker threads, which circuit is
being prepared and which are kept ready.

### 6.7 UI, input, audio, saves

- `ui/UI.js` builds every screen from item lists. Screens can carry a grid of cells (cups, course pictures, garage).
  `ui.mode` is `pointer` or `keys`. `ui/Fx.js` draws the flag and the celebration.
- `ui/index.html` shows no interface until the fonts are in.
- The course pictures are generated: `node tools/thumbs.mjs [circuit …]` writes `src/ui/thumbs.js`; `tools/thumbs.json` records
  where each is taken and what it is of. Run it for every new circuit and when a world's look changes, then build.
- `Input.js` has fixed menu keys, rebindable action bindings, gamepad and touch.
- `Audio.js` synthesises the engine, effects and an adaptive soundtrack whose key and tempo follow the world. The car's sound
  loops exist only during a race (`Audio.world(on)`). Lava has its own sounds (`audio/LavaSounds.js`). The music scheduler
  writes notes ahead of time so a busy frame cannot starve it (not verified).
- `Settings.js` persists options and records (per circuit; per cup id; and per difficulty in `records.cupsBy`).
- `shared/ui-hud-audio.md` has the state of the menus, HUD and options.

### 6.8 Debugging

- URL hash (`game/shared.js` `HASH`): `q=low|medium|high|ultra`, `track=<id>`, `autostart=race|timeattack|cup`, `auto` (an
  autopilot drives), `tod=<sky preset>`, `nodr` (no dynamic resolution), `sky=<size>x<steps>`, `fps`. Other switches are read
  where they are used (for example `landfacets=1`, `settle=0|1|2`, `coarse=0`, `merge=0`, `landmerge=0`, `moverinst=0`,
  `noshfar`, `glowbake=0`); the review tools add more (`05-working-method.md`). Without `track=` the circuit behind the menu
  is chosen at random at each start (`Game.boot`). A `tod=` pin lasts one visit: it sets `skyLock`, which is cleared at the
  next start without it (a review at noon once left every later visit at noon, Solstice's nightfall included).
- In the page: `window.__game`, `__ready`, `__debugInfo()`, `__cam = { pos, look, fov }` for a free camera,
  `__game.debugTeleport(s, speed, a, routeName)`, `__game.debugFinish(pos)`, `scenery.audit()` (props near the road),
  `scenery.auditTerrain()` (ground through the road), and `window.__review` (`game/Remote.js`; `05-working-method.md`).
- WHEN SOMETHING THROWS: `Game._fault(where, e)` shows a red box (what, which part of the frame, the build's name, the first
  places in the stack); `node tools/where.mjs <build> <line>:<col>` reads it. A session that was cut off leaves a "black
  box" line shown on the next start. `node tools/tdz.mjs` finds names used before they are made (a show once froze the game
  that way on the first frame of a jump). All of this is set out in `shared/tools-and-testing.md` and `shared/ui-hud-audio.md`.
- The free camera: Shift+Alt+C in a race (`game/FreeCamera.js`; `shared/cars-and-driving.md`).

### Set pieces

Moved to `04b-set-pieces.md` (the eight shows and what each does, `Fx` particles, timing by the player's arrival, fire, the
whiteout, Mirror Lake, jump-gap rings, creatures, and what to run after changing a show).

### After the flag

- `Audio.worldBus` / `worldVerb` carry every race sound; `ui()` and `fanfare()` bypass them. `finishMix(true)` takes the world
  down and the music up (the early text's figures, a 1.4 s time constant and 1.75, are not verified).
- `Game.scoreDue` is set when the finish timer runs out and cleared only by a new race or the menu. While it is set and no
  screen is open, the score screen is reopened, so nothing can leave the player watching the lap of honour with no way on.
- `CameraRig.cine` is the film-crew camera; `.scoring` on the root element hides `#hud`, `#announce` and `#feed`. The
  driver's-seat effects (speed blur, the boost's colour split, the streaks) are off whenever that camera has the picture
  (`seat` in `Game.js`).
- `tools/esc-test.mjs` presses Escape during the finish and on the standings and checks the screen survives.

## 7. Adding things

- **A circuit, a cup, a world, a kit, a show:** `03-circuits-and-cups.md`. Iterate a new road with `export-track` and
  `sim-test` until it closes, clears itself and every lap passes; run `terrain-audit` and `full-audit`.
- **A route:** two marks in the layout and an entry in its `routes()`. `marks.mjs <id> <from> <to>` says where one mark is
  from the other (forward, right, up) so the pieces can be sized; `flex.mjs` prints each route's length; `plan2.mjs <id>`
  draws the circuit and every route in plan with heights and every crossing (no browser); `sim-test` drives every route and
  prints the time each way; `tour` takes `name:s` to put the car on a route and `route-shot` gives a free camera along one.
  `race-test` reports which routes rivals took. `route-gap.mjs` after any change of width.
- **Shaping a lap:** `open-shot` draws layouts before closure and `plan-shot` after. When the flex straights come out long,
  turn the excess into a feature on the same heading rather than leaving a straight.
- **Corkscrews and wall rides near the ground:** lift the road first (`seg(60, { lift: 12, magnet: true })`) and drop it
  after, or the turning road sweeps through the ground. Put a short straight before rollers that follow a bend.
- **A car:** an entry in `CARS` and `DESIGNS` in `CarModel.js`. Keep the footprint, give it axles and a rear light, and check
  the view from the seat. (The car's shape is the owner's call.)
- **A prop:** read `../CLAUDE.md` first (its heading on building a model). A prop that should move declares `anim` or `glowAnim`;
  one meant to be in the air declares `air` with its reason and must also move (`shared/general.md`).
- **Anything slow at load:** make it a generator step that yields by the clock, or a job on a worker thread.

## 8. Traps and limits

- **What has and has not been seen on real hardware.** The cloud workspace is headless Chrome on a software renderer: time
  is frozen in stills and frame times mean nothing there. Since 13 December timings and looks are also taken on the owner's
  own card through his Chrome (`05-working-method.md`). Neither shows Firefox, which is what he plays in.
- CSM overwrites `material.onBeforeCompile` whenever quality changes. Lit materials that patch their shader go through
  `addHook` (`render/Graphics.js`) so both hooks run.
- Hand-written shaders must go through `_keepShaders`, or three.js renumbers them and compiles them again.
- In a shader never `pow(x, 2.0)` a value that can be negative, and guard every normalize, sqrt and division: on the owner's
  card a NaN draws black pixels with a glow halo. GLSL words that are taken and cost a build each: `flat`, `cast`.
- The kit's glow is OPAQUE: never use it for something meant to be seen through.
- `s.box(w, h, d, x, y, z)` in the prop kit STANDS ON y; `s.beam(...)` is the one centred on its own origin. More kit traps:
  `shared/general.md`.
- `b.lanes(back, [fracs…], len, gap)` lays its strips one after another from `back` metres behind the turtle, each `len + gap`
  further on (26 + 34 m unless given). They must all fit inside `back`: a strip that would start ahead of the last point laid
  throws (`this.points[i]` is undefined).
- A worker thread runs the game's own script: no module may touch `document` or `window` as it loads
  (`tools/jobs-test.mjs`).
- During a background build two worlds and two skies are in memory at once, plus any put aside.
- Prettier (print width 160) can change quoting: re-check exact-string edits afterwards.
- Not verified, carried from the early text: the garage, the car buttons and the results board share one car model, so
  whatever draws must set paint and design first; audio worklets and some worker features behave differently when the file
  is opened from disk rather than served; rivals never fall through holes and are never knocked by obstacles; the under-ice
  roof faces inward only.
- Route times come from the simulator's test driver, not from people. The early text's per-route figures for the Crossroads
  circuits are not repeated here: the roads have changed since and nobody has re-measured.
