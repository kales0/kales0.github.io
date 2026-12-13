# Solstice Rush: code audit, 8 December 2026

What this is: a review of the whole codebase for where it will hurt as the game grows from 8 circuits to many more.
Everything in "Measured" was measured, not estimated. Headless numbers come from a software renderer, so the absolute
times are slower than a real machine; the proportions are what matter.

## The short answer on load times

Yes, they would have got very long, and for one specific reason: at first boot the game built **every other world once**,
behind the first loading screen, to hand its shaders to the graphics driver. That was 10 of the 16 seconds of the first
load, and it grew by more than a second for each circuit added. That is fixed in this pass (finding 1). What is left is
the cost of building the one circuit you chose, which does not grow with the number of circuits.

## Measured

| | before | after this pass |
|---|---|---|
| First load (headless, low quality) | 15.8 s | 6.3 s |
| ...of which scales with the number of worlds | 10.0 s | 0 |
| Switching circuit | 4 to 7 s | unchanged |
| Jade Rapids, triangles per frame | 6.69 million | 3.70 million |
| Jade Rapids, draw calls per frame | 372 | 543 |
| Cinder Crown, triangles / draws | 2.21 M / 420 | 2.03 M / 409 |
| Solstice, triangles / draws | 1.11 M / 253 | 1.08 M / 253 |

- Codebase: 72 source files, 19,300 lines. 73 scripts in `tools/`.
- No leak when switching circuits: six switches (rapids, wake, cinder and back) returned to the same counts every time
  (geometries 146 on rapids, textures 38, shader programs 118).
- Per frame, every circuit: 250 to 550 draw calls, about 100 materials, about 125 shader programs. These are fine.
- No frame-rate-dependent constants were found in the game code (the wake rework removed the last ones).

## Findings, most important first

### 1. First load grew with every world. FIXED
`Game._warmWorlds` built all the other worlds at boot. It is now `_warmWorld` + `_bgWarmStep`: the same work, done a
slice a frame in the menu after the game is up, giving way to previews and race starts. A world not reached yet is
warmed behind its own loading bar when it is first loaded, as it would be anyway.
Cost: for the first seconds in the menu after a cold start the background scene may hitch slightly while this runs.
`tools/boot-phases.mjs` measures the first load by phase; `tools/bgwarm-test.mjs` checks the background warm finishes.

### 2. Every prop in the world was drawn every frame. PARTLY FIXED
A prop batch was one draw per (district, prop) whatever ground it covered. 924 kapok trees spread over four kilometres
were one object that was never out of view, drawn into the picture and again into every shadow cascade.
Now (`Scatter.buildSteps`, `Scatter.cull`): batches of 60,000 triangles or more are cut into 500 m squares; squares of
small things are not drawn beyond the distance where they are a few pixels high; nothing beyond 1,200 m goes into the
shadow maps. `tools/frame-cost.mjs` measures any circuit from three fixed viewpoints (`nochunk` shows the old way).
Still to do: trees have one level of detail. A kapok is 1,398 triangles at 20 m and at 2 km. Two or three levels of
detail for the big props would roughly halve Jade Rapids again.

### 3. There was no single command that says "nothing is broken". FIXED
`node tools/check.mjs quick` (4 min): build, then every circuit must load with no errors.
`node tools/check.mjs full` (about 40 min, or name circuits): adds the road audit and the driving simulation.
Accepted findings live in `tools/check-known.json`; anything else fails with exit code 1.

### 4. A failed build looked like a working one. FIXED
The build ended in a stack trace with yesterday's `dist/index.html` still in place; twice in one day a stale build was
reviewed as if it were the fix. It now prints the error with file and line, ends in `BUILD FAILED`, removes the old
output and exits 1.

### 5. A world is welded to one layout. NOT STARTED: the biggest structural item
Each scenery class finds its set pieces by name (`this.feature('Veil Wall')`), so a world cannot be reused by a second
layout, and a new circuit means a new subclass. Four of the eight worlds are subclasses of worlds whose own circuits were
deleted (Rapids on Monsoon, Wake on Leviathan, Deeps on Narrows, Dreadnought on Broadside): about 1,500 lines of parent
code that exists only to be inherited, with four theme entries that no circuit uses.
Recommended shape:
- **Biome**: terrain function, palette, prop kit, ambient life, sky. No knowledge of any layout.
- **Set piece**: a module with `match(feature)`, `land()`, `reserve()`, `build()`, `tick()`. `world/VeilMountain.js` is
  already nearly this. A world becomes "this biome + whatever set pieces the layout's features ask for".
- Fold each retired parent into its one child, then lift the shared parts out as biomes.
This is what makes "a lot more levels" cheap. It is a large change and should be done one world at a time, with
`check full` between each.

### 6. Water is four materials and one-off rules. NOT STARTED
`waterMaterial`, `fallMaterial`, `plungeMaterial`, `shoreMaterial`, plus a `_waters` list for lighting. The rule
"anything in water has white round it" is generic code now (`SceneryBase._contactFoam`) but only Jade Rapids says where
its water is. Recommended: a small registry of water bodies per world (surface height, flow, extent). Shore foam,
contact foam, wakes, splashes and the water sound would all read from it, and every world with water would get them.

### 7. `Game.js` does nine jobs in 1,040 lines. NOT STARTED
Boot and loading, background warm, circuit previews, race flow, cup flow, wake stamping, free camera, the frame-rate
overlay, and the glue between input, audio and UI. Suggested split, in order of safety: `FreeCamera`, `DebugOverlay`,
`WakeSystem` (belongs with the water), `Loader` (load, warm, precompile, preview), `CupFlow`.

### 8. The code is written in very long lines. NOT STARTED
1,192 lines are over 200 characters and 49 are over 400. Both build breaks this week were a comment added inside a
one-line statement swallowing the rest of it. Recommended: run a formatter over everything once, at about 160 columns,
as a single mechanical change when nothing else is in flight, then keep it.

### 9. `tools/` has 73 scripts and about a third are one-offs. NOT STARTED
Five still name retired circuits. Recommended: a table in the README of the dozen that matter, and an `archive/`
folder for the rest.

### 10. Failures are sometimes swallowed. PARTLY COVERED
16 empty `catch` blocks. A scenery step that cannot find its feature is skipped with a console warning, by design, so a
new circuit can borrow a world. `check.mjs` should also fail on skipped steps unless the circuit declares them.

### 11. Smaller things
- Save data is migrated inline in `Game._migrateRecords` with no version number. Add one before the next format change.
- Everything is generated at load (no downloaded assets), so load time is CPU time. If a single circuit's build grows
  past a few seconds on your machine, the next step is generating terrain in a worker thread.
- There are no golden screenshots. `tools/freecam-shot.mjs` makes fixed viewpoints easy; a set per circuit compared
  after each change would catch visual regressions that the current checks cannot.
- `Shows.js` allocates vectors in handlers (28 sites). Mostly set-up code; low priority.

## Suggested order from here
1. Levels of detail for the big props (finishes finding 2).
2. Water body registry, then shore and contact foam on every world with water (finding 6).
3. Set pieces as modules, one world at a time, starting with Jade Rapids since the Veil is already close (finding 5).
4. Split `Game.js` (finding 7), then format the codebase (finding 8).
5. Golden screenshots and skipped-step reporting in `check.mjs` (findings 10, 11).

## Progress, later on 8 December

| Finding | State |
|---|---|
| 2. Props drawn every frame | Far versions added for heavy props. Jade Rapids 3.70 M → 2.79 M triangles a frame (it was 6.69 M); the other circuits have no prop heavy enough to gain. Not the halving predicted: trees within 350 m stay full. |
| 5. A world is welded to one layout | Half done. Worlds, kits and shows are files the build finds; deleting a circuit takes them with it (`tools/retire.mjs`); the dead methods of the four inherited worlds are gone. NOT done: a scenery class still finds its set pieces by feature name, so two layouts cannot yet share one world's scenery fully. |
| 6. Water is one-off rules | Liquid registry in place (`SceneryBase.liquids`), used by the lava shores and the travelling swell. Sea surf written but off. Contact foam still asks the old `waterAt`. |
| 7. `Game.js` does nine jobs | Not started. |
| 8. Long lines | Not started. |
| new | `fingerprint.mjs` (did a refactor change any world?) and `dead-code.mjs` (what never runs?). 371 of 1,783 named functions did not run in a short race on every circuit; most are menus, podium and late-race code, so it is a list of suspects. |
| new | `check full solstice` fails on findings that are in the published build from before this work (stalls and fountains standing in the road at 3615 to 3864, a mesh at 2949). They need a decision: accept them in `check-known.json` or move them. |

## Progress, night of 8 December

| Finding | State |
|---|---|
| 1. Load times | Other circuits are prepared behind the menu again, on worker threads and in slices: longest single step 24 ms (was 370). Only in browsers that can compile shaders in the background; Firefox prepares behind loading screens. |
| 7. `Game.js` does nine jobs | Done: 437 lines, the rest in `src/game/` by job. |
| 8. Long lines | Done: formatted with Prettier, 95 lines over 200 characters (was 1,227). |
| 3. One command that says nothing is broken | `check full` passes on all circuits it is run on; by-design findings recorded, no open defects. |
| 5. A world welded to one layout | Unchanged since the afternoon: files are discovered and removable, but scenery still finds set pieces by feature name. |
| 6. Water | Unchanged: sea surf at island shores is written and off; waves are on the open sea only. |
| 9. Tools | Not started: 80-odd scripts, some for one-off jobs. |

## Progress, 9 December

| Finding | State |
|---|---|
| 1. Load times: the menu must not stutter while other circuits are prepared | Longest single step, middle of three runs on the test machine (2 cores, software graphics): **13 ms, and that one is the garbage collector** during the road mesh (it was 24 ms of the game's own work). Then the weir 11, prop clean-up 9, the spouts 8, nothing else over 7. A slice is now 1.5 ms and the menu gives preparation a quarter of a frame, whatever the screen's rate. Laying a road out and finding props inside props are on worker threads; `roadNear` and the river look-up no longer go through everything; 1,850 time checks, put in by a tool, on one shared clock (`core/Slice.js`). First load is unchanged (Jade Rapids 5.0 s before, 5.2 s after; Starfall 3.0 s both). |
| still long | 1. One prop's geometry, made the first time it is used: 5 to 10 ms for the biggest (a getter cannot wait for a worker). The fix is to move each world's prop definitions out of its scenery file so a worker can import them, as the kits already are. 2. Single calls into three.js on a large mesh: `toNonIndexed`, an instanced mesh's bounds, bounding boxes. `computeVertexNormals` is done (`world/NormalsSteps.js`). 3. Garbage: builders fill plain arrays with `push` and make a vector per vertex; on a machine with cores to spare the collector runs alongside, here it stops the page. |
| 9. Tools | `add-yields.py` replaced by `auto-yield.mjs`; `warm-cost.mjs why` (profiler), `warm-steady.mjs`, `normals-test.mjs` added. The 80-odd scripts are still not tidied. |


## Progress, 9 December (second pass)

| Finding | State |
|---|---|
| 1. Menu stutter while other circuits are prepared | Finished build, middle of three runs on the test machine: **5 kinds of step over 6 ms. The longest, 11 ms, is the garbage collector while the land is made; the longest that is the game's own code is 9 ms** (road mesh), then 7 (shores, a show, the mountain). First pass today: 11 kinds, 13 ms; before today: 24 ms. One session's runs differ from another's by about 3 ms on this machine. Prop shapes are made on worker threads; 159 more loops are sliced; the road's strips and the instanced batches' bounds are steps. What is left is the collector: builders fill plain arrays with `push` and make short-lived vectors, 3.6 GB asked for while preparing seven circuits (`warm-cost.mjs … alloc` says by whom). |
| Sea surf at island shores | On. |
| Waves on the Veil lake | On. |
| Set pieces found by feature name | Done: every lookup goes through the layout's anchors. |
| 9. Tools | Sorted and indexed (`tools/README.md`); ten one-offs shelved. |
| Firefox | Not tested: cannot be installed in the workspace. |


## Progress, 9 December (third pass)

| Was not done | Now |
|---|---|
| The garbage collector's pauses | Measured on the page's own thread while seven circuits are prepared (`tools/gc-trace.mjs`; the worker threads' pauses hold nothing up and are counted apart). Minor collections: 117, 265 ms in all → 99, 191 ms in all, the longest about 10 ms both before and after. Full collections: one per circuit, 8 to 18 ms here, before and after: more than half of each is the freeing of the previous circuit's geometry buffers once its shaders have been warmed and it is let go. That one pause per circuit is what is left, and it is why `_land terrain` or `road: mesh` still shows 9 to 11 ms as its longest step. What was done: the road's vertex lists (half of everything that outlived a minor collection), island triangles and shore bands are typed arrays that grow (`render/Grow.js`); memory outliving a minor collection fell from 308 MB to under 180 MB. |
| Firefox | Tested in Firefox 162: starts, no errors, worker threads run, nothing is prepared behind its menu, cups load and re-open without a second loading screen. |
| Workers on a hosted page | Tested in a sandboxed frame without an origin (`tools/sandbox-test.mjs`); F3 on the live page shows the thread count. |
| Going back into a cup loaded again | Fixed: worlds are put aside, not freed. |
| Grand Prix screens had no pictures | They use the circuits' pictures. |

## Obsidian Deeps, rebuilt (9 December 2026)

The owner's ten points and the ones he added while watching the plans, against what is in the game. Detail: HANDOFF.md 4o.

| Asked for | What there is |
|---|---|
| Far more bendy, banks, weaving, never too tight | Spitfire Coils (seven banked bends, R150 to R175), the Weave, the Firefall (105°, banked 26°), Smelter's Elbow (banked 34°), the Sidewinder (four bends of R230 to R280). No bend under R150. |
| Three branching paths that reconverge, of different lengths, one of them best, organic | The Trident: the Gorge / the Cut (145 m shorter, 1.6 s quicker, narrow, no rails on the lake) / the High Road (210 m longer, strips all the way). Each has a canyon of its own. |
| A jump with three landings side by side at different heights, then three roads that go their own ways for a long time | Broken Span: the Whorl (9 m up, round a rock stack and over everything), the Sidewinder, the Undertow (9 m down, under everything, 2 s quicker). 2.7 km before they meet. They cross each other five times, 20 to 33 m apart. |
| A cramped market in the wide part, much wider, several ways through, a ramp to the roofs, roofs fastest and easy to fall off | The Bazaar: 104 m wide, 560 m long, four terraces, five streets, the Rooftops (8.6 m wide, no rails, 1 s quicker). |
| Colourful, alien, not goofy; trim and fine detail; smoke, flickering lights and signs, purple vines | Round-ended terraces with domes, arched doors, shuttered counters with shelves, round windows, pilasters, beam ends, upper windows, shades, signs that stutter, lantern brackets, chimneys that smoke, stalls that steam, the creeper, planters, wind towers, tanks, dishes; sleds parked and sleds flying. |
| Lava falls; spouts throwing fire boulders | About 45 falls (each led out past its ledges on a chute), the Firefall's 200 m sheet, the Kings; vents in the river that throw four boulders each clean over the road. |
| More WOW, things that happen as you come | The Kings, the vents, the pour at the Elbow, Broken Span coming down ahead of you, the sleds, fire at the foot of every fall. |
| No upside down, no loops, no corkscrews | None. (The Whorl is one flat turn of 360° climbing 22 m: a spiral, which he asked for.) |
| Jumps, over lava, criss-crossing | The Drop, the Cauldron (170 m over the lake, the High Road's 190 m leap crossing above it and the Cut's causeway below), Broken Span (160 m, three landings), the Updraft, the fall off the end of the roofs. |
| Good performance | 0.9 to 1.6 M triangles and 320 to 445 draws a frame on medium, measured here; the old lap was 0.74 to 1.27 M and 185 to 405. Not measured on a graphics card. |

