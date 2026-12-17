# Tools and tests (looking on his card and helpers: `review-on-his-card.md`)

## Now

Distilled on 15 December 2026 from every note sorted into this file from the old log (all read, none left below). Every
script named here was checked to exist in `tools/` on that day, and what it does was read from its own first lines. Edit this
in place when a tool is added, changed or retired. The raw notes by day are in `../archive/`. Notes that were about one
circuit are no longer here: they belong in that circuit's file. Build commands and a short list are in `../../README.md`
(stale in places: see the end of this file); how much to check for a change is in `../05-working-method.md` and, in the
owner's words, `../02-owner-rules.md` ("CHECK IN PROPORTION TO THE CHANGE"). The page's own review tools
(`window.__review`) and the way helpers and their tabs are run are in `review-on-his-card.md`.

### Before running anything
- Everything is run from the project folder. All but the build and the no-browser road tools need `dist/index.html` built first.
- The browser tools drive the cloud's Chrome with a SOFTWARE renderer: a frame takes about a second, time is frozen in
  stills, and neither Firefox behaviour nor anything only his graphics card does can be seen. Run one heavy job at a time:
  `flock /tmp/cloud.lock node tools/…` (eight helpers rendering at once took the machine to load 26 and out of memory).
- `tools/README.md` is written by `node tools/index.mjs` from each script's first comment lines, and lists every tool (130 on
  15 December). A new script must be added to a group in `index.mjs`, or the run fails and names it. Ten one-off scripts were retired to `attic/2026-12-09-tools/` (`lake-check` among them).
- Circuit ids: solstice, cinder, deeps, dreadnought, frostbite, rapids, starfall, wake. `../../README.md` still gives the old
  ids (monsoon, leviathan, narrows, broadside) on its `export-track` line and still names `tools/lake-check.mjs`.
  `../02-owner-rules.md` names `tools/near-audit.mjs`, which does not exist. What is stale in both READMEs is listed whole
  in the assistant's list at the end of this file.
- FORMATTING: `npm run format` runs prettier over `src/**/*.js` and `tools/**/*.mjs` only. Do not run `prettier --write src`
  over the whole folder: `ui/index.html` and `ui/styles.css` never come out clean and the build grows (about 6 KB when it was
  tried, by the notes; not re-measured). Prettier can change quoting: re-check exact-string edits after it.

### Building
- `build.mjs`: bundles the game into one self-contained HTML. `node tools/build.mjs` writes `dist/index.html`; add
  `src/main.js dist/index.html --dev` for an unminified build. A failure prints BUILD FAILED on the last line, removes the old
  output and exits 1. Each build has a name (shown in the red box) and its map is kept under `maps/` (the last dozen).
  It runs `registry.mjs` first and prints a `note:` for anything asked for that does not exist, anything nothing asks for, and
  any source file nothing reaches.
- `registry.mjs`: writes the glue the bundler needs from what is in `src/track/layouts` and `src/world/scenery`, and drops what
  was kept for circuits that are gone (pictures, `thumbs.json`, `check-known.json`, fingerprints). Run by the build; by hand
  after adding or deleting a circuit if the node tools are wanted before building.
- `circuits.mjs`: lists every cup and its circuits, circuits in no cup, and anything that does not add up.
- `retire.mjs <circuit> […]`: takes a circuit out with everything only it used, by MOVING it to `attic/<date>-<id>/` at the
  same paths. `--orphans` shelves leftovers after deleting by hand; `--dry` shows what would move. Putting back is moving back.
- `thumbs.mjs [circuit …]`: the course select pictures, written into `src/ui/thumbs.js` (640x360 JPEGs); then build.
  Each picture is STAGED: the camera rides beside the cars as they come up to a named part of the circuit and the picture
  is taken as they reach it, so whatever the place does when somebody comes is happening in it. `tools/thumbs.json` holds the
  choice for each circuit as `"at": "anchor | side,up,back | ahead,across,up | lens | run-up | speed"` with a `what` (what
  the picture is of): anchor is a feature's name and how far through it (`Harbour Slalom@0.3`) or a fraction of the lap;
  side,up,back is where the camera is from the middle car in metres; ahead,across,up is the point it looks at; lens in
  degrees (52); run-up in metres (260); speed in m/s (62). `"tod"` holds a sky for the picture.
  `--try <circuit> "<where>" …` writes `dist/thumb-try.png`, a sheet to choose from; a where is a staged string as above, or
  `fraction of a lap[,swing]`. What made a good one when the eight were chosen: the subject in the upper two thirds, the
  camera 15 to 40 m to the side and 6 to 14 m up, and a run-up long enough to set the set piece off. All eight circuits have
  a staged picture on record. Dreadnought's (`Keelhaul@0.05`) was chosen by the owner from a sheet of six. Solstice's still
  says `"tod": "golden"` though the circuit is now always played at nightfall: its picture may not match what is raced
  (the assistant's note; nobody has asked).
- `auto-yield.mjs [--dry] <file or folder> …`: gives every loop of every build step its time check (`core/Slice.js`), so a
  step behind the menu does not hold a frame. `--between <file> <fn…|--all>` for straight-line steps.
- `index.mjs`: rewrites `tools/README.md`. `strip-methods.py <file> name …`: removes named methods from a class.

### Is anything broken?
- `check.mjs [quick|full] [circuit …]`: THE regression check. `quick`: build, then every circuit named (all if none) must come
  up with no errors and no scenery steps skipped (`errs.mjs`), about half a minute a circuit. `full` adds, per circuit, the
  road audit (`full-audit.mjs`) and the driving simulation (`sim-test.mjs`); about 40 minutes for all. A finding that is known
  and accepted lives in `tools/check-known.json`; anything else fails the run (exit code 1).
  WHAT IS IN `check-known.json` TODAY, each with its reason in `_why`: Solstice (the Maelstrom is a coil: the road passes
  over itself), Frostbite (the Summit Spiral over itself; Under the Ice leaves and rejoins the circuit), Rapids (one line
  for The Sluice), Dreadnought (the Gun Deck's twelve turrets stand where the layout puts its obstacles), Starfall (the
  convoy's ships cross the road; the Docking Ring passes over itself), Deeps (the Bazaar's terraces of shops stand in the
  road on walls the layout puts there). Kit obstacles (`x_…`) are skipped by name and need no entry. `_open` is for known
  DEFECTS not yet fixed, printed on every run without failing it; it is empty.
- `errs.mjs [circuit] [ms]`: anything the page complains of while a circuit loads and runs (25 s unless told). It cannot see
  a fault that only happens when a set piece wakes: drive past it (`show-shot`, `lap-test`). On a loaded machine the short
  watch ends before the circuit is up and reads as a failure: give it longer (Rapids once needed `errs rapids 90000`).
- `console-check.mjs <track> [s] [seconds]`: console errors, shader compile errors among them, from loading a circuit and
  driving a stretch.
- `boot-check.mjs [seconds]`: boots the page and reports the time to ready and any complaints.
- `fingerprint.mjs [--save] [circuit …]`: what each world is MADE of as numbers (every object, its vertices, triangles,
  copies, place), compared with `tools/fingerprints/<id>.json`. The same fingerprint means the same world was built, which is
  what a refactor of scenery code must give. `--save` after a change that was MEANT to alter it. Shaders, material colours
  and anything that moves are not in it; nor is the audio.
- `dead-code.mjs [path filter]`: functions no circuit ran in a short race (`dist/dead-code.txt`). Suspects, not a verdict.

### Driving tests
THE RULE: `sim-test` says a road can be driven; `lap-test` says the game survives it being driven. After a change to a show,
to a route, or to anything `Game.frame` runs: both.
- `sim-test.mjs <id>`: no browser. An autopilot (`src/game/Driver.js`) drives the real physics: the middle, boosting, each
  lane, weaving, then one lap by every side road (it drives the middle of a side road when a lane carries it into one). All
  must PASS. A circuit is not done until they do. It prints the seconds by each route against the circuit.
- `lap-test.mjs <track> [plan …]`: the same laps in the game itself with everything running but the picture: a real race, the
  rivals, the shows and what they fire, the sound, the HUD, the camera. Frames are stepped as fast as the machine goes, so a
  race takes seconds. Plans: all if none named, or any of `centre boost left right weave "route:<name>"`. A plan FAILS if
  anything throws (said with file and line), if the race is not finished, or if its side road was not taken. A car LOST on the
  way is said and is not a failure. It also prints script milliseconds a frame (not comparable while other jobs run). It
  exists because a show threw the moment a car left a ramp and no test had done that with the shows running; the owner:
  "the driving tests don't run shows .. maybe they should".
- `race-test.mjs <id>`: no browser. Full races against the AI field at each difficulty; balance, flow, which routes rivals took.
- `jump-test.mjs <track> [seconds]`: does any rival move more than 1.6 m sideways in one step (a "teleport" at a side road)?
- `drive-watch.mjs <track> <to sample> [quality]`: the car drives itself with the picture on; reports errors, whether frames
  kept being drawn, and whether the GL context was lost. `hand-drive.mjs <track> <to sample> <runs> [quality]`: the same by
  the keys, badly, with boost, drift and resets.
- `show-stress.mjs <track> <from> <to|lap> [passes]`: the shows of a stretch run many times over with the real audio,
  looking for anything that throws or any sound asked for with a number that is not a number.
- `profile-lap.mjs <track> <from sample|finish> [frames]`: the browser's profiler over a stretch driven as `lap-test` drives
  it; the functions that took the most, with file and line. `script-series.mjs <track>`: script cost a frame through a whole
  race, 600 frames at a time (does a frame get dearer as the race goes on?).

### When the game throws: the red box
- The game guards every frame (`Game.frame`, `_fault`): the picture goes on and a red box names what threw, where in the
  frame, the build's name and the first places in the code. A screenshot of the box is enough. His report from Firefox:
  "happened again at the exact same spot", with the box reading `world: can't access lexical declaration 'E' before
  initialization ×360   at 6050:58196  6230:1242  5812:18488`.
- `where.mjs <build> <line>:<col> …`: which source line a position in the box is (from `maps/`). With no positions it lists
  the builds whose maps are kept.
- `tdz.mjs <file.js> …`: names used before the line that makes them. That fault throws only the first time a function is
  called that early, which is why it sat unseen until a car left that ramp.
- `fault-test.mjs [track]`: makes the sound, then a scenery event, then the world throw mid-race; is the picture still
  changing and what does the box say (`dist/fault.png`).
- `context-loss.mjs <track> [quality]`: takes the GL context away for a second and gives it back (`dist/context.png`).
- `quality-flip.mjs [track] [sample]`: High, then Medium, then High again: does everything look as it did? From his report
  "switch it to medium manually, then back to high.. the road texture breaks".

### Menu, flow and platform tests (pass or fail)
- `cup-test.mjs [cup id]`: plays every menu and a whole cup, fast-forwarding each race; checks for leaks. `cupwarm-test.mjs`:
  choosing a cup (loading screen, its own circuit behind it, other worlds wait). `cupback-test.mjs`: going back into a cup
  must show NO loading screen. `course-test.mjs`: the course select grid. `esc-test.mjs`: Escape at the finish and on the
  standings must not lose the score screen. `menu-test.mjs`: hover-only highlight with a mouse, moving selection with keys.
  `arrows-test.mjs`: the two arrows of every option never move. `click-test.mjs`: real clicks on arrows and sliders.
  `bind-test.mjs`: rebinding, conflicts, restore. `migrate-test.mjs`: an old save. `menucar-check.mjs`: the main menu's car
  level with the camera button for every design.
- `audio-test.mjs [Key|click] [hash] [seconds] [stall ms] [early]`: the level of the first seconds of sound after the start
  key, measured on the audio thread (a worklet). It measures; it does not hear.
- `jobs-test.mjs`: are there worker threads, and does each job match the main thread bit for bit? `props-test.mjs [circuit …]`:
  every prop made on a worker against the same prop made on the page. `normals-test.mjs`: the sliced vertex normals against
  three's own. `sandbox-test.mjs`: the game in a sandboxed frame, as a hosted page runs it: do the workers start?
- `firefox-test.mjs [q]`: a stock Firefox driven over WebDriver BiDi (does it start, do the workers start, what does the
  graphics side offer, how do the menu, a cup and a second visit to that cup go):
  `LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a -s '-screen 0 1280x800x24' node tools/firefox-test.mjs`. Firefox is NOT in the
  workspace by default. On 9 December it was run with Firefox 162 installed from conda-forge
  (`micromamba create -p /opt/ff/env -c conda-forge firefox`; `FIREFOX=/path` for another), under Xvfb with software
  graphics, in a window because its headless mode has no driver to draw 3D with. A software Firefox is not his Firefox on his
  card. For any fault he reports, read `firefox.md` first.

### Audits: one kind of fault across a whole circuit
- `full-audit.mjs <track> [step] [top] [min]`: what stands in the road, the whole lap AND every route. Rays are dropped on to
  the driving surface kerb to kerb (and round a pipe's wall); it meets faces, so a big flat thing lying across the road is
  found. Use this, not `clip-audit`, before calling a circuit clear. It does not count a mesh marked `userData.light` (beams
  and pools of light were once listed as hundreds of things in the road). WHAT IT FOUND ON EVERY CIRCUIT THAT VERTEX AUDITS
  HAD MISSED: things sized for the old 18 m road, a level sheet lying over the low side of a banked road, rock laid along the
  road's path where it rolls on to a wall, and a part turned by a left-handed rotation.
  `ray-audit.mjs <track> <u0> <u1> [step] [margin] [up]`: the same for a stretch of the circuit only (with `up`: what hangs
  over a run of bumps). `clip-audit.mjs <track,track…> [quality]`: every VERTEX of every prop against the driving envelope
  (road to 4 m above it); it misses big flat props whose corners are outside.
- `float-audit.mjs <track> [quiet]`: is anything touching nothing? The rule: every solid thing touches the ground, water, a
  road, a building, or another prop that touches something, its own surface flush within about 0.4 m. The one way out is a
  reason that can be SEEN: a prop meant to be in the air says why (`air:` in its definition, or the world's `airWhy`) and
  must move; things a show moves are listed for a person. HOW: every prop instance and one-off mesh is sampled all over its
  surface into 0.3 m boxes; two things with samples in the same or neighbouring boxes touch, and so does a sample at or
  under the ground, in a road's slab or in the water; what is joined to the world through no chain of touching is listed.
  Every LOD's NEAR level counts as there wherever the camera is (17 December: before, the hillskin's hidden near level made a
  thousand Rapids tufts look afloat).
  It asks a world for its built rock walls as ground (`_hAt`), and a world in space says so (`this.space`). About 3.5
  minutes a circuit when written. `float-band.mjs` is the same audit on one strip of the world
  (`BN=4 BI=0 node tools/float-band.mjs <track>`, then `BI=1`, 2, 3), because the whole audit no longer fits in memory on
  the big circuits; its first lines still carry `float-audit`'s name.
- `bury-audit.mjs <track> [least fraction, 0.5 unless given]`: what has been put INSIDE the rock or the ground: how much of
  each placed prop, by its corners, is under the ground (the land and whatever else the world says is ground) or inside one of
  the big rocks standing on it. Rocks and plants are not listed. Printed by kind with the worst few, where they are and the
  nearest road sample. From his words: "review and audit for poorly placed props like buildings almost entirely inside rock
  and barely visible".
- `clash-audit.mjs <track> …`: what stood inside what when the world was built (`Scatter.declash`); LOOK lines are for a person.
- `motion-audit.mjs <track> [seconds]`: what MOVES, followed through time with the shows going off: is any of it under the
  ground, in the driving space, inside something still, or inside something else that moves? Written for "recheck positioning
  of everything especially if it is in motion for collisions and poor overlaps that are not intended".
- `sky-audit.mjs <track> "prop:radius,…"`: things that go UP from where they stand, with a road over them: each instance of
  the named props with road above it within its radius. Written after "this rocket is positioned to launch up THROUGH the
  road, makes no sense logically, always consider narritives when choosing prop placements". The placing side of the same
  question is in the engine: `Occupancy.skyGap` and `roadOver`, and `_strewSteps(…, { sky: r })` (`../04-engine.md`, 6.4).
- `terrain-audit.mjs [track,…] [quality]`: does the ground poke through the road?
- `inside-out.mjs [circuit …]`: FACES THE WRONG WAY: closed shells whose faces look inward, and triangles lit from the wrong
  side. A part added with one scale negative is the usual cause. From "we need to ensure there is no mistakes like faces the
  wrong way and seeing xray through objects". What it has found: the tube builder (`tubeGeo`) once wound every tube inward
  (by the notes), and mirrored parts such as Frostbite's trestle braces; `Geo.add` now turns a mirrored part's triangles
  back itself (in the code).
- `see-through-audit.mjs <track> ray|scan|ring|roads ...`: CAN ANYTHING BE SEEN THROUGH? Nothing is rendered: rays are cast
  against the triangles the page holds. `ray "cam:look" "px,py"` names every surface under a pixel in order, with the side struck
  and how its material draws (side, depth write and test, transparent, renderOrder): the first thing to run when he says he can
  see through something. `ring "x,y,z"` and `roads "x,y,z"` count, from 120 cameras round a place and from the driver's eye on
  every road within 450 m, the rays that go through the back of a one-sided surface, meet a sheet from below, or see something
  with a solid surface over it. Plain meshes only. The page part (`see-through-audit.page.js`, `window.__xr`) runs in his
  Chrome too. It found the Deeps' volcano: "it is seen from the other side, so it must be two-sided" had been wrong.
- `zfight.mjs [circuit …]`: FACES FIGHTING: two faces of a prop in the same plane over the same ground. From "a house had some
  overlapping bits that seemed to have the tris fighting and flickering.. you need to try to ensure we don't have issues like
  that". The cure is in the model: sink one part into the other, or stand it at least 3 cm proud.
- `prop-census.mjs <track> [quality]`: every prop measured (how many, how big, triangles, colours, parts, what moves it, how
  near the road), sorted by seen times rough: `review/props-<track>.json`. `prop-sheet.mjs <track> [from] [count] [quality]`:
  every prop by itself on contact sheets, forty to a sheet (`review/sheet-<track>-<n>.jpg`); `ONLY=a,b` for named ones,
  `MOTION=1` each four times 0.9 s apart, `FAR=1` near and far versions side by side.
- `decal-audit.mjs <track> [rows]`: where models spend triangles on what a texture or a decal could draw
  (`review/decal-<track>.txt`). A class is a question, not a verdict.
- `taper.mjs`: does Frostbite's avalanche let go before the chute ends? `flow-notes.mjs <circuit …>`: no browser; how a lap
  flows as numbers (quiet stretches, long arcs, hard moments), for a person to turn into notes.

### Looking: stills in the cloud (all to `dist/`, most to `dist/tour.png`)
- `cam.mjs <track> "cx,cy,cz:tx,ty,tz" … [low|medium|high]`: stills from absolute cameras. The everyday one.
- `look-at.mjs <track> "x,y,z[,dist]" … [quality]`: a still of a PLACE in world coordinates, as the audits print them.
- `free-shot.mjs <track> "j:dx,dy,dz[:lx,ly,lz]" … [q]`: the camera at road sample j plus an offset (`r:` prefix: right, up,
  forward of the road). TRAPS: the look target must be world offsets, `@n` or `@n+a,h`; an `r…` look gives a blank frame; the
  quality must be the last argument. `BIG=1` gives 1280x720 (here and in `beast-shot`).
- `freecam-shot.mjs <track> "x,y,z,yaw,pitch" …`: through the player's own free camera.
- `tour.mjs <track> <s1,s2,…> [quality] [drone|high|fp] [out]`: a contact sheet from the seat at metres round the lap;
  `name:s` puts the car on a route. TRAP: an s that falls in a JUMP GAP puts the car in mid-air, and every later frame of
  that sheet is black: leave the gaps out, and start a new sheet every 36 frames or so. `TOD=noon|dusk` in the environment
  holds a sky here and in `free-shot`, `route-shot`, `show-shot` and `sky-shot`.
  `drive.sh <track> <quality> s1 s2 …` and `views.sh <track> <quality> "x y z lx ly lz [fov]"`:
  older in-car and free stills with a montage (`montage.py`). `shot.mjs "<hash>" out.png [wait] [w] [h]`: one screenshot.
- `show-shot.mjs <track> <s> [frames] [ms] [speed] [fp|chase]`: a strip of stills as the car drives on: for set pieces.
- `route-shot.mjs <track> <route> <j,j,…> [height] [quality]`: along a route. `high-shot.mjs <track> [min gap]`: where the
  road is carried high, seen from beside it. `shore-shot.mjs`, `shore-find.mjs <circuit> [n]`: where land meets a liquid.
  `swell-shot.mjs`, `react-shot.mjs`: travelling waves, and what a wave does to a thing standing in water.
  `wake-shot.mjs <track> [seconds] [s]`: is there a wake (`LOW=1`, `PARK=1`).
- `prop-shot.mjs <track> <prop> [dist] [count]`: instances of one prop in place. `beast-shot.mjs <track> [shots] [gap ms]
  [which]`: an animated creature at moments of its cycle (it runs at Medium, `Q=`, so the simulation advances between
  frames). `mover-shot.mjs <circuit> <prop> "ox,oy,oz[,lx,ly,lz]" …`: a moving
  thing, each view three times a second apart (`dist/mover.png`). `titan-shot.mjs`: the Cinderback held in a pose.
  `puff-shot.mjs`: the show effects' cloud shapes.
- `chase-shot.mjs <track> <prop> [dist]`: as it stands in `tools/` today it is a still of a MOVING PROP from behind
  (`dist/chase.png`). `tools/README.md` and older notes describe the earlier script of that name (the player's car from
  behind): that one is gone.
- Menus: `ui-shot.mjs` (screens round a race), `menu-shot.mjs`, `garage-shot.mjs`, `cup-shot.mjs`, `cup2-shot.mjs`,
  `standings-shot.mjs`, `cars-shot.mjs` (the four cars to `dist/cars.png`), `font-shot.mjs` (menus with the real web fonts
  injected), `device-shot.mjs [device …]` (EVERY MENU ON A PHONE AND A TABLET, photographed to `review/menus-<device>.jpg` and
  measured: anything off the edge, under 40 px, or within 4 px of its neighbour).
- Sky: `sky-shot.mjs <track> "<az>,<el>[,<fov>[,<+seconds>]]"`, `sky-cost.mjs` (only the RATIO means anything in software),
  `cloud-cover.mjs [presets] [quality]` (how much sky the clouds cover and how much of each planet they leave clear: it
  draws the cloud pass alone for every sky that has clouds, a dozen times across a long drift. The figures in the notes,
  17 to 34 % of the sky on average and 42 to 97 % of the planet clear, are from a run of 13 December; not run since).
- `eval.mjs <track> "<js>" [q]`: run an expression in the page once a circuit is up. In a test page: `window.__game`,
  `__ready`, `__cam = {pos, look, fov}`, `__debugInfo()`, `__game.debugTeleport(s, speed, a, route)`, `debugFinish(pos)`;
  address hash `#track=<id>&q=<quality>&autostart=race|timeattack|cup&auto=1&nodr` (also `tod=`, `sky=<size>x<steps>`, `fps`).

### The road itself
- NO BROWSER: `export-track.mjs <id>` (closure, clearance, feature table, each route's length and fit), `closure.mjs
  <track…>`, `flex.mjs <id…>` (lap length, solved flex straights, residuals), `feat.mjs <circuit…>` (features with where each
  starts and ends), `marks.mjs <id> <from> <to>` (one mark seen from another), `prof.mjs <track> <name> [reach]` (road height
  and half-width either side of a part: a PROFILE of the road, not a profiler).
- `plan2.mjs <id>`: no browser. A circuit and all its routes in plan with heights and every crossing (`dist/plan2.png`, drawn
  by `plan2.py`). Run it after each try when closing a layout.
- IN THE PAGE: `plan-shot.mjs id …` and `open-shot.mjs id …` (plan and height of closed layouts, and of layouts before
  closure), `route-gap.mjs <track> <route>` (negative gap: the roads overlap), `near.mjs <track> <sample> [radius]` (what
  stands near a place), `prop-near.mjs <track> <prop>`, `under-props.mjs <track> <route> [y0] [y1]` (what stands or floats in
  a route's space).

### Measuring cost
- A frame: `frame-cost.mjs [q] [track …]` (draw calls, triangles, what is held, from fixed viewpoints), `where-cost.mjs
  <circuit> <s> [q]` (by kind of thing: each hidden in turn), `prop-cost.mjs <track> <s> [q]` (exactly which props and how
  many triangles), `tri-audit.mjs <track> <s,…> [q] [top]`, `tri-budget.mjs [q]`, `compare.mjs a.html b.html`, `fx-debug.mjs
  <circuit> <s> [wait]` (the screen effects' own numbers).
- Loading and the menu: `boot-time.mjs`, `boot-phases.mjs [track] [q]`, `prepare-cost.mjs [circuit] [q]` (where preparing a
  circuit spends its time, and every single step over 5 ms: a step cannot be interrupted, so a long one is a dropped frame),
  `warm-cost.mjs [q] [limit ms] [why [function]]` (every step of the background preparation that takes too long; with `why`
  the profiler runs and it wants the unminified `dist/dev.html`; `alloc` or `survive` in place of `why` say where the
  memory was asked for), `warm-steady.mjs` (the same three times over, the middle result: the figure to act on, because one
  run on two cores shows the machine's own pauses), `gc-trace.mjs [q]` (the garbage collector's pauses), `cup-shot.mjs` (the
  cup screen's previews and the cost of each stage). These are the tools that time preparation now; an old note about a
  cup-preview timing tool and the Outlands worlds is void.
- In the cloud only counts and ratios mean anything. Frame TIMES are taken on his card (`review-on-his-card.md`). What was
  measured and what it showed is in `performance.md`.

### Sound (nothing here hears)
`lava-takes.mjs [dir]` (what is in each lava take; with a directory, WAVs to listen to: the quickest way for him to judge a
change), `lava-heard.mjs <track> <from> <secs>` (every lava sound asked for, metres away and volume), `lava-level.mjs [track]`
or `<track> <from> <secs>` (how loud beside the driving), `lava-sound-test.mjs <track> <from> <secs>` (asked for against
played), `audio-test.mjs` (above). See `ui-hud-audio.md`.

### Looking on the owner's own graphics card, and helpers
`review-on-his-card.md`: `window.__review` (stills, sheets, true frame times, one feature on and off in the same page, the
far-flicker measure), the card profiler (`__gpuBy`, `__abPerf`, `__cardTable`), and how helpers and their tabs are run.

### Data kept beside the tools
`check-known.json` (road-audit findings that are BY DESIGN, by circuit, with why; `_open` for known defects not fixed yet,
printed without failing; it is empty today), `fingerprints/<id>.json` (eight), `thumbs.json`, `maps/` (the last dozen builds),
`review/` (what the audits and sheets wrote: census, decal, float, motion, lap and menu files; helpers' progress logs),
`attic/` (retired circuits, tools and models, at their old paths).

### Traps and lessons
- `sim-test` and `race-test` drive without the shows; `check quick` loads and looks at a frame. Only `lap-test`, `drive-watch`
  and `show-stress` take a car through a set piece with it running.
- A tool that judges by the road's nearness must look as far as the widest road is wide (a 104 m market was reported as
  standing on nothing when the float check looked 24 m).
- `zfight` measures one face's middle against the other's plane (comparing two planes' distances from the origin called
  faces a hair out of parallel "fighting").
- WHEN HE POINTS AT A PLACE IN A PICTURE, find that place in the world with the camera before changing anything, and show him
  a still from his own angle. Guessed wrong twice on Starfall ("the wall" he meant was a tower on the pit apron, and a ship
  was parked inside it) and once on the Deeps (a rock outcrop built on the wrong wall of the canyon).
- TO JUDGE WHAT A DRIVER SEES, USE THE GAME'S OWN CAMERAS: the seat and chase views along the whole approach, never one
  hand-placed still. Starfall's parked ships' ramps were reported hidden from the car from one low still; they are visible,
  and he had to correct it.
- WHEN A CHANGE TOUCHES A PLACE, LOAD THE PLACE AND TAKE THE STILL. His words when the assistant said it had not looked: "like,
  you could? would be easy for you". And test the thing the change touches: the options build was tried at each render scale
  and never at another quality level, and shipped a fault on changing level.
- AFTER ANY CHANGE TO A SHOW, `show-stress <track> 0 lap` is the test. One lesson from it: `due(q, key, …)` in `ShowTools.js`
  keeps its counter ON the object under `key`, and a key of `'m'` once overwrote a spout's own mesh and threw only when the
  set piece woke.
- A SHOW MAY NOT RE-ARM WHEN THE CAR IS TELEPORTED BACK INTO IT. Frostbite's avalanche arms again only when the car is more
  than 60 samples before the chute, or the show has slept: put back in the chute while the last slide is still finishing,
  there is no avalanche. Start from 1950 m and wait for the last one to end (`../circuits/frostbite.md`).
- A new prop's NAME decides how the clash step ranks it (`world/Declash.js`): a stand named with "berg" was treated as rock.
- A LINE ACROSS THE ROAD in a review still is the expansion joint painted into the road texture (three to a tile,
  `render/RoadPaint.js`): deliberate. A grey or white frame in a still taken at a boost pad or a launch is the pad's flash,
  which the stills camera inherits (it was once taken for smoke on the Deeps, and for a fault over Rapids' gorge).
- A screen effect is proved the cause by drawing the same frame with it on and off and differencing the two; a first-time
  hitch by reading `renderer.info` before and after. Something sized in pixels is tested at his window size (2488x1330) and
  at 200 % render scale.
- Black pixels with a glow halo on his card are a not-a-number in a shader; the cloud's renderer never shows them.

### Not verified, and owed
- THE FLOAT AUDIT WAS CLEAN ON ALL EIGHT on 12 and 13 December, before the review rounds on his card: solstice and deeps
  in four strips, cinder in strips, frostbite, starfall, dreadnought, wake in four and rapids in eight (the strip of Rapids
  that had crashed was run after that day's publish: clean, its only finding a put-away pool of unnamed meshes at the
  origin). An older line in the notes, that Rapids' strip was still to run, is overtaken. IT HAS NOT BEEN RUN SINCE rounds
  12 to 17 changed and added props.
- `check full` passed on all eight on 8 December, with the by-design entries above. A later note said it failed on frostbite
  and solstice on road-audit findings that wanted a decision (`../../AUDIT.md`); `check-known.json` has by-design entries
  for both now (the road passing over itself). Whether those are the same findings, and whether `check full` passes on
  every circuit today, is not verified: no note records it run since rounds 12 to 17.
- Whether the base world `Narrows.js` still carries build steps of its own that no circuit runs (an old note says its
  district steps are run by nothing; the file still defines them): `node tools/dead-code.mjs` would say. Not run.
- A `tdz.mjs` run over all of `src/` on 11 December found one fault in the open (the Blowhole's `jet`, since cured). Not run
  since.
- `__review.flicker` as a measure (`review-on-his-card.md`). `firefox-test` in this workspace (no Firefox installed).
- Nothing in the cloud shows motion, sound as he hears it, or frame times.

### The assistant's list, NOT his tasks
- Regenerate `tools/README.md` (35 scripts missing; `chase-shot`'s line is of a script that is gone; its opening line says all
  but the build need a built page, which is not so of the no-browser road tools). Fix or retire the first lines of
  `float-band.mjs`, `chase-shot.mjs` and `mover-shot.mjs` (they name other scripts or paths).
- Bring `../../README.md` (the project folder's) up to date. STALE IN IT, each checked against the code on 15 December:
  it says twelve circuits in three cups (Crossroads, Outlands, Frontier) and that Outlands is kept as it was (eight
  circuits, two cups; the Outlands circuits are deleted); Solstice's look as golden hour (it is always played at
  nightfall); its Layout list (no `src/jobs`, kits, shows, `ShowTools.js`; it gives `themes.js` the worlds' sky, ground and
  districts, which are in each world's `WORLD` now); `src/world/Shows.js` as holding the four Crossroads set pieces and
  their particle system (eight shows, one file each; `Shows.js` is the runner; particles are `ShowTools.js`);
  `tools/lake-check.mjs` (retired; `flex.mjs` prints the flex); the old ids on its `export-track` line; its Quality tiers
  paragraph (stepping down is an option now, and a level no longer sizes the picture); steps 3 and 4 of adding a circuit
  or a cup (no entry in `themes.js` or `TRACKS` is written by hand; a cup is an entry in `track/cups.js` with any number
  of rounds); and its list of checks has none of `lap-test`, `cam`, `show-stress`, `where`, `tdz` or the audits written
  since 9 December.
- `sim-test.mjs` takes its respawn floor from a table keyed by the old world names (`narrows`, `monsoon`, `leviathan`), so the
  four Frontier circuits fall through to its default. Seen while reading; not checked whether it matters.
- `issues/r17-review.md` is named in the old notes as holding the next round's lists ("READ ITS W-LISTS"). It is in his
  folder, not in this workspace: not read for this file.
