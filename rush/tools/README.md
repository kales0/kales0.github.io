# tools/

Every script here says on its first line what it is for and how to run it. This list is made from those lines by `node tools/index.mjs`.
All of them are run from the project folder, and all but the build need `dist/index.html` built first (`npm run build`).

## Building the game

- `auto-yield.mjs`: Give build steps their time checks (src/core/Slice.js says what they are and why). A build step is a generator; anything it does
- `build.mjs`: Bundles the game into a single self-contained HTML file (dist/index.html).
- `circuits.mjs`: What is in the game: every cup and its circuits, the circuits in no cup, and anything that does not add up.
- `index.mjs`: The list of everything in tools/, by what it is for, written to tools/README.md from each script's own first line.
- `registry.mjs`: The circuits are the files in src/track/layouts, and the worlds are the files in src/world/scenery that export WORLD.
- `retire.mjs`: Take a circuit out of the game, with everything that only it used, in one go. Nothing is destroyed: files are MOVED to attic/<date>-<what>/
- `strip-methods.py`: Remove named methods (and the comment block directly above each) from a class in a source file.  python3 tools/strip-methods.py <file> name [name …]
- `thumbs.mjs`: The picture of each circuit that the course select screen shows: the view the cup screen's camera gives of a chosen stretch of the road,

## Is anything broken? (run these before publishing)

- `boot-check.mjs`: Boots the built page headless and reports how long it took and anything it complained about: node tools/boot-check.mjs [seconds to wait]
- `check.mjs`: ONE COMMAND THAT SAYS WHETHER ANYTHING IS BROKEN.   node tools/check.mjs [quick|full] [circuit …]
- `console-check.mjs`: Console errors (shader compile errors among them) from loading one circuit and driving a stretch: node tools/console-check.mjs <track> [s] [seconds]
- `errs.mjs`: Anything the page complains of while a circuit loads and runs for a while: node tools/errs.mjs [circuit] [ms to watch, default 25000]
- `fingerprint.mjs`: What a circuit's world is MADE of, as numbers: every object in the scene after loading (its name, how many vertices and triangles, how many

## Tests: one behaviour each, pass or fail

- `arrows-test.mjs`: Every option with ‹ › arrows, on every menu screen: step through all its values and check the two arrows never move.   node tools/arrows-test.mjs
- `audio-test.mjs`: Listens to the first seconds after "press any key". The level is measured on the audio thread (a worklet), so nothing is
- `bind-test.mjs`: Headless: rebinding. Click a key chip, press a key, check the game reads it; conflicts move; defaults restore.
- `click-test.mjs`: Real mouse clicks on the ‹ › arrows and the sliders of the options screens: does each do what it shows?  node tools/click-test.mjs
- `course-test.mjs`: The course select screen: pictures in rows by cup. A click or the arrow keys choose; the chosen circuit comes up behind the menu;
- `cup-test.mjs`: Drives the whole Grand Prix flow headlessly, fast-forwarding each race, and screenshots every screen.
- `cupback-test.mjs`: Going back into a cup that has been looked at already: there must be NO loading screen, and one of its circuits must be behind
- `cupwarm-test.mjs`: Choosing a cup: a loading screen while its unloaded circuits are loaded and its first circuit is put behind the menu; the cup's screen opens
- `esc-test.mjs`: Escape around the end of a cup race: during the finish banner, and on the standings. Neither may lose the score screen.
- `firefox-test.mjs`: The game in FIREFOX (a stock one, driven over WebDriver BiDi by puppeteer-core): does it start, do the worker threads start, what
- `jobs-test.mjs`: The worker threads: are there any here, and does each job give exactly what the same job gives on the main thread?   node tools/jobs-test.mjs
- `jump-test.mjs`: Do the rivals ever move sideways in one step (a "teleport" on or off a side road)?  node tools/jump-test.mjs <track> [seconds=70]
- `menu-test.mjs`: Headless: the two menu input modes. Mouse lights a row only while over it; keys reveal and move a selection.
- `migrate-test.mjs`: What happens to a save from before the Concord Cup was retired?  node tools/migrate-test.mjs
- `normals-test.mjs`: world/NormalsSteps.js against three's own computeVertexNormals: every bit of every normal, on shapes made to be awkward
- `props-test.mjs`: Every prop of every circuit, made on the page and made on a worker thread (the 'props' job, world/PropDef.js): every number of
- `race-test.mjs`: Headless full race: autopilot player vs the AI field. Checks balance and race flow.
- `sandbox-test.mjs`: The game as a hosted page sees it: inside a sandboxed frame with no origin of its own (`sandbox="allow-scripts"`), which is how an
- `sim-test.mjs`: Headless lap simulation: an autopilot drives the real physics around the circuit.

## Audits: looking for a kind of fault across a whole circuit

- `clash-audit.mjs`: What stood inside what when this world was built?  node tools/clash-audit.mjs <track> [more tracks…]
- `clip-audit.mjs`: Is anything solid inside the space cars drive through?  node tools/clip-audit.mjs <track,track…> [quality]
- `dead-code.mjs`: Which functions does the game never run? Every circuit is loaded and raced for a few seconds on autopilot with the browser counting calls;
- `float-audit.mjs`: Is anything touching nothing?  node tools/float-audit.mjs <track> [quiet]
- `full-audit.mjs`: What stands in the road, anywhere on a circuit?  node tools/full-audit.mjs <track> [step=3] [top=3.5] [min=0.35]
- `menucar-check.mjs`: Is the car on the main menu level with the camera button, for every design?  node tools/menucar-check.mjs
- `ray-audit.mjs`: What stands in the road? Rays are dropped onto the driving surface from 3.5 m above it, kerb to kerb, along a stretch
- `taper.mjs`: Does the avalanche let go before the chute ends?  node tools/taper.mjs
- `terrain-audit.mjs`: Does the ground poke through the road anywhere?  node tools/terrain-audit.mjs [track,track…] [quality]

## Measuring: time, frames, triangles, memory

- `boot-phases.mjs`: Where the first load goes: node tools/boot-phases.mjs [track] [q]. Polls the loading label and adds up how long each one stood.
- `boot-time.mjs`: How long from opening the page to the start screen, and how many shader programs are held by then: node tools/boot-time.mjs
- `compare.mjs`: Draw-call / triangle comparison of two builds from identical viewpoints.
- `frame-cost.mjs`: What one frame of each circuit costs: draw calls, triangles, and what is held. node tools/frame-cost.mjs [q] [track …]
- `fx-debug.mjs`: The screen effects' own numbers (bloom, exposure, the passes that ran) at a point on a circuit: node tools/fx-debug.mjs <circuit> <s metres> [wait ms]
- `gc-trace.mjs`: The garbage collector's pauses while the other circuits are prepared behind the menu: how many of each kind, how long, and the longest.
- `prepare-cost.mjs`: Where the time goes when a circuit is prepared behind the menu, and how long the single longest steps are (a step cannot be interrupted, so a long
- `prop-cost.mjs`: Which props a frame is drawing at a place, and how many triangles each: node tools/prop-cost.mjs <track> <s metres> [quality]
- `tri-budget.mjs`: Where a quality tier's triangles go, by kind of thing: node tools/tri-budget.mjs [q, default low]
- `warm-cost.mjs`: The background preparation of the other circuits, as it runs behind the menu: every single step that takes over 3 ms, by circuit and by what
- `warm-steady.mjs`: The same measurement as warm-cost.mjs, three times over, because one run is not to be trusted: the machine pauses for its own
- `where-cost.mjs`: What a frame costs at one place on a circuit, by kind of thing and by prop: each is hidden in turn and the frame drawn again; the difference is

## Pictures

- `beast-shot.mjs`: Look at the animated creatures: node tools/beast-shot.mjs <track> [shots=4] [gap ms=1500] [which=0]  → dist/tour.png
- `cars-shot.mjs`: Renders the four car designs (three-quarter front, rear, and from above) to dist/cars.png.
- `chase-shot.mjs`: The car from behind and a little to one side, following its own up: is it sitting on the road? LOW=1 node tools/chase-shot.mjs <track> [seconds in] [s metres]  → dist/tour.png
- `cup-shot.mjs`: The cup screen's backdrop previews: each round is built in the background and swapped in when ready.
- `cup2-shot.mjs`: The cup grid and one cup's screen, with a trophy shown as won: node tools/cup2-shot.mjs [cup id] [tier 0-3] [wait for track]  → dist/cup2.png
- `drive.sh`: usage: tools/drive.sh <track> <quality> s1 s2 …   → in-car screenshots at those arc lengths (metres), montage in dist/m.png
- `font-shot.mjs`: Menu screenshots with the real web fonts injected (the sandbox cannot reach Google Fonts).
- `free-shot.mjs`: Free-camera stills: node tools/free-shot.mjs <track> "j:dx,dy,dz[:lx,ly,lz]" … [q=high]  → dist/tour.png
- `freecam-shot.mjs`: The free camera (Shift+Alt+C), as the player gets it: node tools/freecam-shot.mjs <track> "x,y,z,yaw,pitch" ["x,y,z,yaw,pitch" …]  → dist/tour.png (one above another)
- `garage-shot.mjs`: Garage at a few window sizes; drags the turntable; walks the buttons with the keys.  node tools/garage-shot.mjs
- `high-shot.mjs`: Where is the road carried high over the ground, and what does it look like from beside it?  node tools/high-shot.mjs <track> [min gap=15]  → dist/tour.png
- `menu-shot.mjs`: The main menu, bottom-left corner enlarged: node tools/menu-shot.mjs → dist/tour.png
- `montage.py`: Several pictures into one sheet (used by drive.sh and views.sh): python3 tools/montage.py <out> <picture …>
- `open-shot.mjs`: Plan view of unclosed layouts (all flex = 0), to see what closure has to make up: node tools/open-shot.mjs id [id…] → dist/open.png
- `plan-shot.mjs`: Plan and side views of circuits, coloured by height: node tools/plan-shot.mjs id [id…]  → dist/plan.png
- `prop-shot.mjs`: Look at instances of one prop: node tools/prop-shot.mjs <track> <prop> [dist=40] [count=4] → dist/tour.png
- `react-shot.mjs`: See what a wave does to something standing in the water: finds a thing in open water, sends a wave over it, and takes stills as the crest
- `route-shot.mjs`: Stills from a free camera on one of a circuit's routes: node tools/route-shot.mjs <track> <route name part> <j1,j2,… each may be j:lateral> [height] [quality]  → dist/tour.png
- `shore-find.mjs`: Where does the ground meet the world's liquid near the road? Prints a few places, with a free-camera view of each.   node tools/shore-find.mjs <circuit> [how many]
- `shore-shot.mjs`: Stills of where the land meets a liquid, taken from out over the liquid looking back at the shore, at the places nearest the road.
- `shot.mjs`: Headless screenshot / smoke test: node tools/shot.mjs "<hash params>" out.png [waitMs] [w] [h]
- `show-shot.mjs`: A strip of stills as the car drives on from a point: node tools/show-shot.mjs <track> <s metres> [frames=6] [ms between=700] [speed=90] [cam: fp|chase]  → dist/tour.png
- `standings-shot.mjs`: The screen after a cup race: its two tabs, the rows arriving, the cars turning.  node tools/standings-shot.mjs [w] [h]
- `swell-shot.mjs`: See the travelling waves: finds open water near the road, stands three of them in front of the free camera, and takes stills.   node tools/swell-shot.mjs <circuit> [body index]   → dist/swell.png
- `tour.mjs`: A contact sheet of one circuit: node tools/tour.mjs <track> <s1,s2,…> [quality] [drone|high|fp] [out]  → dist/tour.png
- `ui-shot.mjs`: Stills of the screens round a race: node tools/ui-shot.mjs  → dist/ui-*.png (main menu, results, award ceremony, the seat of each car)
- `views.sh`: usage: tools/views.sh <track> <quality> "x y z lx ly lz [fov]" ...   → dist/v1.png … and dist/m.png montage
- `wake-shot.mjs`: Is there a wake? [LOW=1 chase-like camera] [PARK=1 stand in the current] node tools/wake-shot.mjs <track> [seconds in=9] [s metres=520]  → dist/tour.png: the player's car from above and behind, twice

## The road itself (no browser needed for most)

- `closure.mjs`: How well a circuit closes: node tools/closure.mjs <track…>
- `export-track.mjs`: Dumps the sampled circuit plus validation data for plotting.
- `feat.mjs`: A circuit's features with where each starts and ends (no browser: the layout is built here): node tools/feat.mjs <circuit …>
- `flex.mjs`: The solved flex straights of a circuit (how much slack each has), and its length: node tools/flex.mjs <id> [<id>…]
- `marks.mjs`: Where one mark is, seen from another: node tools/marks.mjs <id> <from> <to>  → metres forward / right / up in the first mark's own frame, and the change of heading
- `near.mjs`: What is standing near a place on the road?  node tools/near.mjs <track> <sample> [radius=150]
- `plan2.mjs`: A circuit and its routes in plan, with the height written along them, and every place two roads cross with how far apart they are there:
- `plan2.py`: Draws what tools/plan2.mjs worked out: python3 tools/plan2.py <json> <png> [u0,u1 to zoom on]
- `prof.mjs`: The road's height (and half-width) either side of the middle of a named part: node tools/prof.mjs <track> <name> [reach in samples]
- `prop-near.mjs`: Where instances of one prop stand relative to the road: node tools/prop-near.mjs <track> <prop>
- `route-gap.mjs`: How close does a route run to the main road?  node tools/route-gap.mjs <track> <route name>
- `under-props.mjs`: What stands or floats in the space of a route?  node tools/under-props.mjs <track> <route name part> [y0] [y1]

## Asking the running page something

- `eval.mjs`: Run an expression in the page once a circuit is up: node tools/eval.mjs <track> "<js returning something JSON-able>" [q=high]

Data kept beside them: `check-known.json` (findings that are by design, with why), `fingerprints/` (what each world is made of), `thumbs.json` (where each circuit's picture is taken from).
