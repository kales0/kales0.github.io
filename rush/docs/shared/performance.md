# Performance: what a frame costs, draws, far versions, workers

## Now

Known current on 14 December (the rest is below, undistilled):
- The frame on his card is bound by script: draws, not triangles or pixels (see CLAUDE.md). Measure in one loaded page.
- Render scale no longer has a per-quality cap: one 3840x2160 ceiling. He has run at 200 %.

Not yet distilled. The notes below were sorted here by a script from the dated log, oldest first; a later note overrides an earlier one. When this subject is next worked on, write what is true now in this section and delete the notes it replaces.

## Notes from the old log

### 2026-12-07-and-before · 4d-5 — after `1796610676-da50`

- **Wakes are worked out against the water** (Game.js): the river has a velocity (`look.river.speed`, with or against the lap either side of `look.river.flip`), a car's wake comes from its speed through the water, and `WaterInteraction.update(..., flow)` carries the whole foam map downstream. A parked car trails a wake; the shader draws a wake as solid white (`wake`) and tilts the surface by the foam map's slope, so it no longer reads as the river's own lace made brighter (which is why nobody could see it). `tools/wake-shot.mjs` has `PARK=1`.


### 2026-12-08 · 4f · Menus, 8 December 2026

- **Fast previews** (`previewTrack(id, dwell, fast)`, `pv.fast`): asked for by hand, so built at full speed instead of in spare frame time. `previewNow(id)` cancels whatever was being prepared and shows that circuit. A click on a round on the cup screen calls it; so does the course select.


### 2026-12-08 · 4g · Deleting things safely, far versions, liquids (8 December 2026)

**Far versions of heavy props** (`withLod` in `Geo.js`, `prop.lod`, `Scatter`): the same recipe built coarser (round shapes with half the sides, parts too small or thin left out), drawn instead of the full one beyond `lodAt` (six times the prop's size, 120 to 350 m). Only for batches of 60,000 triangles or more. `def(name, fn, { lod: false })` opts a prop out.

**Choosing a cup** no longer warms the circuit it is about to show (it was being built twice), and the hidden build runs at 40 ms a frame.

- **Clicking a round (or choosing a course)** darkens the picture at once (`pv.dark`, set in `previewNow`); the circuit is then built behind the dark at 40 ms a frame and shown. It used to build for a second or two first and only then fade.

- **Nothing is prepared while a menu is simply showing** (`WARM_WHEN_IDLE = false` in `Game.js`). The background warm ran on the main thread (it has to: building a world and compiling shaders both need it) and made the menu stutter. Circuits are now prepared only behind a loading screen: a cup's when the cup is chosen, any circuit when it is raced. `bgwarm-test.mjs` is gone with it.


### 2026-12-08 · 4h · Worker threads (8 December 2026)

**The game now has worker threads, and the rule for using them.** `core/Jobs.js` runs JOBS: a name and a plain function of plain data (`jobs/index.js`). On the page a job goes to a small pool of workers (`runJob`), or from a generator build `const r = yield* awaitJob('name', payload)`, which yields until the answer is in while the game goes on drawing. Where workers cannot be had, where one fails, where one has not answered in ten seconds, or where a tool drives a build straight through without letting the page breathe, the same function is run on the main thread: the result is identical either way (`node tools/jobs-test.mjs` checks that bit for bit).

- The worker's code is its own bundle: `src/worker.js` → built by `tools/build.mjs` → carried in the page as text (`#worker-src`) and started from a Blob. It must stay free of three.js scene code and of anything that touches the document. **(Superseded in 4l: the workers now run the game's own script; there is no separate bundle.)**

- **Jobs so far:** `roadPaint` (a look's three road textures: 2D canvas work, `render/RoadPaint.js`; a worker sends them back as bitmaps, turned over so the GPU sees the same picture) and `contactCut` (every prop standing in water cut by the water's surface, `world/ContactCut.js`). `World.stage` waits for the road textures before building the road.

- **What cannot go to a worker:** anything that makes three.js objects for the scene, and shader compiling: the graphics context lives on the main thread. So the pattern is always the same three steps: gather plain data here, compute on the worker, build the objects here.


### 2026-12-08 · 4i · Preparing circuits behind the menu, without holding it up (8 December 2026, later)

- **Jobs on worker threads** (`jobs/index.js`): `roadPaint`, `contactCut`, `occupancy` (the survey of where the road is; the worker builds the road from the circuit's id, so `Occupancy` keeps its numbers apart from the functions that read them: `_followData` / `_followFns`), `veinPaint`. `tools/jobs-test.mjs` checks each against the main thread, bit for bit.

- **The loading screen** keeps working through bare yields and only lets the frame go for a number (progress) or `'wait'` (a worker is busy): `World.load` passes `[progress, label, waiting]`. Before this, every bare yield cost a whole frame and the first load had doubled.

- Shader compiling: the calls are made on the main thread, but the compiling itself is done by the browser off it where `KHR_parallel_shader_compile` is supported (the build waits on `isReady()` and never blocks for it).

- **Firefox:** it has no `KHR_parallel_shader_compile`, so every shader compiled there stalls the drawing whatever is done on our side. Background preparation is therefore only run where that extension exists (`Game._quietCompile`); elsewhere circuits are prepared behind loading screens only. Not tested in Firefox itself: there is none in this workspace.


### 2026-12-09 · 4k · Nothing in a build holds a frame: the shared clock, more jobs, faster look-ups (9 December 2026)

- **One clock for every build step: `src/core/Slice.js`.** `if (spent()) yield;` between statements, and `if (spent(SL[k])) yield;` as the first thing in a loop, where `const SL = slots(n)` at the top of the file holds one count per such loop (the loop times its own turns and looks at the clock about every tenth of a millisecond: every turn if a turn is slow, every 32nd if it is quick; the count is the loop's for good, so a short loop gone through ten thousand times learns its pace once). A slice is 1.5 ms. Whoever drives a build generator calls `began()` before each `next()` (Warm, Previews, Loading do). There are about 1,850 of these checks and **nobody writes them by hand**:
  - `node tools/auto-yield.mjs <file or folder> …` puts one in every loop of every build step that has none (run it on new world code; it finds nothing when everything is covered).
  - `node tools/auto-yield.mjs --between <file> <function…|--all>` puts them between the top-level statements of a long straight-line step, turning the function into a generator if need be and listing the callers that must then `yield*` it.
  - Lessons, paid for: looking at the clock on every turn of a per-vertex loop was a third of the road mesh's whole cost; looking only every eighth turn of a loop that does real work each turn made a 40 ms step; a count made afresh each time a short inner loop was entered never learnt anything and looked every turn. Hence a lasting count per loop.

- **The idle budget follows the screen**: a quarter of a frame (1.5 ms at 165 Hz, 4 ms at 60), never a step started that could not end inside it (`Warm._bgWarmStep`).

- **Two more jobs on worker threads** (`jobs/index.js`):
  - `track`: laying a circuit out, sampling it and hanging its routes on it. The road comes back as data (`track/Carry.js`: `dryTrack` in the worker, `reviveTrack` on the page) and is the same object `makeTrack` would have made, property for property and in the same order; the few functions a road carries are made from numbers it carries (`Track.indexer`, `Routes.linkRoute` from a route's `map`). `makeTrackSteps(id)` is how a build gets a road; previews use it too. `tools/jobs-test.mjs` compares all 8 roads (about 100,000 values each, the routes, the shared holes, the functions' answers).
  - `declash`: which props have landed inside which (`world/Declash.js`; `Scatter.declashSteps` computes each prop's shape, sends the placements, takes out the losers). With no workers the same generator runs on the page in slices.

- **What is still long, and why** (see the figures in AUDIT.md): a single prop's geometry being made the first time it is used (the biggest props are 5 to 10 ms each, and a getter cannot wait for a worker); single calls into three.js on a large mesh (`computeVertexNormals`, `toNonIndexed`, an instanced mesh's bounds); and the garbage collector. To take prop geometry off the page the prop definitions (each world's `makeProps`, in the scenery files) would have to be importable by the worker without the scenery classes: they would move to files of their own, as the kits already are.


### 2026-12-09 · 4l · The game is its own worker; props made off the page; sea surf on; lake waves; anchors everywhere (9 December 2026, later)

- **The worker threads run the game's own script.** There is no separate worker bundle any more (`src/worker.js` is gone, and the page is 290 KB smaller for it). `src/main.js`: where there is no `document`, it is a worker and calls `serveJobs()` (core/Jobs.js); the pool is started from the text of the page's own `<script id="game-src">`. So **a job may use any code the game has**: the one rule is that no module touches `document` or `window` as it loads. `tools/jobs-test.mjs` fails if the workers do not start.

- **Prop shapes are made on the workers** (`world/PropDef.js`, the one place a prop is defined now: `propKit()`; `Props.js` uses it too). A build asks for the props it is about to need, all at once, a share to each worker (`SceneryBase._propsAhead`: the kit's props at the start, every placed prop before cloth is settled), and `take`s what comes back; the first time a prop is asked for its geometry is put together from those numbers. Far versions come with them for batches heavy enough to want one (`heavyBatch`, shared with Scatter). `tools/props-test.mjs`: every prop of every circuit, here and on a worker, identical to the last number.

- **`awaitAll(name, payloads)`** (core/Jobs.js): several jobs at once, one to each worker, null for any that could not be done on a worker (not then done on the page: for work only worth doing elsewhere).

- **New tools**: `props-test.mjs`, `shore-shot.mjs`, `index.mjs`; `warm-cost.mjs … alloc` (who asked for the memory).

- **Firefox**: could not be installed here (its download is blocked, and there is no package). What Firefox does differently for this game is one thing, no `KHR_parallel_shader_compile`, and headless Chrome on software graphics lacks it too, so the path Firefox takes (other circuits prepared behind loading screens, not behind the menu) is the path every headless test runs. Firefox itself is still untested.

- **Workers on the hosted page**: the host's rules say a page may start Web Workers from blob: URLs, which is how these start.


### 2026-12-09 · 4m · Worlds put aside; pictures on the Grand Prix screens; the collector; Firefox tested (9 December 2026, third pass)

- **Going back into a cup does not load anything.** The bug: cup A (loads), back, cup B (loads), back, cup A again, and a loading screen again. Nothing was being compiled twice; the world behind the menu had been freed when cup B's took its place, and cup A's first circuit was being BUILT again behind that screen. Now a world that leaves the screen behind the menu is put aside whole, on the graphics card, with the sky that lit it (`Previews._parkWorld`, `Sky.commit(keep)` / `Sky.restore`, `World.adopt(st, keep)`): showing it again is a change of places. One is kept on low and medium quality, two on high and ultra (`__parkMax` for tools); the oldest is freed to make room; all are freed when a race is loaded or the quality changes. `prepareCup` shows no loading screen when nothing needs warming and one of the cup's circuits is put aside: the cup opens at once and the circuit fades in behind it. A clicked round that is put aside comes back the same way. `tools/cupback-test.mjs`.

- **The collector.** `tools/gc-trace.mjs` counts its pauses while circuits are prepared; `tools/warm-cost.mjs … survive` says which lines made the memory that outlived a minor collection (that is what makes one slow: it copies what is alive). Half of it was the road's own vertex lists, plain arrays grown by `push`. They, the islands' triangles and the shore bands are now `Floats` / `Corners` (`render/Grow.js`): growable typed arrays the collector never moves, handing over exactly what `new Float32Array(list)` / `setIndex(list)` made. Memory outliving a minor collection, preparing seven circuits: 308 MB → under 180 MB. Use them for any new builder that pushes vertices.

- **Firefox is tested** (`tools/firefox-test.mjs`; Firefox 162 from conda-forge in `/opt/ff/env`, driven over WebDriver BiDi by `puppeteer-core`, under `xvfb-run` with software graphics because its headless mode has no 3D driver here). The game starts with no errors; the worker threads start; Firefox does not offer `KHR_parallel_shader_compile`, so nothing is prepared behind its menu (measured: none), a cup's circuits load behind its loading screen, and going back into a cup shows no loading screen.

- **A hosted page**: `tools/sandbox-test.mjs` runs the game in a sandboxed frame with no origin of its own (storage refused, as on the host): it starts, and the worker threads start. **F3** in the game now shows, beside the frame rate, whether there are worker threads, which circuit is being prepared and which are kept ready: on the live page that line is the proof.


### 2026-12-09 · 4o · Obsidian Deeps rebuilt from nothing (9 December 2026, the long session)

- **Walls in the road** (`b.wall(back, len, lat, half)` → an obstacle with `wall: true` and `u1`): a car slides along one as along a rail and goes round its ends (`Vehicle.step`, beside the round obstacles); rivals treat one as in the way for its whole length (`AI.js` `dodge(…, len)`); `Extras.obstaclesStep` does not draw them (the scenery does). The market's terraces and the flanks of its ramps are these, from the `BAZAAR` table the layout exports, and the scenery builds from the same table: what is drawn is what is hit.

**What it costs to draw** (software renderer, medium; `node tools/prop-cost.mjs deeps <s>`): 0.9 to 1.6 million triangles and 320 to 445 draws a frame (grid 1.33 M / 438; the Coils 1.33 M / 404; the market 1.61 M / 443; the Braids 0.90 M / 319), against 0.74 to 1.27 million and 185 to 405 for the old lap. It is the heaviest circuit in the game and it was half as heavy again before this was done about it:

- **`farRoad: 1500`** (the layout's `meta.theme`; `World._roadCtx` → `TrackMesh.update`): beyond that, only a road's LIGHTS are drawn, not its surface nor the structure under it. Twenty-three kilometres of road is 103 chunks of three draws each; in a canyon at dusk a road two kilometres off is its lights. 80 draws a frame.

- **`tools/prop-cost.mjs <id> <s> [q]`**: exactly which props a frame is drawing at a place, how many triangles each, how many squares, and which are also going into the shadow maps. This is the tool that found all of the above; `where-cost.mjs`'s per-prop column is noise (its per-kind totals are sound).

- **Life in the market**: chimneys that smoke and stalls that steam (`skyLife`), half the signs stutter, lantern brackets, shelves inside the lit counters, the purple creeper down the walls (`vine`: big enough to see from a car), planters on the parapets.


### 2026-12-09 · 4q · Obsidian Deeps, the owner's second drive (9 December 2026, later still)

**The market is laid out by its streets** (`BAZAAR` in `layouts/deeps.js`, a function now, not a table). 160 m wide, 760 m long. Six streets (`STREETS`), each a line through control points eased so that nothing is tighter than a 130 m radius; everything in the road that is not within 8.5 m of a street's middle is built on. So streets bend, fork (A/F at 230 m, C/E at 440 m) and run together (D into B at 400 m, A into B at 640 m), and there is no straight way through at street level. The complement is cut into `chains` (a building: where its middle is and half how thick it is, every 4 m), and BOTH the walls a car is stopped by and the buildings the scenery draws are made from them.

**Cloth across the canyon** (`_strings`, `_stringLine`; props `pennant_0..2`, `ribbon_0..1`, `cord`; LIFE kind `stream` in SceneryBase). Where a sail used to be pitched there are three lines one behind another at different heights and sags, each hung with woven pennants (bands of triangles point up and point down, two colours to a band) and a long ribbon every fifteen metres or so that turns over along its length. Every piece is its own instance, so nothing is stretched by the span. `stream`: what hangs is blown out downwind and shivers, what trails streams with waves growing to its end and droops between gusts; downwind is the prop's +Z, which `_stringLine` points along the road there.

**Cost**: the market is now 1.7 to 1.8 M triangles and about 420 draws on medium (it is three times the floor area it was); the slot 0.9 M. The market's trim has a 300 to 380 m reach and is cut into 240 m squares (`cell`).


### 2026-12-09 · 4r · Lava is one substance; the Great Wheel; the market's cost (9 December 2026, last pass)

**The market's cost**: fronts, pilasters, cornices, upper windows and shades have a `reach` of 200 to 240 m and are cut into 150 m squares; signs 300, vines 260, lanterns 380; `front_round` and `upwin` no longer keep lights beyond reach; roof domes, catchers, condensers and shutters have fewer faces; three stations a house in the terrace lofts. 1.70–1.80 M → about 1.50–1.58 M triangles, 414–439 draws at s = 6900 / 7200 on medium. `tools/prop-cost.mjs <id> <s> [q]` lists every prop's triangles and draws at a place.


### 2026-12-10 · 4u · The last third reshaped; eruptions; a lake that moves; geode masonry; high flag lines (10 December 2026)

**High flag lines** (`_highlines`): wall to wall 30–120 m over the road, one or two at a place, each to the other wall some way up or down the canyon at its own height. Thinned after the first try took the frame from 531 to 805 draws: now 329 draws, 1.16 M triangles at s = 5000.


### 2026-12-11 · 4z · A second round from his playing it (11 December 2026)

1. **"I am seeing glitching solid black things with white outlines something is wrong"** (dotted black arcs in the air). NOT A NUMBER, in the beams' shader: `pow(1.0 - vAl, 1.6)` where `vAl` is 1 at every corner of a beam's far ring and comes out of the interpolation a hair over 1 on a real graphics card; pow() of a negative is undefined, the pixel is NaN, and bloom draws a white edge round the black. (The same line had a smoothstep with its edges the wrong way round, also undefined.) The software renderer the stills are made on gave what was meant at high quality; it showed at medium, and I saw it in a still and did not look. `al` is clamped. RULE: clamp anything that goes into pow(); never smoothstep(a, b, x) with a > b.


### 2026-12-11 · 4ab · The lava's sounds again: nothing with a pitch (10 December 2026)

1. **Why drums.** 4aa's eruption was oscillators falling in pitch (150→36 Hz sine, a triangle over it): that is how a kick drum is made. **Now there is no oscillator in any of it.** `src/audio/LavaSounds.js` writes the sounds out sample by sample, from noise only, into buffers (4 takes of each, about 20 ms of work, one take between frames, at the first burst anywhere on the map: `audio.warmLava()`):
   - going up (`erupt`, 2.1 to 3 s): the BOOM of the crust (noise under a low-pass shutting from 745 Hz to 45 in a twentieth of a second, driven dense), the ground (noise rung at 36 Hz), the FWOOSH (a band of noise that swells and climbs to its peak at 0.16 to 0.37 s and sinks as the fountain falls), the FIRE (a roar between 130 and 850 Hz that trembles), spatter snaps;
   - coming down (`impact`, 1.7 to 2.4 s): a crack, the EXPLOSION (the same boom, harder: from 1240 Hz to 38), the ground at 33 Hz, splatter (a band falling from 1600 Hz) and two to four glops, the rolling rumble after, hiss.
   Each play: a take other than the last, speed 0.86 to 1.16 divided by size^0.3 (the bigger, the deeper and longer), a low-pass by distance (`17 kHz · e^(-d/85)`), more of the canyon's echo with distance. One source, one filter, one gain, one panner per sound.


### 2026-12-11 · 4ad · A long round from his playing it (11 December 2026)

- CHECKED on this build: sim-test 11/11 (every route; the Blowhole's flight is 2.07 s); race-test nobody lost in any race; float check: nothing unexplained in the air (19 914 things; the sixteen kinds of shop sign are listed as touching nothing, which they are meant to: each hovers on a lifter with rings of light under it and bobs; the big sign, the sleds and the hoops are listed as moved by a show, as before); bury-audit: no house, hall, tower or awning half or more inside rock (was 11, 2, 2 and 4); what it lists is cord ends in walls and three piers standing in the ground; full audit: only the market's own entries, as before; `check quick` all 8 circuits; fingerprints: the other seven the same, deeps saved (1 979 155 triangles, 548 draw calls at the show's own count).


### 2026-12-11 · 4ae · The same day, from the build of 4ad (11 December 2026)

- `tools/tri-audit.mjs <track> <s,…>`: what a frame costs at a place, and every visible mesh's triangles by name. At the market (from the car, high): 2.48 M triangles in 613 calls; the biggest named things are the pennants (121k), the crystals (109k for six hundred of them), the shop fronts, and the crowd in the stands at the line (192k). Nothing is one thing's fault.

- The shop signs' tubes are five-sided in 0.3 m pieces (were six-sided in 0.22): a third fewer triangles, and no difference at ten metres across.


### 2026-12-11 · 4af · Clouds that move, and a sky of its own for every world (11 December 2026)

- TOOLS (new): `tools/sky-shot.mjs <track> "<az°>,<el°>[,<fov>[,<+seconds>]]" … [quality]` → `dist/sky.png` (stills of the sky from 120 m over the start, by bearing from the sun; `TOD=dawn|noon|dusk|golden` in the environment for a circuit that takes the player's time of day; it prints shader errors); `tools/sky-cost.mjs <track> "<az>,<el>" [quality]` (frame time with the clouds on and off).

- CHECKED: stills of the sky on the Deeps, Solstice (golden, dawn, noon, dusk), Cinder, Rapids and Wake, in several directions, and at Low on the Deeps; two stills ninety seconds apart show the deck has moved. COST, in the software renderer here, where only the ratio means anything: a frame looking across the Deeps at 20° went from about 865 ms to 1083 ms with the clouds on; straight up over Solstice (nothing but sky) from 275 to 515.


### 2026-12-11 · 4ag · "game broke when I hit this jump": a still picture with the race going on behind it (11 December 2026)

- Context lost: said in the same box. Context restored: the sky is baked again a face a frame (`Sky.rebake`, `World.rebakeStep`), every program compiled again, the box taken away, a toast.


### 2026-12-11 · 4aj · A review of every circuit, begun (11 December 2026)

- **New tools**: `prop-census <track>` (every placed prop measured: `review/props-<track>.json`); `prop-sheet <track>` (every prop drawn by itself, forty to a sheet; `ONLY=a,b,c` for named ones); `flow-notes <track …>` (a lap as numbers, no browser); `device-shot [device …]` (every menu at phone and tablet sizes, photographed and measured: `review/menus-*.jpg`, `review/menus.txt`); `look-at <track> "x,y,z[,dist]"` (a still of a place in world coordinates, as the audits print them); `profile-lap <track> <from sample> [frames]` (the browser's profiler over a stretch, with file and line). `lap-test` prints script ms a frame and what is held at the start and end of a race.


### 2026-12-12 · 4ak. The review, second sitting: surfaces, contact shade, windows; positions; ~70 props rebuilt (12 December)

Tools new this sitting: `tools/motion-audit.mjs <track> [s]` (everything that moves, followed through time: under the
ground, in the road, inside what stands, inside each other); `TOD=noon|dusk` for the still tools; `prop-sheet` draws named
props four across; `float-audit` knows towers, things carried by a legitimate floater, `glowAnim` as moving, and space.
New animation kinds: `dangle:<y>_<x>_<z>`, `sweep:<y>`. `this.airWhy`, `this.space`, `this.strewOnGround`, `this.landSurf`
on a scenery. See NEXT.md for what is still to do, in order.


### 2026-12-12 · 4am. The crowd (12 December)

- `src/world/Crowd.js`: NINE kinds of spectator on one frame (feet at 0, facing +z, shoulders at (±0.2, 0.98), a second pair
  at 0.76): human in a flight suit (helmet with lit visor or bare-headed, some with a pack), tall grey, four-armed brute in a
  breastplate, robed tentacle-face, machine, slug with eye stalks, and three short ones: snout (horns, goggles, trunk), bird
  in a poncho, cart (three wheels, an eye on a neck). All our own designs. Near shapes 160–230 triangles, far shapes 56–104.


### 2026-12-12 · 4an. Fourth sitting: all eight circuits' props, motion, fighting faces (12 December)

- **Quality passes merged for seven circuits** (four helpers; their logs are review/progress-*.md): Deeps (trucks, flood
  rigs, signs, rope bridge, chimneys, jars, foundry and its crucible on bearings, kilns, King, coloured geode crystals),
  Cinder (charred trees, firebird, ziggurat, lava falls down the walls), Frostbite (boulder with a snow cap, fishing huts,
  yeti, wyrm, ice spikes; the LIFT: sheave trains tilted to the cable, bull wheels at the ends, cabins round a loop),
  Rapids (palm, fern, bloom, reeds, lily, stilt house, river stand, gantry, pagoda; tinted companions `_petals`/`_linen`),
  Wake (vertebra, ribs, skull, gantry, blowholes, hummocks, tusk in real ice), Starfall (moonlet with mining rigs, spoke,
  Ring plates that now meet), Dreadnought (roadpod, launch, engine, bridge, frigate, turret, mine). Materials audited on
  all. Start line, High, triangles/draws: cinder 1716k/505, deeps 1793k/531, dreadnought 1227k/416, frostbite 1421k/517,
  rapids 2191k/639, solstice 1494k/357, starfall 1024k/365, wake 1086k/380. (Draws are up 15–25 %: far versions cut
  batches into squares, and nine crowd kinds.)

- **In motion**: `MOTION=1 node tools/prop-sheet.mjs <circuit>` draws every prop whose shape moves four times, 0.9 s apart
  (review/sheet-<circuit>-motion-N.jpg). Read for all eight. Fixed from it: Deeps `dish` (turned over a post that did not
  reach it: turntable, neck, yoke), Cinder ladle crane's swing point, Frostbite gate flag and penguin, Rapids pennant heap,
  Starfall dome motors' glow, Dreadnought bridge radars moved apart.

- **Faces the right way**: `tools/inside-out.mjs` clean on all eight (a dozen cloth triangles on garlands and bunting).


### 2026-12-12 · 4ao. The road up close; landmarks keep their shape longer (12 December)

- The owner: far versions "need to keep similar shapes so the swapping of models is not super obvious". Scatter: a prop
  over 30 m of which there are 40 or fewer keeps its near shape to nine times its size (up to 900 m; it was six times, up
  to 350). `FAR=1 node tools/prop-sheet.mjs <circuit>` draws near and far side by side. Helpers are remaking the far
  versions to the near ones' shapes (not in this build).


### 2026-12-12 · 4ap. Far versions are the near ones' shapes (12 December)

The owner: far versions "need to keep similar shapes so the swapping of models is not super obvious.. the flying islands in
prix 1 map 1 have less segments far away then closer.. so they go from say 3 or 4 rings to suddenly 8".

- Every far version that the game really draws, on all eight circuits, is now made from the near one's own numbers: one
  builder with a `far` flag, or `farFrom(builder)` (Props.js / Narrows.js: the near builder run again leaving out only what
  is under a pixel at the swap distance), or `keepShape` for automatic ones. Same beds, ledges, tiers, bands, colours,
  foot and top; fewer sides round a section only where it does not show. Floating island: 8 beds near and far (748 / 505
  triangles); sea stack 11 and 11. Logs: review/progress-lod-*.md. Props whose far version is never drawn, or that are
  few and cheap, have `lod: false`.

- Shared route pier `x_pier` (Extras.js) rebuilt (footing, collars, crosshead), no far version.

- Start line, High, triangles/draws after this: cinder 1787k/505, deeps 1871k/532, dreadnought 1255k/416, frostbite
  1495k/531, rapids 2283k/639, solstice 1577k/353, starfall 1148k/369, wake 1068k/403 (far versions carry more; about
  +4 % a circuit).


### 2026-12-12 · 4aq. The grid in the shade and the lines on the sea (12 December)

- (4aq, more) The owner: "with it all off on load I keep a consistent 165fps, so is there a flaw causing it to lower when it
  did not need to?" With dynamic resolution off from the start nothing lowered it; his case at full size was the third
  cause: the depth buffer itself. Near 0.6, far 90000, 24 bits: depths are known to about z²/10⁷ metres (4 mm at 200 m,
  14 mm at 380), and the shading asked whether three depths differed by 2.4 cm out to 380 m: beyond about 250 m its answer
  flipped along the contours of the stored depth. The cure already published covers it (a hollow must be deeper than
  0.04 + 0.0012·z, and the shading ends by 220 m). And a real flaw of the kind he asked about, with dynamic resolution ON:
  one long frame (a circuit being built, the tab coming back) went into the average and took the picture down a step at
  once: frames of 0.25 s or more are now left out and none counts for more than 50 ms.

- (4aq, more) The owner had dynamic resolution OFF and quality High when he saw it. Two ways the corner shading's depths
  fell between texels even so: (1) `Graphics._dynamicRes` only ever put the picture back to full size while dynamic
  resolution was ON: switched off after it had dropped, the picture stayed small for the rest of the session (FIXED: off
  restores the tier's own scale within 1.5 s); (2) while boosting, the final pass pinches the lens, and its sampling
  coordinate is no longer on pixel centres. The whole-texel reads cure the shading in every case.


### 2026-12-12 · 4ar. The road after a change of quality (12 December)

The owner: "if I open the map on high .. switch it to medium manually, then back to high.. the road texture breaks" (a net
of dotted lines over the road). Taking the shadow cascades down (`CSM.dispose`) DELETES `onBeforeCompile` from every
registered material, the road's stones hook (4ao) with it; the road's program key still named the hook, so it was given
its old program, which read a texture nobody now supplied (whatever was bound). `Graphics.rehooks`: a set of functions
called at the end of `_buildLights`; `roadDetail(mat, ctx)` adds its (idempotent) installer and takes it out when the
material is unregistered. The scenery's materials already did the same through `_lifeInstalls`. Test:
`node tools/quality-flip.mjs [track] [sample]`: a still low over the road at High, another after High → Medium → High, side
by side (it showed the fault on the previous build and shows none now). ANY new shader hook on a registered material must
be re-installed this way.


### 2026-12-12 · 4as. Part 6 on every circuit: positions, motion, and the props that were still weak (12 December)

- **Shared**: `Scatter`: a far version casts its shadow only from near by (`loShade`: ten times its size, 250–600 m; it was
  1200 m for all): draws at the start line cinder 505 → 449, frostbite 531 → 474, rapids 639 → 525, starfall 369 → 349,
  wake 403 → 371. `tools/float-band.mjs` (the float audit in strips: `BN=4 BI=0..3`; the whole audit no longer fits in
  memory on the big circuits). The motion audit skips put-away pool instances.

- Still open: Rapids float strip; Rapids/Wake bury findings not looked at in the world (sampans and cloths 52 m off the
  road, logs, hummocks 85 % in the floe, blowrim in a seal x3); props still weak: Rapids karst towers (bottles), `pier`,
  `trestle`; Wake `seal`; Frostbite penguin, `liftcable`, the grip standing off the cable on steep spans; Cinder `pier`;
  Starfall crane, asteroids (80 faces); Dreadnought engine from behind, turret gunhouse; Deeps cliff houses dark from
  across the canyon (lighting), mast 0.18 m² fight; `x_pier` (Extras.js) still plain; never-placed prototype props
  (Frostbite mammoth, yeti, wyrm, peak; Cinder bridgehead, vertebra); lap-test script time on Rapids 0.76 → 1.13 ms.


### 2026-12-12 · 4at. Narrative placement, the lifter, the pier in three (12 December, seventh round)

- **THE LIFTER IN ITS CRADLE** (`rocket`, now in `src/world/Launcher.js`; the Earth rocket and gantry are in
  `attic/rocket-old.js`). An original design: a blade of a hull lofted through ovals (full tail, armoured collar at the
  waist, leaf prow that is broad from one side and an edge from the other), red and navy belts, rows of amber ports, a dark
  canopy, a conduit up her spine, keel fins and canards, the fleet's ring round her shoulder on four spokes; FOUR ENGINE
  PODS on swept pylons, each with intake, centre body, cooling vanes and bell, each over its own pit with a blast channel
  out through the wall of the deck; a CRADLE of three talons that grip the collar (pivot, cheeks, ram) and a horn taller
  than the ship carrying the crew bridge to the canopy, two hoses and the beacon, stopping short of the line she rises on;
  a round PAD in two steps with ring lamps, hold-down ring and claws, two propellant spheres piped to the horn, lamp posts,
  a stair with rails and a door. 15.8k triangles near, 5.3k far (the same builder: `farFrom`), three placed. Nothing in it
  is taken from any film or show.


### 2026-12-13 · 4be. Reviewing on the owner's GPU (13 December)

- HOW: open `https://claude.ai/artifact/QcjzPapU2pPAsYKfMA9B8P` in the built-in browser (he signed in there once), then
  in the page define `window.__sr = (msg, ms) => …` (posts `{ sr: 1, id, ...msg }` to the iframe and the frames inside
  it, resolves with the `{ sr: 2, id, out }` that comes back) and call e.g. `await __sr({ cmd: 'go', hash:
  'track=cinder&q=high&autostart=race&auto=1&nodr' })`, wait for `stat.ready`, `__sr({ cmd: 'at', s: 2056 })`, then a
  screenshot of the pane. The hash on the artifact's own URL is NOT passed into the frame, and the frame's own URL
  redirects back to the artifact page: messages are the only way in.


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

- `src/game/Remote.js` → `window.__review`: `up()`, `sheet([nine s], ''|'drone'|'high')`, `at(s)`, `drone(s)`, `cam({pos,look,fov})`,
  `state()` (async), `time(n)` (true ms a frame, frames run by hand), `find(prop, n)`, `props(list|null, ''|'motion'|'far', from,
  turn, lift)` (twelve props alone on a sheet in under a second; kit hazards and movers too, from their definitions), `run(on)`.
  `&pump=1` paces the page by timer (Chrome gives a driven tab 2-3 frames a second otherwise); the game RESTS between looks.

CHECKS ON THE PUBLISHED BUILD: `check quick` all clear on all eight; lap-test boost PASS on all eight, nothing thrown or leaked
(script ms a frame: deeps 0.72, rapids 0.63, solstice 0.29, frostbite 0.29, wake 0.28, cinder 0.28, starfall 0.23, dreadnought
0.23; the lap tests ran on the build before three last shader/sky edits: Clouds midnightsun, Game.js skyLock, roadSpill).
On his card, High, `up()` errs empty on all eight; frame by hand at the start line: solstice 4.7 ms, cinder 4.1, deeps 3.8,
rapids 3.1 (4.2 in the gorge), frostbite 2.8, wake 2.6, dreadnought 2.5 (165 Hz needs 6.06).


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

- CARS (render/CarModel.js): the boost flames were polygon cones: now a soft exhaust volume (as Plume.js), one draw a car,
  with open nozzles and recessed throats. Body, colours and cockpit untouched (the owner's call).


### 2026-12-13 · 4bh. ROUND 14 (13 December, evening): decals, fewer triangles, and what a frame really costs. Built on 4bg.

- DECALS (`s.decal(cell, w, h, x, y, z, { n, up, rot, rep, col, lift })`, `g.decal(…)` for light): one quad in the prop's own
  draw call, lit, with relief, cut-out, casting no shadow, kept in far versions, never fighting its face (pulled toward the eye
  in the shader). 29 cells drawn at load (render/DecalTex.js; names in world/Surface.js). THE GUIDE IS agents/DECALS-READY.md:
  read it before using one. What a decal cannot match: anything seen edge-on or against the sky, anything standing off its
  face, slats that lean (the catcher's louvres went flat), straps on a door from 12 m (vanished), a solar field's cells (went
  plain). tools/decal-audit.mjs ranks a circuit's props by triangles in plates / tiny parts / repeats (review/decal-<id>.txt).

- EACH COPY OF A PROP TAKES ITS FAR VERSION AT ITS OWN DISTANCE (Scatter: near list / far list inside a square; a square splits
  into two draws only while that saves ≥ 8000 triangles; `__squareLod = true` = the old rule). Light batches (fewer than 12
  copies) now have far versions too (kinds built / hut / mass / rock, never plants or animals): THEIR HAND-MADE `far:` BUILDERS
  HAD NEVER BEEN DRAWN BEFORE, and some are poor: carriers, haultruck, cablestation are `lod: false` until their far versions
  keep what they lose (deck rings, grille and load, lit front). A far version may have its own glow (`far: (s, g) => …`).

- THE CROWD BY SIZE ON THE SCREEN: over 20 px the full figure (as before), 20-8 px the plain shape, under 8 px a 35-triangle
  speck with the kind's colours and the arms thrown up; lists kept in slots and dealt on one shared 6 m step of the camera.
  Crowd triangles at a start line −49 to −59 %.

PER CIRCUIT (triangles a copy before → after; all judged on his card; "BETTER/EQUAL" is the helper's verdict):

- SOLSTICE: block 2408 → 1686 and towercap 1292 → 968 (windows, fans, louvres, helipad as decals: BETTER), house 418 → 338 + a
  far version (all 256 had been drawn whole), container, lamp (hidden caps only), skylantern + far, huts weatherboards, junk
  stern windows, carrier deck paint as faces. Rebuilt from the open list: flag, hot-air balloon, airship fins, monolith,
  hoverbuoy, pod bulbs (H12), Sky Ladder gantries and cleft walls, canyon land lit 150 m round the masts. The hoverstand's far
  version keeps its roof sun now (it lacked it in the published game too).

- DEEPS: windows of every cliff house, tower, hall and adobe as decals with frames (BETTER); stone courses as `ashlar`;
  shop fronts without the faces that look into the wall; bolts and wheel nuts as `stud`; shutters as `louvre`; far versions for
  vine, pennants, shade, pilaster, cornice. The deck over the Drop stands on raked piers from the shaft wall; cableway stations
  are lit houses with machinery; the grid's posts of fire and crystal are really placed now (a test had thrown all out).

MEASURED ON THE OWNER'S CARD, the final build against the published `1797184615-8b42` (High; the coordinator's own takes with
every other tab closed: after `up()` wait 7 s, `at(0)`, `time(120)` four times as the car drives on; ms a frame):
  Solstice 4.91 4.56 3.64 4.01 / 5.01 4.69 3.63 4.01 against 5.17 4.90 3.82 4.22 / 5.03 4.73 3.68 4.17 (about −3 %)
  Frostbite 3.18 2.93 3.33 3.43 against 3.07 2.92 3.36 3.76 (the first stretch +0.1, then equal or less)
  Deeps 4.49 3.90 3.59 3.42 against 4.41 3.80 3.56 3.47 (equal within the noise)
  The perf helper's table (start / heavy place): Cinder 3.99-4.21 vs 4.06-4.14 / 4.29 vs 4.66; Starfall 3.43 vs 3.54 / 3.92 vs
  4.04; Rapids 3.33-3.47 vs 3.25-3.43 / 4.85 vs 5.02-5.15; Wake 2.82 vs 2.80 / 3.67 vs 3.60; Dreadnought 2.55 vs 2.51 / 3.28 vs 3.38.
  Start-line triangles, published → final (single takes): Solstice 4.19 → 3.54 M, Deeps 4.09 → 3.72 M, Frostbite 2.26 → 1.82 M.
CHECKS ON THE PUBLISHED BUILD `1797199821-5379` (over `1797184615-8b42`; 3,307,306 bytes): cloud `check.mjs quick` all clear on 8
circuits; `lap-test.mjs <id> boost` PASS on all 8 (geometries, textures and heap level from start to end; Solstice now holds 815
geometries, the views); on his card `up()` errs empty on all 8 at High (the perf helper: also Medium and Low); seat sheets of
Deeps and of Solstice at noon looked at. NOT run on the final build: zfight / inside-out / fingerprint tools.
SO: this round made the game LIGHTER (15-20 % fewer triangles, which helps weaker cards) and NOT FASTER ON HIS (script-bound):
the next gain there is fewer DRAWS (about 1000 a frame on Solstice), not fewer triangles.

- CINDER: the firebird (fire as polygons: needs soft-volume fire), crater mist bank, cave-mouth mound, skull; chartree /
  fumarole / spire / boulder have no far version (about 1000 chartrees drawn near); cave contents may pop from the free camera.

- STARFALL: lattice barrier (which one the review meant was not found); parked ships have no far version.


### 2026-12-13 · 4bi. ROUND 15 (13 December, night): FEWER DRAWS, the rest of the far flicker, round 14's leftovers and a review of it. Built on 4bh.

WHAT A FRAME COSTS NOW. Draws a frame, round 14 → round 15 (the draws helper's count, High, noon; start line / heavy place):
Solstice 1071 → 834 / 1085 → 923; Frostbite 537 → ~463 / 849 → 735; Cinder 999 → 769 / 1064 → 836 (and Cinder's own pooling on
top); Starfall 677 → 512 / 741 → 568; Rapids 641 → 442 / 1118 → 829; Wake 600 → 486 / 857 → 706; Deeps 987 → 850 / 899 → 707;
Dreadnought 470 → 399 / 693 → 598. `up()` calls on the merged build: Solstice 874, Frostbite 423, Cinder 684, Starfall 482,
Rapids 429, Wake 478, Deeps 808, Dreadnought 347.
TIME on the owner's card, the coordinator's takes, every other tab closed (wait 7 s, `at(0)`, `time(120)` x4; published round 14 →
round 15): Solstice 5.26 4.90 3.83 4.24 → 4.28 4.10 3.71 3.75; Cinder 4.33 3.90 3.70 3.58 → 4.09 3.68 3.46 3.44; Deeps 4.67 4.20
4.10 3.90 → 4.32 4.21 4.10 3.91. RAPIDS' START LINE IS CARD-BOUND (`prof`: card 3.7 ms in both builds, wall 3.8-3.9 in both; script
3.3 → 2.5): no gain there; at Rapids' heavy place (s 1130) 5.3-5.6 → 4.0-4.3 ms (script 5.1 → 3.6, picture draws 830 → 600).
So: where a place is script-bound it is 5-25 % faster; where it is card-bound (Rapids' start, Frostbite's start) it is level.
HOW (the helper "draws"; all switchable: `#coarse=0`, `#merge=0`, `feature('landMerge' | 'moverInst' | 'shadowDepth')`;
`__review.drawsBy(n)` sorts a frame's draws by pass and kind; `__review.abFeature(s, name)` compares on/off pixel by pixel):
(1) thin prop squares doubled in size until they hold about 24k triangles (each copy keeps its own swap distance); (2) ONE BATCH A
PROP instead of one a district (`Scatter._mergeDistricts`); (3) land tiles of one material merged in 1300 m squares; (4) movers
drawn one instanced mesh a kind, written each frame (`_instanceMovers`); (5) the coarse shadow cascades draw only casters whose
shadow can reach their band. Also: a hand-made `far:` is drawn in light batches whatever the prop's kind; Remote `find`/`props`
read every copy. In the scenery files: Cinder pools chartree / fumarole / spire / boulder / geyser (their far versions had NEVER
been drawn: batches of ~80 a district); Starfall's hoops, haulers, astronauts, convoy, sats, dishes are instanced by kind with
per-copy culling; Deeps' nine gliders are one instanced `gliderset` (54 draws → 2); Solstice's boats, buoys, floating rocks,
junks, sea stacks, lamps in bigger squares; Frostbite's lamp masts in the start area's batches.

THE FAR FLICKER (helper "render"): a resolve for FAR pixels in PostFX (inside the motion-blur pass: no extra draw while racing;
+1 draw at the start line, slow, and always on Low): pixels beyond 150-300 m are blended 0.8 with the same point last frame,
rejected where depth or motion does not match, clamped to their neighbours. `__game.gfx.post.farAA = { on, w, k, d0, d1 }`.
Flicker in the 300 m-1 km band, off → on: Deeps street 0.889 → 0.473; Starfall 0.507 → 0.304 / 1.42 → 0.91 / 1.00 → 0.61;
Solstice nightfall 1.179 → 0.725; Rapids gorge 2.44 → 1.77. No ghost or trail seen from the seat or the game's chase view at
speed; far lights stay crisp. NOT seen: interceptors close, the serpent show.
NEW CELLS: `leafcard`, `lancet` + `lancetlit`, `batten`, `tuftgreen` + `tuftstraw`; `stencil1-4` redrawn (still an INVENTED
alphabet: the helper first drew real digits and capitals and was sent back; the figures on things already in the game are
different figures now).

- CINDER: THE FIREBIRD IS SOFT FIRE (props/firebird.js: a ray-marched volume, all ten one instanced draw: beating wings with
  primaries, a crested head, a streaming tail); ribs carry vertebrae; skull with real sockets, sutures and seated teeth (still
  stylised); cave shell cragged and warmer; cave contents also drawn in a cone before each mouth.

- SOLSTICE: trees and cypresses carry cut-out leaf cards on the crown's edge (`leafCards()`; hard to see from the seat); the
  carriers' far versions back (deck paint kept); the plateau's south end skinned.

- ROAD: rail inner faces panelled in the shader (cap, kick strip, joints, posts; no draws): Rapids' Skyfall rails, and better
  on Solstice and Frostbite; rail faces dull painted steel (Starfall's white slab at s 4740-5040); piers under landings (Wake
  x4, Frostbite's Crevasse); `stud` / `lamp` on gantry feet and boards.

- The draws helper: far shadows 300-1100 m not inspected; which copies are thinned on Medium / Low can differ (per square).

- SHARED: the pale first frame after a camera jump; `csm.setupMaterial` overwrites a material's own onBeforeCompile; the ice
  material has no decal support; fighting hairline faces on gantry foot / pier head.


### 2026-12-13 · AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)

- PLASMA (world/props/plasma.js, new): the owner, of the engines' soft exhaust: "need more solid energy .. sorta plasma ..
  they look too much like exhaust". Each engine well now throws a beam: a flat-topped near-white core narrowing to a quarter,
  a thin blue sheath, knots running down it, two winding filaments, a clean end. A volume in a box, one draw a ship. (Its
  first version gave pow() a negative base and drew a BLACK SQUARE at each well on the owner's card: never pow(x, 2.0) on a
  value that can be negative; the shader now also refuses to write a number that is not one.) Plume.js still draws the flat
  ribbon from the transom's slot, and everything else in the game.


### 2026-12-14 · 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

**Review cures (all from `issues/r16-review.md`).** Far versions that keep what holds them: Solstice crane and
balloonbunch; Cinder crane ropes, geode; Deeps balcony rail, shade ropes, pipevalve lamp bracket; Starfall astronaut and
spacer (neck ring, hands, cutter, locator whip); Rapids fishnet (a coarse net) and weirstake (cord, cage ribs: the near
ribs also reach the foot now); Dreadnought surveymast guys; Frostbite trestlehead (every other stiffener), Wake ribarch /
campgate hangers (the bar is 0.007 wide, it was under a pixel at 350 m), floestand lamp posts. Frostbite's lantern strings:
a 12 cm dark rope with a pennant between each two lanterns (the cord vanished beyond 40 m). Deeps monolith: the shards that
stuck flat out of the cracks are gone, a dark seam with a lit crystal vein in it instead, shards only in the three bowls.

**Models.** Solstice: a 110 m pier under the landing at s 3538 (`_landingPiers`), the plateau's south-end bowl skinned,
tree crowns as seven open clusters with crossed leaf cards (tree ~534 → 754 triangles, cypress 364 → 428), start line
892 → 830 calls. Frostbite: the mammoth's skirt is the hide's own hem running on in hanks with thickness (one coat, not a
cape over a skirt); the road's own ice arch at scale 4.4 over BOTH roads 370 m past the Slot's jump (`_greatArch`, the same
instanced draw); bonepile with a real vertebra (`heapVert`) and tapering ribs (2,566 → 2,174). Wake: bergslab is a SAWN
berg (terraces on the road face only, broken cliff elsewhere, sawn blocks, a sledge). Cinder: crater mist bank, relief on
the cave's inner walls, vertebrae, the skull's back and underside.

**Soft fire everywhere (props/softflame.js).** Every flame that was `flameGeo` polygons is the soft fire of round 15's
firebird: `flameSpots('prop', [{p, h, r, kind, lean, dir, bright}])` beside the prop's builder, `this._fires =
softFlames(this)` in the scenery: ONE instanced draw a circuit. `__softFlames = false` before loading = the old way. Used on
Cinder, Solstice (sky lanterns), Starfall, Wake (whalers), Frostbite.

**Fewer draws (render/TrackMesh.js, world/Scatter.js, SceneryBase.js).** Switches in `__review.feature(name, on)`:

- `crowdBatch`: each crowd shape is ONE BatchedMesh for all nine kinds (27 → 3 draws).

- `glowBake`: glows that always draw every copy are baked per 1 km square; a window's pattern comes from a per-vertex seed
  `aWxz`. THE BAKE PATCHES THE WINDOW SHADER'S TEXT: it looks for `float wp = 0.0;` in SurfaceTex `applyWindows`; change
  that line and it warns and the windows lose their seed. `#glowbake=0` = off.

- Frame time on his card, High, tab alone, median of five `prof(60)`, start / a heavy place, round 16 against round 15
  (ms): Solstice 3.96 / 3.60 against 4.39 / 3.70; Frostbite 3.90 / 4.40 against 3.91 / 4.35; Cinder 4.09 / 3.11 against
  3.97 / 3.09; Starfall 3.44 / 2.72 against 3.51 / 2.72; Rapids 3.77 / 4.10 against 3.76 / 4.08; Wake 3.06 / 3.26 against
  3.16 / 3.25; Deeps 4.13 / 4.42 against 4.29 / 4.54; Dreadnought 2.90 / 2.55 against 2.95 / 2.56. SO: level, a little
  better on Solstice and Deeps. Draws in the picture and shadow passes are 10-30 % down and script 0-0.7 ms down, but his
  card's frame at these places is bound by the card, so the frame barely moves; a slower processor would gain more. Loads
  differ by ±0.1 ms.


### 2026-12-14 · 4bk. ROUND 17 (13 December, late; 14 December UTC): what a "card-bound" frame really is, fewer draws and state changes, fire that obeys depth, a review of round 16 and each circuit's weakest things. Built on 4bj. Published `1797222637-7b95` (over `1797215209-03a4`).

**Draws (render/CarModel.js, TrackMesh.js, src/Game.js, game/Remote.js, Prof.js).**

- WHY ROUND 16'S CAR BATCHES COST: a three r170 bug (WebGLRenderer reads `object.colorTexture`, a BatchedMesh has
  `_colorsTexture`: batches without colours re-sent every uniform each draw); BatchedMesh uploads its draw list in every
  pass; shared materials switching twice; and ANGLE on Direct3D 11 has no multi-draw, so a multi-draw is issued a car at a
  time anyway. NOW the seven rivals are SIX InstancedMeshes, one a material; each holds all four designs and the vertex
  shader drops the other designs' triangles whole. `feature('fleet')`, ON. Car draws 84-94 → 28 a frame. `tris` reads 5-17 %
  high (the dropped designs are counted, never rasterised). The crowd's BatchedMeshes were measured better on and stay.

- Three near road chunks merged while all three are near (`roadNear`; ~16 MB more memory a circuit); static gates, frames,
  noses and their lights merged per material per 4 km square (`roadFix`).

- Each pixel of soft fire takes the depth of the fire it shows, not its box's: a lip, a log, a post in front hides it
  (the review's worst finding: fire drawn through a brazier's lip and a bonfire's logs). The flame fades in from its root;
  the tips' noise is fixed per pixel. The flame draw can no longer be rejected early by the depth test; its cost was not
  separated on a quiet card.

**CHECKS RUN on the merged build.** Cloud: `check quick` all clear x8 (before and after the paint change), `lap-test boost`
PASS x8, geometries / textures / heap level. His card: `up()` errs empty x8 at High and Medium, and at Low on Rapids,
Frostbite, Cinder; one seat and one drone sheet a circuit; the brazier's lip and the bonfire's logs hiding the fire; the
road without dashes on Deeps. Frame time, High, median of five `prof(60)`, start / heavy place, round 17 against round 16
(HIS PC WAS BUSY WITH SOMETHING ELSE through most of this: the same build read 4.6 to 7.3 ms on Deeps within ten minutes;
pairs taken back to back): Solstice 4.86 / 4.01 against 5.03 / 4.39; Frostbite 3.91 / 4.48 against 4.53 / 5.08 (and 3.60
against 4.32 at the arch); Deeps 5.70 / 5.74 then 4.65 / 4.71 against 7.33 / 6.48 then 5.34 / 5.56; Starfall 3.35 / 2.62
against 3.54 / 2.93; Wake 3.15 / 3.30 against 3.44 / 3.47; Cinder 4.86 / 3.34 against 4.74 / 3.77; Rapids and Dreadnought
level within the noise. Script time lower on every circuit (Solstice 2.92 against 3.27 ms, Wake 1.96 / 2.41, Starfall
1.93 / 2.25). A QUIET RE-MEASURE IS OWED.


### 2026-12-14 · 4bl. AFTER ROUND 17 (14 December): the owner's answers, smooth hills, Deeps' piers, the dash. Published `1797225451-4646` (over `1797222637-7b95`).

- The dash drawn in main memory: "the cockpit is mine what does that even mean, you made this entire game.. just make a
  decision here". DECIDED: on (`dashSoft` on unless `feature('dashSoft', false)`). LESSON: do not bring him technical
  trade-offs he cannot see; decide them.

- The land's flat facets: "Every circuit"; and, typed by itself: "I see on some maps hills and area read as weirdly
  geometric with very visible triangles either from how we modeled the ground or how we are handling our shading, or other
  factors.. it could be ok if we were intentionally trying to make a sharp rock face but it is weird when it is a rolling
  hill, how can we improve that? this needs thought behind changes and intentionally upgrades". FIRST STEP DONE, below.

**SMOOTH HILLS (world/SceneryBase.js `landShade`).** The cause of the "very visible triangles": the shared land material
was `flatShading: true`, so every 11-13 m triangle of the land grid was one flat tone, on a rolling hill as on a cliff. The
land has had normals at every corner all along (Terrain.js `normalsSteps`). Now a face is lit from those where it is gentle
(under about 31 degrees: no triangle shows), keeps its own flat normal where it is steep (over about 45 degrees: a cliff, a
crag, a canyon wall stay faceted, on purpose), and blends between. No triangle added or moved, no draw added. Far ranges
(`_rangeMat`) the same. Dreadnought and Wake had each made their land smooth their own way in earlier rounds and keep
theirs (they delete the define `LAND_FACET_MIX`). `#landfacets=1` in the address = the old way.
SEEN: Rapids from the drone at s 1130 with and without (`stills/Rapids land - before / after`): the hill by the bend loses
its triangles; Deeps' canyon walls keep their facets (one drone sheet). `up()` errs empty on Rapids, Wake, Deeps, Frostbite,
Cinder at High and Solstice at Medium; cloud `check quick` all clear x8. NOT SEEN on Solstice, Frostbite, Cinder, Starfall
from the seat; no timing taken; no lap test.
WHAT IS LEFT OF "GEOMETRIC" LAND, in the order to take it (the owner wants this done with thought, a step at a time):
(1) OUTLINES: a hill's edge against the sky is still straight 11-13 m segments: a finer grid where a ridge is seen from the
road (triangles cost little on his card; no draws); (2) COLOUR: the land's colour is one value a corner, so bands of height
and slope still follow the grid: take it per pixel from height and slope in the shader; (3) SURFACE: one flat green on
Rapids, one white on Frostbite: a grass / soil / snow grain by texture near the road (`_landGrain` exists); (4) the
thresholds (31 / 45 degrees) are one guess for every circuit: a circuit may want its own.


### 2026-12-14 · 4bn. 14 December, later still: the sound burst, the two-step load, names only, the menu's world, spikes off the road. Published `1797229929-cac5` (the last of seven small publishes over `1797227815-63a4`). (Lean: the coordinator alone, few tests.)

- **THE SOUND BURST AT "PRESS ANY KEY"** (audio/Audio.js `fadeIn`, game/Loading.js). The owner: "like 40% times I get a sound
  burst when I click 'press any key' and it hurts my ears … why is sound not starting muted and coming in soft … I did
  complain about this days ago". Cause as read from the code (NOT reproduced: there is no sound in the tools): the world is
  already running behind the title when the first key unlocks the sound, and the master volume was set to the saved level
  in one step, so whatever the world was doing at that instant (a boost, a crash, full-speed wind, a show) came on at full
  level. Now the master is held at nothing for 0.2 s and rises to the set volume over 2 s: at the first unlock, when a
  suspended context wakes, and when the title is dismissed; volume changes asked for meanwhile take hold after the rise.
  IF HE STILL HEARS A BURST: it is something louder than the master can hide after two seconds: look at what plays then.
  HE DID ("the sound burst is happening still it is just quieter and I hear it during the fade in, fix the … issue causing
  the burst"; "you do not come back to me with I don;t know, you trace that code through"). THE REAL CAUSE, FOUND BY TRACING
  EVERY CALL INTO THE SOUND ENGINE: `Game._tick` runs behind the title and the menu too (`simulating` is true in 'ready' and
  'menu': the attract race), with the player's car hidden but simulated, and its vehicle-event sounds (`audio.land`,
  `wall`, `pad`, `turbo`, `cannon`, `boostStart`) were NOT gated to a race. Dismissing the title calls `enterMenu` →
  `race.startAttract()` → `reset`, which drops the hidden car onto the grid: its landing, a pad under it, a launcher or a
  wall were PLAYED, on the circuits whose start does one of those (the menu's circuit is random: hence "40 % of the time").
  FIX: in `_tick`, `audio` is the engine only when `state === 'race'`; otherwise `QUIET`, a do-nothing stand-in. In a race
  nothing changed (lap-test: 14 sounds fired, as before). The fade-in stays as well. NOT heard by the coordinator.
  THEN, AT HIS WORD ("so fix it? stop being like I saw my code was shit but I thought hey this is fun lets keep it"): the
  whole family is gated: outside a race NONE of the car's events does anything in `_tick` (sound, gamepad rumble, camera
  jolt and shake, flash, sparks: `racing && …`), and race events (`_onEvent`: countdown beeps, stunt and lap sounds, the
  fanfare, announcements) are not dispatched. LESSON: a fault of the same family found while fixing one is FIXED THEN, not noted.
  LESSON: when he reports a fault, TRACE IT TO ITS CAUSE before shipping anything; a cover (the fade) is not a fix.
  THE BURST WAS STILL THERE, IN FIREFOX (the owner sent a recording; "I could not recreate it occuring in chrome, but it
  happens in firefox often"; "you should ALWAYS refer to firefox behavior when debugging, I am testing primairly on
  firefox"). RULE: HE TESTS IN FIREFOX. Reason about Firefox first; the cloud has no Firefox (its download hosts are not
  allowed) and nothing here can drive the one on his PC, so a Firefox-only fault is confirmed by him, and said so.
  What the recording was (measured): the CAR'S LOOPS at full volume for 0.4 s: the rival engine at exactly its built
  110 Hz, the boost whine gliding to 1100, the boost noise, the engine. They were made and started with the sound engine
  at the title, volumes assigned 0 and held at 0 by `setTargetAtTime` each frame; in Firefox they opened at the node's
  built-in 1 and died away at each one's rate (why Firefox does that with an assigned 0 is NOT proven; Chrome never did
  it in three runs here). The owner: "why are they set as 'playing' but volume 0 ... why not just.. not play them, have
  them entirely off, not just muted.. not mounted", and "it should be hard impossible for other sounds to occur by
  design in the code at that stage". NOW, BY CONSTRUCTION (audio/Audio.js `world(on)`, called every frame by Game.js
  with state === 'race'): the car's loops EXIST ONLY DURING A RACE (made at its start, stopped and taken apart at its
  end: `_buildLoops`, `_dropLoops`); everything of the race leaves through `raceBus`/`raceVerb`, which are joined to
  nothing outside a race and joined half a second after the loops are made; a race sound asked for outside a race is
  refused before a node exists (`_worldOn`); only `ui()` clicks and the music can sound in the menu. Volumes that start
  at nothing are made by `quiet()` (0 by construction, first event 0), never made at 1 and assigned.
  Checked in Chrome only: menu loops none / race loops exist, race bus 0.145 / back in menu none; check quick clear;
  lap-test PASS 14 sounds. Published `1797231979-0986`. NOT YET CONFIRMED BY HIM IN FIREFOX.
  CHECKPOINT `1797233310-c4b4` (14 Dec, the owner at 10% of his tokens: "just focus on priority things, and save checkpoints
  before working more"). The owner walked Obsidian Deeps' market with the free camera, IN FIREFOX. DONE in this build:
  - the roof road's beam over the street (~6700 m): its two haunches came down into the road as lone fins ("invisible
    arches ... in the way of driving"); a plain girder now. Stills from both sides.
  - the straight terrace's bare wall (~6890 m): it has fronts wherever no building stands against it (`against`). Still.
  - the organisers' beams: not-a-number in the shaft shader at the beam's far end (k a hair over 1, pow of a negative): a
    slab of black dots with a halo in the road at Kiln Rollers 7968 m. k clamped; the same pow(1 - x) guarded in seven
    other shaders. NOT SEEN FIXED: the cloud's software renderer never showed it; his card does.
  - GLOW'S POLYGON OFFSET HAS NO SLOPE FACTOR NOW (SceneryBase `glowMat`, was -1): tube rims bled through the market
    sign's board from behind at distance, shop letters came and went through what stands in front as the view turned.
    RISK: a lit pane lying in a wall's face may fight it at a grazing view; if seen, give the constant part more.
  - the market sign's back is the whole front, turned about. The haulers' cab glass lies in the raked face (it stood off
    it at twice the lean: "winshields flicker").
  NOT DONE, his notes from the same walk, in his order of saying:
  - CLIFF HOUSES: awnings "placed like shit, clipped into columns here and curtains here" (the awning through the pier; the
    awning through the hung cloth). Narrows.js `cliffhouse`.
  - A FULL BROWSER CRASH (Firefox closed) in the free camera in the market "looking at some pipes along the wall". Not looked into.
  - THE CANYON'S PIPES (`wallpipe`, `pipeclamp`, `pipevalve`): "much too small, this is a big tall canyon and I am driving
    fast, they could be way larger and more important looking, given real space .. also they are clipping into the rock
    and poorly placed" (his still: a thin pair running down the wall at 7168 m, broken where the rock swallows it).
  - THE MARKET'S FLOOR looks stretched: it IS (TrackMesh.js road uv, `w > 24`: the whole width is squeezed into 3.1 m of
    the road texture, so its grain and tyre lines are ten times too wide). Lay it at true scale.
  - THE RUGS: "weirdly neon and untextured next to the builds". They are an unlit MeshBasicMaterial (Deeps.js `_rugs`,
    'rugs and tile laid in the streets'): make them lit cloth (propMat clone + `_grain`, aSurf 7, normals up), toned down.
  - THE BOOST PADS ON THE MARKET'S ROOFS (6588 m) "don't look like boost pads ... we went over this when reviewing a space
    map, boost pads are a gamy thing and should be neon holograms not mechanical or inconsistent": on the roof road they
    draw as dark grilles. RULE: every boost pad on every circuit is the same bright neon hologram; find what makes the
    roof's different (the roof is "a colour by name: not a painted road", TrackMesh.js ~707) and make it the same.
  - THE FIREFALL'S LIP (5968 m, his still): "anything we can do to not have this visible seam where the lava transitions
    into the waterfall? .. like somehow align the textures better". The flow on top draws its cells in world x,z; the fall
    (`_fallMat`, `lip: 8`) draws its own streaks in its own coordinates, so the two patterns stop and start at the edge.
    Way: over the first metres below the lip, draw the fall with the TOP's pattern carried over the edge (the same world
    x,z cells, stretched down the drop) and blend into the streaks; match brightness and colour at the lip exactly.
  SECOND CHECKPOINT `1797234066-fd84`:
  - ROOF BOOST PADS: DONE. They were never different pads: a row of `roofgrille` props was laid over every strip on the
    roof road, hiding its light. The row is gone (Deeps.js, "NO GRILLES ON THE ROOF'S BOOST PADS"). Not looked at since.
  - THE CRASHES (a second one: "crashed again same map, while free roaming camera.. dif spot, we will need to try to
    understand what could cause firefox to crash ... and if it can be logged somehow"). Measured in Chrome: flying the free
    camera over the whole of Deeps uploads every geometry (504 -> 2177 of them) but they are 114 MB in all and the count
    levels off, the heap is level, nodes level: NOT a leak that shows here. Cause NOT KNOWN. NOT NEW, and not the audio
    rewiring (I had guessed that; the owner: "no I had the game crash in the past infrequently it is not new").
    THE BLACK BOX (Game.js `_blackBox`): every 2 s a line goes to localStorage 'rush.box' (circuit, state, free camera,
    position, seconds in, geometries, textures, programs, draws, triangles, WebGL contexts lost, faults); 'pagehide'
    marks a clean exit; a start after an unclean one shows "Last session was cut off: ..." on the menu for 45 s and keeps
    it in 'rush.crash'. Tested: cut-off shows it, clean exit does not. ASKED OF HIM: a screenshot of that line after the
    next crash, and the top entry of Firefox's about:crashes.
  - THE VOLCANO AT THE TRIDENT (4432 m): "I have xray vision up through it": from below the cone's near wall is not drawn
    and the crater's lava is seen through it. NOT DONE.
  - LAUNCH RUNWAYS HAVE NO BUILT PARTS EITHER (third checkpoint): shown the steel tread plates down a runway's sides, the
    owner: "the asthetic of those launch ramps are terrible now too, same problem". TrackMesh.js: `fixture` is no longer
    called; a runway is drawn with the pad's own light (whole chevron bands, edge lines) at 0.8, in its own colour.
    Still of Solstice's: pink bands, no plates. RULE: NOTHING IS BUILT ON ANY STRIP THAT SHOVES A CAR, pad or runway.
  - THE LAUNCH RINGS AND RAMP AT THE OLD GAME'S BRIGHTNESS (the owner, an old still beside the new: "they both feel brighter
    then current game really .. like we lost a lot of the lighting"). TrackMesh.js `arch(..., bright)`: over a launch
    runway the arch's inner chord is lit on its two faces and its whole inner face, at the launch colour's full strength
    (it was one 14 cm line at 0.42); the runway's light is at full (was 0.5, then 0.8). Still of Solstice's.
    STILL OPEN, his wider point: the game as a whole has lost light against the old one (bloom, glow strengths cut over
    many review rounds). Not looked at; compare old and new stills circuit by circuit before changing anything.
  - THE HOLOGRAMS MAY BE IMPROVED (pads and launch runways; light only, never geometry). The owner: "feel free to improve
    these holograms ... maybe those arrows could be crisper or look better somehow, I have no idea .. I am open to
    ideas". Offered, none built: crisp-edged chevrons with a bright rim and a dim fill; a fine scanline/grid inside the
    fill so it reads as projected; a soft glow lifted a few cm over the road (a second faint layer) for depth; the
    chevrons speeding up as the car does. Show him stills of each before keeping any. PAD_FRAG, TrackMesh.js.
  - `rush-old.html` (on his Desktop): a much older build he keeps. A VISUAL REFERENCE ONLY, through his screenshots. DO NOT
    ASK FOR ITS CODE: "I did not give you the code cause I was afraid you may get confused what is current code vs old";
    "we maybe did asthetic changes for a reason, still it can be a good reference sometimes".
  FOURTH CHECKPOINT `1797235617-da63`:
  - EVERY ARCH AND PIPE HOOP IS AT ITS COLOUR'S FULL STRENGTH, and every arch is lit on the faces the driver sees
    (`arch(..., bright = !isHoop)`). The owner, of the gates at Lantern Bay beside the old game's: "I suspect these rings
    are much dimmer then they used to be ..we need to check for other rings and spots we likely dimmed too much", "yup
    used to be much more contrast". NO STILL TAKEN of a gate or a hoop since; only the launch rings were looked at.
  - STILL TO DO ON "WE LOST A LOT OF THE LIGHTING": other glows cut in review rounds (kerb lines, lamps, signs), bloom,
    and CONTRAST as a whole (the old game: black sky, hard bright lines). Work from his old/new still pairs.
  - THE CROWD IN SOLSTICE'S START STANDS cannot be seen ("I cannot even see the crowd in the stands .. even though there
    is lights in the ceilings above them"): the ceiling lamps light nothing under them. NOT DONE.
  - THE VOLCANO: TWO TRIES, NEITHER CURED IT, BOTH TAKEN OUT (a skirt ring under the crater's edge; the outer wall's heat
    at the notches). A still from his camera (1909,112,-3112 looking at 2030,170,-3060) shows a patch of the pool's cells
    just under the near rim. Known: the crater's faces are wound facing DOWN (idx A, A+NA, B) and it is still seen from
    above, so the rock is drawn two-sided and this is not culling. NEXT: cast a ray from that camera through the patch
    and name the mesh it hits first; do not guess again.
  - RUGS: a start was read, nothing changed. The lamp-lit material (`this.sc.mats.lamplit`, Deeps.js ~5828) is what the
    house fronts use; the rugs need normals (up) and aSurf 7 to use it, and their layers (1.1 cm apart) then have no
    polygon offset: watch for flicker far off.
  - LANTERN BAY'S WATER (Solstice, the plunge): "the old build has lots of little lights in the water you could see on the
    way down making it look very interesting .. the current build it feels less lit in comparison.. more empty". His old
    still: lamps on posts along every pier, lit windows on the stilt houses, lanterns on the boats, dozens of warm points
    over dark water. Find what became of them (cut for draws? dimmed? culled by reach?) and bring the points back. NOT DONE.
  FIFTH CHECKPOINT `1797235911-b034`:
  - BLACK SHARDS WITH HALOES ON SOLSTICE'S CLIFFS (his still at Lantern Bay, -7,183,-617: "this rock has shader glitches or
    something"): MY OWN `landShade` of 4bl. Not-a-number where the land's smoothed normal is nothing or a face has no
    screen slope; mix() carries it at weight 0. Guarded (SceneryBase.js). NOT SEEN FIXED: the cloud's software renderer
    never showed the shards; the land still draws right there. If they remain on his card, `#landfacets=1` is the old way.
    LESSON, THE SECOND TIME TODAY (the beam was the first): black pixels with a glow halo = not-a-number in a shader.
    Every normalize(), pow(), sqrt() and division written from now on is guarded where its input can be 0 or negative.
  - His old still of Fort Halberd (lanterns over the road, dozens, bright against a dark road and sky) goes with the
    contrast note above: reference for how lit the game was.
  - SQUIGGLES ON SOLSTICE'S LANTERN PARADE ROAD (7392 m, his still from above, an arrow at a dark wavy line: "why does the
    road here have squiggles?"): THE SAME FAULT AS THE MARKET'S STRETCHED FLOOR. TrackMesh.js road uv, `w > 24`: the whole
    width of a very wide road is squeezed into 3.1 m of the road texture, so its faint tyre lines, which wander a few cm,
    are drawn ten to twenty times too wide: metres of wander. FIX (not done; it cannot be done in the uv alone, the road
    has too few columns across to carry a fold): in the road's fragment shader, on wide stretches, fold the across
    coordinate every 3.1 m measured in from the edge line (mirror, so it joins the kerb band and itself), so the surface
    is at true scale everywhere. One fix for both places, and for any other road over 48 m wide.
  - SOLSTICE, SERPENT RUN 9299 m (camera -782,102,-1228): "audience stands view blocked by mushroom". A giant mushroom
    stands between a hover stand (`_hover`, Solstice.js ~2091) and the road it watches. RULE to build: nothing tall may
    stand in a stand's sight of the road (clear a wedge from each stand to the road when the mushrooms are placed). NOT DONE.
  - SOLSTICE, TRINITY III 8940 m: "what even is this thjing in the center": a `monolith` (Solstice.js 2086: six, random
    place, height 60..150, random tilt) that landed low beside the road and reads as a leaning tower stuck in the island.
    ANSWERED: "the 'monolith' looks poorly designed, and the weird circles under it look bad". REMOVED, all six (Solstice.js,
    "NO MONOLITHS"); published `1797236359-b8a5`. If rings still hang where one was, they are placed apart: find and remove.
  SIXTH CHECKPOINT `1797236712-4be3`:
  - PIPE HOOPS ARE RINGS OF LIGHT (The Barrel, Solstice; every glass pipe): whole inner face and both seen faces lit. Still
    taken: thick pink and cyan rings. PADS ON A PIPE'S GLASS are drawn as road pads are (bright), not lamps and an outline.
  - NOT DONE, his words on The Barrel, old still beside new: "the road is much lighter oddly ... and the walls don't even
    feel safe to drive up .. the current version feels like a real downgrade like the lighting got worse why is it so
    bright, but also so .. unlite". THE OLD GAME: road near black, lit only by the headlamps and by what glows; glows
    thick and saturated. THE NEW: road and pipe wall a flat mid grey from ambient/sky light, glows thin. The job is the
    night's AMBIENT LEVEL and the road's albedo as much as the glows: bring the unlit level down so what is lit reads.
    Start with Solstice at night, old/new pairs, one number at a time.
  - THE HIGH PLANES WITH VAPOUR TRAILS (Solstice sky, his still from 1322 m up at Carnival Point): "the planes in the sky
    look awful and seem to haver a front cone just floating fully disconnected, for your notes". Seen close it is a flat
    grey cross (a bar for wings, a bar for the body) and a nose cone hanging in the air ahead of it, joined to nothing.
    It is only ever meant to be seen as a speck at the head of its trails, but the free camera reaches it. Rebuild as one
    joined aircraft (nose on the body, swept wings, tail), or draw nothing but a point of light past a distance. NOT DONE.
  - RULE, HIS WORDS, FOR EVERY NIGHT CIRCUIT: "the fun of a night map is it being kind dark but there being lights in the
    level design making it bright in areas, a general ambient brightness is lazy and terrible game design". A night is
    DARK where nothing lights it; what is seen is seen because a lamp, a sign, a ring, a window, the car's headlamps or
    fire lights it. NEVER raise ambient, sky fill or exposure to make a night scene readable: put a light there. This is
    the first job of the next session (see the Barrel and Fort Halberd old/new pairs): find every place the night's
    ambient or fill was raised in review rounds, bring it down, then light what goes black with real lights.
    BUT NOT BACK TO THE OLD GAME OUTRIGHT: "maybe there is am middle ground it it was too dark but we went too far, this
    whole map will need a rereview for this problem". SOLSTICE, THE WHOLE CIRCUIT, district by district: for each, an
    old still and a new one from the same place, then the level between them that he picks. Show him pairs; do not
    choose the level for him.
  SEVENTH CHECKPOINT `1797237530-c79b`:
  - PIPE WALLS ARE A TINTED, MOVING FORCEFIELD (`glassLook`, TrackMesh.js; time in `GLASS_T`). History, his words: "could
    the walls be made to feel a bit more glass or forcfield instead of full transparent"; a staggered lattice: "oh god
    that wall texture is bad", "you made it feel liek brickwork with the grid"; plain glass with more body: "I said
    forcefield or glass, just try harder", "it should be tinted at the very least or you are not trying". NOW: a sheet of
    blue-green a fifth solid, soft energy drifting up it (smooth noise, NO CELLS, GRID, BRICK, HEX OR TILE, EVER), a band
    of light climbing the wall every 4.5 s, a rim at a glance. Still of The Barrel taken (frozen: the motion is unseen).
  - "could that tunnel just feel darker": NOT DONE. The tunnel's road and wall are bright from the night's general fill;
    it comes down with the Solstice night re-review above, not by a local trick.
  EIGHTH CHECKPOINT `1797238443-c3af` (the options screen, his layout, his words):
  - "dynamic resolution on/off; super sampling on/off <-- (when dynamic is on); and when off.. offer options to chose your
    own scale". Settings 'dynamicRes', 'superSample' (off by default), 'renderScale' (1). Rows carry `when:` and are hidden
    when they do not apply (UI.js `item.refresh`; `_setFocus` steps over a hidden row). Graphics.js `_topScale`: dynamic
    on = 1, or 2 with super sampling; off = the chosen scale, 50..200%. THE QUALITY LEVELS NO LONGER FORCE A SIZE (Low
    was 0.75, Medium 0.9). Above the screen's own size dynamic resolution only climbs while frames are under 6.5 ms and
    comes back at 8.5: super sampling is never bought with frame rate. Tested: 0.5, 2, 1 take on Medium; rows shown right.
  - "Auto-lower if struggling" is "Lower quality to maintain performance".
  - "motion blur should be on/off not a slider.. bloom, shake.. just on/off, we keep our current presets as just the on
    value": three On/Off rows (`ONOFF`: on = 1, the game's own strength). "speed units no one cares": the row is removed
    (the setting stays as saved, km/h by default).
  - SLIDERS ARE DRAGGED ("these sliders suck on pc, I can't just click and drag ... was trying to lower effects volume and I
    just can't"): a click only stepped one notch. Press on the bar sets it there and it follows the pointer. Tested with a
    real mouse drag in Chrome on Effects: 0.9 -> 0.2. Field of view and the three volumes are the sliders left.
  - "anything below high is a blurry mess": the forced upscaling was PART of it and is gone. WHAT ELSE Medium and Low turn
    off that softens the picture (anti-aliasing kind, texture filtering, relief, post steps) is NOT LOOKED AT: compare
    High and Medium stills at 100% next.
  NINTH CHECKPOINT `1797238693-3b7e`:
  - QUALITY INFO BOX on the options screen, to the right of the rows ("list on the options screen what low, medium, and high
    are doing ... like a info box on the right side"): UI.js `_qualityInfo`, read from the level's own numbers. Screenshot
    taken once (it sat at the top; moved level with the rows, measured, not looked at again).
  - THE PER-LEVEL PIXEL CAP IS GONE (Graphics.js `resize`): Low was held to 1280x720 and Medium to 1920x1080 on any screen
    and stretched. THIS, more than the scale, was "anything below high is a blurry mess" on his 1440p screen. One ceiling
    for every level now, 4K.
  - POLES IN THE ROAD, Deeps bazaar 6728 m (his still from 3394,29,-2082: "just random poles in the middle of the road here
    wtf"): two black posts on round feet standing in the open street by the round house, near where the roof beam's
    haunches were. NOT TRACED: find which prop (lampmast / mast / lampstick / a string's post) and why it is on the
    road (the pavement's edge line crossing a junction?), remove those, and make the rule: no prop on any drivable street.
  TENTH CHECKPOINT `1797239046-ac8e`:
  - THE RACE SCREEN HAS LESS ON IT (his still with crosses through it; UI.js `_buildHud`, one style rule): hidden for good
    are the stunt/trick feed in the middle (#feed), the score and combo (top right), the standings list (bottom left),
    the "BOOST - SHIFT" reminder. The boost meter carries the word BOOST. "this ain't a trick game", "who cares about
    scores it is about placement", "people know thier controls". They are HIDDEN, not removed: the code that fills them
    still runs, AND IT STAYS: "the code can stay at this time". ALSO HIDDEN: the line under a place's name when it is
    announced ("HAIRPIN", "LAUNCHER": `#announce .s`): "the description in the location popups can go, the name is plenty". NOT LOOKED AT in a race: check the word sits in the meter and nothing
    else used #feed for something he needs (wrong way, final lap have their own elements).
  ELEVENTH CHECKPOINT `1797239425-845d`:
  - WHY THE BARREL'S ROAD WAS BRIGHT, FOUND IN THE CODE (he pressed: "so you have no explaination why that 1 road got crazy
    bright"): TrackMesh.js `PIPE`, a top-up of light on the road inside ANY closed pipe, in the glass's blue (level 0.09),
    put in for Wake's Blue Room (the road there was "a black strip in a bright tube") and applied to every pipe on every
    circuit. With it, `SPILL` ([0.06 at the kerbs, 0.028 across]): the rail lines' light thrown on any dark road (DRE-G1,
    r13). THESE TWO ARE THE GENERAL FILL ON ROADS that the night rule forbids; start the night re-review with them.
    DONE: PIPE level 0.09 -> 0.03. Still of The Barrel: the road is darker, not yet night-dark. SPILL not touched.
    Wake's Blue Room and Dreadnought's Borehole will be darker too: look at both.
  - RESULTS SCREENS: the rows of a single race and of a cup round are one piece of code (still pictures, `_carImg`). The
    turning car is the cup's PODIUM screen only (the garage's turntable). Offered: the turning car on a single race's
    result too. Not answered.
  TWELFTH CHECKPOINT `1797239827-2e82`:
  - WAKE'S BLUE ROOM ("the wake tunnel makes no sense ... weirdly super bright, from the outside it is translucent and I can
    see in, but from the inside it is solid opaque, why? this brightness decision was clearly poorly thought out").
    TWO CAUSES. (1) MINE, THE SAME DAY: the forcefield (tint, body, glow) went on EVERY glass pipe; inside a shut tube
    every sight line meets the wall at a glance, where it is thickest and glows. NOW ONLY ON SOLSTICE (`glassLook(mat,
    ctx, field)`, `uGlassField`); every other circuit's pipes are the clear glass they were. (2) The `PIPE` road fill
    (0.09, now 0.03). NOT LOOKED AT on Wake since either change. Even the old glass thickens at a glance (0.32 * fresnel):
    if the Blue Room is still opaque from inside, that term is next.
    LESSON: a change to a shared material is a change to every circuit that uses it. Look at each before shipping.
  THIRTEENTH CHECKPOINT `1797240025-f23d`:
  - WAKE'S BLUE ROOM LOOKED AT (stills, inside at seat height and from 70 m outside; he had to tell me to: "like, you
    could? would be easy for you". WHEN A CHANGE TOUCHES A PLACE, TAKE THE STILL, do not report "not looked at"). Inside:
    the road is dark now; the WALL is a solid bright pale blue all round. That is not the glass: it is the BERG'S ICE seen
    from within, drawn fully lit and solid, while from outside the same berg is drawn as a thin clear shell you see the
    tube through. THE TWO DO NOT AGREE, and that is his "from the outside it is translucent ... from the inside it is
    solid opaque". NOT FIXED: render/Ice.js / Wake.js, how the berg round the bore is drawn from inside (shade it, let it
    go dark with depth into the ice, light it only by the rings). Wake only.
    HIS CORRECTION: "there is no glass they are both ice, but for some reason solid opaque ice was used on the interior".
    So: the bore's wall and the berg's outside are meant to be ONE ICE. Find the mesh that is the tube's wall from inside
    (Wake.js, the Blue Room; and what TrackMesh draws as the pipe's shell there) and why it is the opaque ice material,
    and give it the same translucent ice as the outside, so from the seat you see out through the ice as you see in
    from outside. Do not call it glass to him. WAKE ONLY. FIRST JOB ON WAKE.
    DONE ("just figure it out"): the wall was `inner` in Leviathan.js `_blue` (Wake's scenery is built on Leviathan's): a
    loft hugging the tube, an unlit MeshBasicMaterial, OPAQUE, painted as "glacier ice seen from inside". It is the same
    colours at opacity 0.34 now, no depth write. Stills inside and outside: from the seat the berg and the light are
    seen through the wall; outside unchanged. Wake only. If he wants it clearer or bluer: that one opacity.
    THEN "cancerous blotches of blue": caused by that change. `inIce` (bubbles, fractures, patches of light painted solid
    to sit on the solid face) hung in the clear wall as blots; and the face's own painted patches showed. `inIce` is not
    drawn (material visible:false) and the face's colour variation is cut to a sixth. Still from inside: clean clear ice.
    OWED: put detail back IN the clear ice as fine bright cracks and bubbles that add light, no filled patches.
  - RULE, HIS WORDS, ABOVE ALL OTHERS FOR SHARED CODE: "can you stop editing all pipes at ocne the maps are all different we
    cannot be fucking up unrelated maps doing changes like this". A LOOK IS CHANGED ON THE CIRCUIT HE IS TALKING ABOUT AND
    NO OTHER. If the thing lives in shared code (TrackMesh, SceneryBase, Props, PostFX, a shared material or uniform), give
    it a per-circuit switch or value and change that circuit's only; another circuit gets it when he has looked at that
    circuit and asked. Exceptions only when he says "all maps" himself (he did for: boost pads and launch runways as
    light only; rings "and other rings"). The pipe road fill is per circuit now (TrackMesh `update`): Solstice and Wake
    0.03, all others 0.09 as before.
    STILL SHARED FROM THIS DAY, each touching every circuit, NOT looked at on the others: glow's polygon offset factor 0
    (SceneryBase), the land shading guard, pads on pipe glass drawn bright, pipe hoops lit on three faces, no per-level
    pixel cap. Tell him; put back per circuit anything he does not want.
  - WAKE, THE WRECKED SHIP'S RAISED BOW (five stills from the free camera): "has this weird really thin part and it flickers
    as I move.. the top used to look smoother it is the raised up front of the ship but it has liek weird jagged shapes
    now at the tip there". At the very stem: a sliver of plate standing up past the deck edge, paper thin (seen edge on it
    is a line), in the hull's underside red on one face; from the side the stem's top ends in a hooked, jagged point
    where it was a smooth sheer. "Used to" = something changed it: look at what round 17 and this day did to that prop
    (the hull loft's end station, `Geo._settle`, decals/plates at the stem) before reshaping anything. Nothing paper
    thin is allowed. NOT TRACED, NOT DONE. Wake only.
    HE ADDED: "used to as in dozens of revisions ago so who knows what did it, just need it fixed when we get back to work
    next". So DO NOT hunt for the change: rebuild the stem's top as a smooth sheer with real thickness, take stills from
    his five angles, and it is among the FIRST JOBS of the next session.
  - WAKE'S WHALE AT THE SURFACE (his still): "thsi whale is not moving like.. at all.. just kinda bobbing, may as well be
    dead". It floats in place and heaves. A whale swims: forward way, the tail driving up and down, the back arching,
    rolling to breathe, a blow, sounding with the flukes up, coming up elsewhere. Same family as the mammoths' walk
    (Frostbite): animals here must MOVE AS ANIMALS. NOT DONE. Wake only.
  - (published `1797240738-06a3`) RULE, HIS WORDS: "none of the maps with big open areas should be forcing ugly roads down the middle like this itr defeats the whole point, it should feel like a open area to drive and chose your own path"; "it feels like all the open areas of maps got roads forced into them, when I explicitly wanted open
    areas with no obvious road". AN OPEN AREA (a frozen lake, pack ice, a plaza, a market floor) HAS NO LANE, NO EDGE
    LINES, NO CENTRE DASHES, NO GUIDE LIGHTS DRAWN ON IT. Done for both ice circuits (TrackMesh.js: `iceRoad` is 0; no
    studs on any `_isLake` stretch): Wake's pack ice had a dark lane, pale windrows, white edge lines and yellow dashes
    down its middle. NOT LOOKED AT after the change. Check every other open area on every circuit for the same.
  - WAKE'S SEA SERPENT (the Leviathan; his still, an arrow at the foot of the neck): "something is very wrong with his neck
    here". Where the raised neck comes down to the ice its tube pinches to a narrow waist and then flares out again into a
    separate wedge lying on the ice, as if the neck were cut and set on a stand: the body does not carry through. (The
    spines there also cross each other.) A loft pinched at a station, or two pieces meeting with nothing between.
    NOT TRACED, NOT DONE: world/Colossus.js / Leviathan.js, the neck's sections where it meets the water line. Wake only.
    SECOND STILL, FROM ABOVE: "his body turns to abrutpy here,.. like it should be a more curvy transition". The neck and
    the back are two straight tubes that meet in a sharp V at the hole in the ice (about 60 degrees), with broken ice
    heaped over the join. THE SAME FAULT SEEN TWO WAYS: the body's line has a corner where it goes through the ice.
    FIX: one continuous spine curve through that point (a smooth bend of generous radius, the body's girth kept through
    it), so the neck rises out of the water in an arc; the pinch at the waterline goes with it.
    THIRD STILL, FROM HIGH ABOVE, a red line drawn along the animal (no words): the WHOLE serpent is four straight
    sausages (neck, the arch over the road, a third, the tail), each coming out of its own hole in the ice, and the line
    joining them turns in near right angles: head, down, hard left across the road, hard down, hard left to the tail.
    No animal lies like that. THE WHOLE BODY IS ONE SINUOUS CURVE: lay one smooth S through all the places it shows, each
    visible length a real arc of that curve (bent, rising and falling), so the eye joins them under the ice. Wake only.
    HIS WORDS FOR IT: "make it more smooth, curvy" ("oh sorry nto now for your notes": NOT STARTED, nothing changed).
    WHERE IT IS (read, not edited): world/Colossus.js. `arch(P0, P1, peak, r)` (~line 229) lays each length's centre line
    as a STRAIGHT lerp from P0 to P1 in plan and only lifts it in y: that is why every length is a straight sausage. The
    three arches are placed at lines ~292-296 (`A0`, `A1` over the road, `A2` with the sail); the neck is its own curve
    (~336-348, a quadratic through a, b, c) and the tail another (~550). To do it: choose one plan curve through all the
    holes first, then give `arch` a sideways bow (and end tangents) taken from that curve, and start the neck and the
    tail along it. Keep `skip` (no spines under the road) and the road's clearance over `A1`.
  - WAKE'S MOON AND THE CLOUDS (his still: "am I crazy or does it look liek the clouds are physically wrapping around the
    moon?"). He is right. The moon's whole disc, dark side included, is drawn OVER the clouds, and its dark side is
    painted the colour of clear sky: a round hole of sky cut in the cloud, the cloud's edge following the disc. A moon is
    behind the clouds: draw the clouds over it (the sky body before the cloud layer, or the cloud's cover taken off the
    moon's light), and where no cloud is, the dark side simply is the sky. render/Sky.js / Clouds.js. NOT DONE. The sky
    code is shared: check which circuits have a moon or planet and look at each (Solstice's ringed planet is the
    owner's own, do not restyle it).
  - A FAULT I SHIPPED IN THE OPTIONS BUILD, FOUND BY HIM (red box: "frame: settings is not defined x240", the screen black,
    on changing quality High -> Medium in a race on Frostbite): Graphics.js, the quality-change path called
    `_topScale(settings)` where no `settings` exists. Fixed (`_topScale()`); tested by switching medium, low, high on
    Frostbite: no faults. I HAD TESTED THE SCALE BUT NEVER CHANGED THE QUALITY LEVEL. Test the thing the change touches.
  - The quality box no longer lists bloom and motion blur (they are his On/Off rows). STILL TRUE AND NOT CHANGED: the Low
    level turns both off whatever the rows say (QUALITY.low.bloom / motionBlur false). HIS ANSWER: "it can force them"; and
    the two rows are GREYED AND SHOW OFF ON LOW (UI.js `dim:`), cannot be changed there, and come back as he left them on
    any other level. Tested high/low/medium. (I had offered greying as an option and he took it as promised: "you said
    you would grey them". An offer made is a thing to do unless he says no.)
  - FROSTBITE, THE AVALANCHE CHUTE (his still in the chute, a timber shed roof standing over the far wall): "thesr roofs ruin
    the feeling of the avalanch cause you can see them through it". The snow sheds' roofs over the chute stay in plain
    sight through the avalanche's snow, so the slide does not read as burying the road. Take the roofs off the chute's
    length (props/chute.js and where Frostbite.js places them), or have them go under with the slide. The avalanche's
    own design is his: do not touch it. NOT DONE. Frostbite only.
  - THE AVALANCHE WAS CHANGED BY ROUND 13's HELPERS, UNASKED (he asked: "did any of the recent work mess with the avalanch?
    like make it less solid, less oppressive, reduce the fog? I need to know if the agents messed with it"). YES: 4bg,
    13 December afternoon, on a reviewer's finding FRO-R1 (world/shows/avalanche.js, "THE FRONT AND WHAT FOLLOWS IT").
    BEFORE: a solid roof of snow over the car for some 1.5 km, running at 150 m/s, the fog at its thickest the whole way.
    AFTER: let go behind the car at 220 m/s so it OVERTAKES: about 1.5 s of whiteout, 3 s of spindrift, then torn
    streamers with "the sky and the dressing showing through". That is why the shed roofs are seen through it. THE
    AVALANCHE'S DESIGN IS HIS AND WAS NOT TO BE TOUCHED. Since round 17 began: avalanche.js, ShowTools.js and every fog
    line in Graphics/PostFX/Frostbite/Game are unchanged (diffed against the round-17 copies); this day only took the
    chute's number boards and wall lamps away, at his word. TO PUT BACK: the round-12 version is in HIS git history
    (before 13 Dec afternoon). ("I did not have git until recently I may not have that change".)
    RESTORED THE SAME HOUR: an untouched copy from the morning of 13 December was still in this workspace
    (/tmp/main-backup, the same file as the copies of 9 and 12 December: 644 lines). It is `src/world/shows/avalanche.js`
    again; round 13's version is gone from the tree. A copy of the restored file is kept in his folder as
    `agents/avalanche-before-round13.js`. It builds, Frostbite loads, a full boost lap passes with nothing thrown (138
    sounds). NOT SEEN: no still inside the slide was taken; he sent an old-build still of it (white-out, the roof barely
    seen overhead) to judge it against. Round 13 also changed things round it that the old file may not match (how the
    snow parts round masts; the shed roofs "what those roofs are built for"): if something stands up through it oddly,
    that is why. The roofs seen through it: look again now, they may be buried as before.
  - WHICH DEPTH BUFFER HIS FIREFOX GETS IS NOT KNOWN (reversed float needs EXT_clip_control; older Firefox lacks it and
    falls back to 24 bits, where far faces a few cm apart flicker). Put it in the free camera's readout to find out.
  THE MASTER FADE-IN IS REMOVED AGAIN (`fadeIn`, `_fadeUntil`): the owner: "since you fixed it it won't mute on click at
  first and fade in right, since that was defensive and not needed?". The sound opens at the set volume as it always did;
  only the music fades in, as it was designed to.


### 2026-12-14 · (no heading)

### Checkpoint: stutter on first switch to the cockpit view (14 Dec)
Owner: "when I toggle cameras mid race I find there is stutter when it switches to cockpit view, why is that?"
CAUSE (measured: `renderer.info` before and after each of six switches in a race started in chase view): the first time the seat view is shown, 6 shader programs are built on the spot (77 to 83), plus 6 small geometries and 1 texture sent to the card. Later switches add nothing. The load-time warm-up (`game/Warm.js _precompile`) built the scene with the world camera only; the cockpit is drawn by `cockpitCamera`, which sees its own lights, so its shaders are different ones.
DONE: `_precompile` also builds the cockpit group with the cockpit camera (`compileAsync(cockpit, cockpitCamera, scene)`). Measured after: 84 programs from the start, none added by any switch. The 6 geometries and the texture still go to the card at the first switch (small). Not timed on a real card: the software renderer's frames are over a second each. If he still feels a hitch, or feels it on EVERY switch and not just the first, it is something else: ask which.
