# Solstice Rush

First-person stunt racer. Twelve circuits in three cups (Crossroads, Outlands, Frontier), each a
four-round Grand Prix for a bronze, silver or gold cup (or one at a time from Select Course, as a standard race or a time
trial). Vertical loops, corkscrews, ceiling runs, full pipes you can drive all the way round,
wall rides, launchers, black ice and a crystal cavern. Everything — sky, worlds, cars, sound,
music — is generated at runtime.

| Circuit | World | Look |
| --- | --- | --- |
| Solstice Circuit | Halcyon, an ocean moon | golden hour, warm stone, amber / cyan light |
| Frostbite Peaks | Boreas | polar twilight, snow and timber, aurora green / violet |
| Cinder Crown | Pyre | ash sky, cool basalt, lava and crystal |
| Starfall Station | high orbit | no ground: station hardware, violet / teal, a storm giant below |

The Crossroads Cup is the first cup: wide roads, aimed boost strips, open areas with moving obstacles, more than one
way round, and one set piece per circuit. (It replaced the Concord Cup, whose circuits were its first drafts.)
The Frontier Cup is the Outlands Cup rebuilt the same way: a river you drive in, sea ice breaking up over leviathans, a
town in a slot canyon on the lava planet, and a battleship that fires as you pass. Outlands is kept as it was.

A circuit is one file in `src/track/layouts/`; the cups are `src/track/cups.js`. Add, delete or move circuits there and
nowhere else: see `docs/03-circuits-and-cups.md`. `node tools/circuits.mjs` lists what is in the game.

`docs/` has the goals, the owner's rules, the engine guide and a file for every circuit: start at `docs/README.md`.

Obsidian Deeps (Frontier Cup, round 3) was rebuilt from nothing in December 2026: see `docs/circuits/deeps.md`. `node tools/plan2.mjs deeps` draws a circuit and all its routes in plan with heights and crossings (no browser); `node tools/where-cost.mjs <id> <s>` says what a frame costs at a place by kind of thing, and `node tools/prop-cost.mjs <id> <s>` exactly which props it is drawing there and how many triangles each.

Every script in `tools/` is listed by purpose in `tools/README.md` (made from each script's own first line by `node tools/index.mjs`). The ones used most:

    npm install
    node tools/build.mjs            # -> dist/index.html (single self-contained file)
    node tools/build.mjs src/main.js dist/index.html --dev   # unminified

## Layout

    src/core        math, input (keyboard / gamepad / touch), settings
    src/track       TrackBuilder DSL, sampled Track runtime, tracks.js (circuits, cups, points),
                    layouts/*.js (one file per circuit)
    src/physics     Vehicle (arcade dynamics on any surface), tuning.js (all handling numbers)
    src/game        Race director, AI rivals, stunt scoring, district table
    src/render      Graphics (frame graph, CSM), PostFX, Sky (baked volumetric; aurora, ash and
                    deep-space modes), Ocean, Ground (ice sheet / lava sea), TrackMesh (themed),
                    CarModel + cockpit, CameraRig, Particles, World (per-circuit load / unload)
    src/world       themes.js (sky, ground, road paint, districts per world), SceneryBase (shared
                    machinery), scenery/*.js (one world each, with its own prop kit), Props.js
                    (Halcyon's kit), instanced Scatter, heightfield Terrain, Occupancy grid
    src/audio       Synthesised engine / effects / adaptive soundtrack
    src/ui          Menus + HUD, stylesheet, HTML shell
    tools           build, track export + plot + clearance check, headless lap and race
                    simulations, headless screenshot harness

`src/world/Shows.js` holds the four Crossroads set pieces (serpent, avalanche, dragon, convoy) and their particle system. `node tools/show-shot.mjs <track> <s> [frames] [ms]` films an approach. `tools/console-check.mjs <track>` reports shader and console errors, `tools/lake-check.mjs <id>` prints solved flex lengths, `tools/fx-debug.mjs` counts live particles.

## Checks

    node tools/export-track.mjs <id>   # closure, clearance, feature table (id: solstice | frostbite | cinder | starfall | monsoon | leviathan | narrows | broadside); also each route's length and fit
    node tools/sim-test.mjs <id>       # autopilot laps on the real physics, then one lap by each route (must all PASS)
    node tools/marks.mjs <id> [from to] # a layout's marks, or where one is from another (for sizing a route)
    node tools/race-test.mjs <id>      # full races against the AI field; which routes rivals took
    node tools/open-shot.mjs <id…>     # plan of layouts before closure (dist/open.png): what the flex straights must make up
    node tools/plan-shot.mjs <id…>     # plan and height profile of closed layouts (dist/plan.png)
    node tools/tour.mjs <id> <s,s,…> [q] [drone|fp]   # contact sheet at distances round the lap (dist/tour.png); "name:s" puts the car on a route
    node tools/full-audit.mjs <id>          # anything standing in the road, whole lap and every route (use before calling a circuit clear)
    node tools/free-shot.mjs <id> "j:dx,dy,dz[:lx,ly,lz]" …   # free-camera stills from a road sample plus an offset
    node tools/beast-shot.mjs <id> [shots] [gap ms] [which]   # the animated creatures (Q=med so the simulation advances)
    node tools/wake-shot.mjs <id> [seconds] [s metres]   # the player's car from above on water: is there a wake?
    node tools/route-gap.mjs <id> <route>   # how close a route runs to the road (negative gap: they overlap)
    node tools/flex.mjs <id…>               # lap length, solved flex straights, route lengths and residuals
    node tools/route-shot.mjs <id> <route|main> <j,j,…> [height]   # free-camera stills along a route
    node tools/check.mjs [quick|full] [circuit …]  # THE regression check: build, every circuit loads; full adds road audit + driving sim
    node tools/frame-cost.mjs [q] [circuit …]      # draw calls and triangles per frame from fixed viewpoints
    node tools/boot-phases.mjs [circuit]           # where the first load's time goes
    node tools/normals-test.mjs                       # the sliced vertex normals against three's own, bit for bit
    node tools/props-test.mjs [circuit …]             # every prop made on a worker thread against the same prop made on the page
    node tools/shore-shot.mjs <circuit> [n]           # stills of where land meets water or lava, from over the liquid
    node tools/index.mjs                              # rewrite tools/README.md, the list of every script by purpose
    node tools/cupback-test.mjs                       # going back into a cup: no second loading screen
    node tools/sandbox-test.mjs                       # the game in a sandboxed frame, as a hosted page runs it: do the workers start?
    node tools/gc-trace.mjs                           # the garbage collector's pauses while circuits are prepared
    LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a node tools/firefox-test.mjs   # the same checks in Firefox (see its first lines for where Firefox comes from)
    node tools/jobs-test.mjs                          # worker threads: are there any, and does each job match the main thread bit for bit?
    node tools/warm-cost.mjs [q] [limit ms] [why [fn]]  # every step of the background preparation that takes too long; `why`: profiled, with where the time went
    node tools/warm-steady.mjs [q] [limit ms] [runs]  # the same three times over, middle result: the figure to act on
    node tools/auto-yield.mjs <file|folder> …         # give every loop of every build step its time check (core/Slice.js); --between <file> <fn…|--all> for straight-line steps
    node tools/prepare-cost.mjs [circuit]             # where preparing a circuit spends its time, and every single step over 5 ms
    node tools/retire.mjs <circuit> | --orphans [--dry]  # take a circuit out with everything only it used (moved to attic/, nothing destroyed)
    node tools/fingerprint.mjs [--save] [circuit …]   # did a change alter what any world is built of?
    node tools/dead-code.mjs                          # functions no circuit ever runs (suspects)
    node tools/thumbs.mjs [circuit …]              # the course select pictures → src/ui/thumbs.js (run for every new circuit, then build)
    node tools/boot-check.mjs [seconds] # headless: boots the page, reports time to ready and any errors
    node tools/clip-audit.mjs <id,id…> # headless: is any prop, rail or shell inside the space cars drive through (circuit and routes)?
    node tools/cup-test.mjs [cup id]   # headless: plays through every menu and a whole cup, checks for leaks
    node tools/cup2-shot.mjs [cup id] [tier]   # the cup grid and a cup's screen with its trophy shown as won
    node tools/click-test.mjs          # headless: real mouse clicks on the ‹ › arrows and sliders
    node tools/menu-test.mjs           # headless: hover-only highlight with a mouse, moving selection with keys
    node tools/bind-test.mjs           # headless: rebinding keys, conflicts, cancel, restore; the four cars in the garage
    node tools/garage-shot.mjs         # headless: the garage at three window sizes; drags the turntable; walks the buttons with the keys
    node tools/cup-shot.mjs [q] [ids]  # headless: the cup screen's previews; per-frame cost of each stage (build, compile, upload, swap), slow steps by name, memory
    node tools/audio-test.mjs [Key]    # headless: level of the first seconds of sound after the start key, measured on the audio thread
    node tools/standings-shot.mjs      # headless: the screen after a cup race (both tabs, rows arriving, cars turning)
    node tools/terrain-audit.mjs       # headless: does the ground come up through the road anywhere? (all land circuits)
    node tools/boot-time.mjs           # headless: time to the start screen, and how many shader programs are held
    node tools/cars-shot.mjs           # renders the four cars from three angles to dist/cars.png
    tools/views.sh / tools/drive.sh    # headless screenshots: free camera / in-car at given arc lengths

    node tools/compare.mjs a.html b.html   # draw calls / triangles of two builds, same viewpoints
    node tools/tri-budget.mjs low          # where a tier's triangles go

## Quality tiers

`src/core/Settings.js` holds the four budgets (Low / Medium / High / Ultra). On first boot
`src/core/Benchmark.js` times a fixed GPU workload and picks a starting tier; after that the
renderer watches real frame times and steps down a tier if the machine cannot keep up even at
that tier's lowest resolution. Tiers switch live: shadows, anti-aliasing, post passes, scenery
density, crowd size and track level-of-detail all change without rebuilding the world.

Debug URL hash: `#q=low|medium|high|ultra`, `track=frostbite`, `autostart=race|timeattack|cup`,
`auto=1` (autopilot), `tod=dusk`.

## Adding a circuit or a cup

1. `src/track/layouts/<id>.js` exporting `build()`, `layoutOpen()` and `FLEX`; iterate with
   `export-track` and `sim-test` until it closes, clears itself and every lap passes.
2. `src/world/scenery/<Name>.js`: a class extending `SceneryBase` with its own prop kit.
3. An entry in `src/world/themes.js` (sky preset, ground, road look, districts, scenery class)
   and in `TRACKS` in `src/track/tracks.js`.
4. A cup is one line in `CUPS`: a name, four track ids, two colours, plus its own trophy: a
   function in `src/render/Trophy.js` (`TROPHY_DESIGNS`) that builds the 3D model from the
   finish materials it is handed. The Grand Prix grid, the standings, the podium turntable and
   the trophy photographed into the corner of its square all follow from that. Grid squares
   without a cup are left blank.
