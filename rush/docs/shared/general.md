# Everything else that is not about one circuit

## Now

Not yet distilled. The notes below were sorted here by a script from the dated log, oldest first; a later note overrides an earlier one. When this subject is next worked on, write what is true now in this section and delete the notes it replaces.

## Notes from the old log

### 2026-12-07-and-before · 4d-4 — the batch after `1796605268-d158`

**All circuits (shared code)**

- `TrackMesh._buildGridPaint()`: paint at the start line on every circuit (chequered band, eight numbered grid boxes at Race.js's own slots, rubber out of each, hatching down both edges, count-down lines before, three chevrons after). Lit paint, vertex RGBA, 3 cm over the road. Skipped where the line is on water or ice.

- Pipes: `TrackMesh._solidHalf()` / `pipeGrid`. In a stretch that closes into a pipe the road keeps its own width (kerb to kerb, on the middle columns of the grid) and the wings that rise from its edges are glass from the first row. The road/glass line runs along a mesh column. It used to be decided per quad (a staircase), the asphalt spread up the wall and stopped, and the belly jumped in width where the pipe closed (the "spikes").

- Routes: `handOver()` in Routes.js + `track.handover` read in TrackMesh. Where a lane begins or ends, the circuit's rail stays full height to the last row and the lane's outer rail carries on as the same wall (it used to melt to a point, with the lane's rail starting abruptly beside it).

- `Scatter.declash()` runs before `buildSteps`: props that stand in each other are removed by rank unless the pair is allowed (`fine(a,b)`); `tools/clash-audit.mjs` prints the result. One-off meshes (the Colossus, the Stalwart, the aqueduct) are not in Scatter: they protect themselves with `occ._mark`, so build them early in `steps()`.

- Spouts (Shows.js): stand on the ground or in a rock pool, solid core, mist at the head. **Lesson:** `due(q, key, …)` keeps its counter ON the object under `key`; a key of `'m'` overwrote the spout's own mesh `q.m` and threw only when the set piece woke (errs.mjs cannot see that: drive past with show-shot).

**Tools**: `prof.mjs <track> <part>` (road height either side of a part), `free-shot.mjs` look target must be `@sample` or world offsets (an `r…` look is not supported and gives a blank frame; quality must be the last argument and one of low|medium|high|ultra).


### 2026-12-07-and-before · 4d-5 — after `1796610676-da50`

- **Spouts stand on a vent**: a mound of stones with a throat, on what a ray straight down actually hits (`seen()` in Shows.js), moved along the bank if a prop is already there (`Scatter.anyNear`). `occ.free` cannot be used beside the road: the road's own reservation covers it.

- **`_strewSteps({ flat })`**: a building needs ground that varies by no more than `flat` under its whole footprint and stands on the lowest of it. The pagoda has a stone footing and is lit on all four sides.

- **The Colossus's tail** leaves the body through the flank where the road is 11 m up and runs back beside the road to the flukes (a loft, with the `colfluke` mover on the end of it).

- Tools: `eval.mjs <track> "<js>"`, `closure.mjs <track>`, `free-shot.mjs` look `@n+a,h` (a metres right of sample n, h up).


### 2026-12-07-and-before · The Outlands Cup is gone

Its four layout files (monsoon, leviathan, narrows, broadside) are deleted and the cup is out of `track/cups.js`; the Frontier Cup is the second Grand Prix. The scenery classes and themes of those names stay: Rapids, Wake, Deeps and Dreadnought extend them. The `outlands` trophy design stays in `render/Trophy.js`, unused, for later.

- F3 (or #fps) shows frames a second at the bottom of the screen.

- Driving wake strengths (cw 0.085 for the tyre lines, 0.097 for the bow wave, which is now laid every 0.6 m of travel) are what the liked build produced at 165 fps, the owner's measured rate.

- On a river, a launcher's full-width runway has no dark mat under it (`addStrip(..., bare)`): chevrons of light on the water.


### 2026-12-08 · 4e · Audit, 8 December 2026 (read `AUDIT.md`)

- `AUDIT.md` holds the measured state of the codebase, the findings in order, and what to do next.

- The build now ends in `BUILD FAILED`, removes `dist/index.html` and exits 1 when it fails.

- New tools: `check.mjs`, `boot-phases.mjs`, `frame-cost.mjs`, `freecam-shot.mjs`.


### 2026-12-08 · 4f · Menus, 8 December 2026

- **The pictures are generated**: `node tools/thumbs.mjs [circuit …]` writes `src/ui/thumbs.js` (448×252 JPEGs, about 25 KB each); `tools/thumbs.json` says where on each circuit the picture is taken (`--try <circuit> 0.05 0.2 …` makes a contact sheet to choose from). **Run it for every new circuit and when a world's look changes**, then build. A circuit without a picture gets a gradient in its colours.

- **Option arrows never move**: a choice row lays every option's label in one cell and shows only the current one, so the value is as wide as its widest option.

- Tests: `cupwarm-test.mjs`, `course-test.mjs`, `arrows-test.mjs`.


### 2026-12-08 · 4g · Deleting things safely, far versions, liquids (8 December 2026)

**Everything that belongs to one circuit is now a file that the build finds, and goes when the file goes.** Nothing lists them.

- The game survives any of these being missing: a circuit with no world is left out; a cup with no circuits is not shown; a missing kit or show is gone without; **a missing prop is a console warning, not a failed load** (`Scatter._batch`). Tested in a scratch copy down to one circuit.


### 2026-12-08 · 4i · Preparing circuits behind the menu, without holding it up (8 December 2026, later)

Background preparation is ON again (`WARM_WHEN_IDLE` in `Game.js`, two milliseconds a frame). What made that possible, and what a new world must do to keep it so:


### 2026-12-09 · 4k · Nothing in a build holds a frame: the shared clock, more jobs, faster look-ups (9 December 2026)

- **`yield* normalsSteps(geo)`** (`world/NormalsSteps.js`) is three's `computeVertexNormals` as a build step, the same in every bit (`tools/normals-test.mjs`): used wherever a build step computed normals for a big mesh in one call.

- **Steps that were one long call are generators now**: every world's `skyLife`, `extrasLife`, `creaturesSetup`, `buildColossus`, the road mesh's pads, noses, grid paint, studs, gates and rail lights, the crowd. `SceneryBase._tolerantSteps` is `_tolerant` for a generator.

- **Measuring**: `tools/warm-cost.mjs [q] [limit] why [function]` runs the browser's profiler over the whole preparation (on `dist/dev.html`: `node tools/build.mjs src/main.js dist/dev.html --dev`) and says, for the worst step of each kind, which functions it was in and the chain of calls; with a function name, that function's busiest source lines. `tools/warm-steady.mjs` runs the plain measurement three times and reports the middle result, because a single run here (2 cores, software graphics) shows pauses that are the machine's, not the game's.

- Published as `1796780567-bf69` (over `1796768606-20bc`).


### 2026-12-09 · 4l · The game is its own worker; props made off the page; sea surf on; lake waves; anchors everywhere (9 December 2026, later)

- **Nothing compares a feature's name to a word any more.** `featureOf`, `featuresOf`, `isFeature`, `roleOf`, `routeOf` (track/Track.js) are how scenery, shows, districts and the road mesh find a set piece, and all of them honour a layout's `meta.anchors` ({ 'the world's name': 'this layout's name' }). A second layout can wear a world made for the first by saying which of its places is which.

- **`tools/` is sorted**: `tools/README.md` lists every script by purpose, made from each script's own first line by `node tools/index.mjs`; ten one-off scripts are in `attic/`; every script left says what it is for.

- **The page has its `<meta name="claude:search">`** (the host asks for one).

- **Also steps now**: the road's quad strips (`pushQuadStrip`), an instanced batch's bounds (`instanceBoundsSteps` in Scatter: three's own two loops, a slice at a time). Where a loop's turns are mostly cheap and now and then dear (contact foam asking for the ground's height), a plain `if (spent()) yield;` goes straight before the dear call: the loop's own count cannot see those coming.

- Published as `1796788987-794b` (over `1796780567-bf69`).


### 2026-12-09 · 4m · Worlds put aside; pictures on the Grand Prix screens; the collector; Firefox tested (9 December 2026, third pass)

- **The circuits' pictures are on the Grand Prix screens** (the ones the course select shows, `ui/thumbs.js`): a cup's card is its four circuits side by side, each with its outline; a round's card in a cup has the picture on top with its number and outline over it.

- Published as `1796793641-696b` (over `1796788987-794b`).


### 2026-12-09 · 4n · The circuits' pictures are staged shots, and how each was taken is on record (9 December 2026)

**The record is `tools/thumbs.json`**: for each circuit the shot (`at`) and what it is of (`what`). To take them all again after a world has been worked on: `node tools/thumbs.mjs` then `npm run build` (about half a minute a circuit; one circuit: `node tools/thumbs.mjs rapids`). The same file, the same shots, the new detail.

Other good candidates seen while choosing, for when a world changes: Solstice `Trinity II@0.0|-30,12,40|90,8,14|58` (orange loop over the purple mushroom forest) and `Solar Crown@0.05|34,10,44|90,-8,18|55`; Frostbite `Mirror Lake@0.4|18,6,24|50,-5,3|55`; Cinder `Hellmouth@0.0|24,8,40|90,-4,8|55` (lava river, ring tunnel, volcano) and `Eruption@0.3|22,8,30|70,-4,10|56`; Jade `The Rapids@0.45|18,8,28|55,-3,5|55` (the spouts going up) and `Floating Market@0.5|16,7,22|40,-4,1`; Wake `The Icebreaker@0.2|-24,10,40|80,8,8|56`; Deeps `Slot Twist@0.2|26,8,30|70,-6,6|58` (corkscrew over the lava floor) and `Broken Span@0.3|22,8,30|70,-4,4|56`; Dreadnought `Tractor Beam@0.1|30,10,44|90,-8,12|56` (green rings) and `Gun Deck@0.2|-22,10,34|70,6,6|58`.

- Published as `1796796538-a827` (over `1796793641-696b`).


### 2026-12-09 · 4o · Obsidian Deeps rebuilt from nothing (9 December 2026, the long session)

**The owner's brief.** Not hitting the mark; overhaul it, move anything. A canyon far more bendy (banks, turns, weaving, never too tight). Three branching paths that come back together. The open area a cramped market (shops and stalls, no people or animals) with several ways through and a ramp on to the roofs: easy to fall off, and the fastest way. Colourful, alien, not goofy. Lava falls, and vents that throw fire boulders. More WOW: things that happen as you come. No upside down, no loops, no corkscrews. Jumps are loved, over lava above all, criss-crossing. Then, as it was being drawn (he watches the plan pictures): the branches must be DIFFERENT lengths, one of them the best, so there is something to learn; organic, as if the canyon branched and roads were built through it, not engineered lanes; a jump with THREE landings side by side at different heights, chosen by where you leave the ramp, each then its own road for a long way (wide spirals, crossings over and under, no hurry to rejoin, "we have a lot of space"); the market much wider, the canyon widening for it; the market's buildings with trim and fine detail, smoke, flickering signs, purple vines.

**What the engine learned to do for it.**

- **`tools/plan2.mjs <id> [u0,u1]`** (no browser): the circuit and every route in plan with heights written along them (`dist/plan2.png`), and every place two roads cross with the least height between them. This is how the Trident and the Braids were drawn. **`tools/where-cost.mjs <id> <s> [q]`**: what a frame costs at a place, by kind of thing and by prop.

- The mesa is planted only where a road runs on it; the cliff town was thinned by a third; the creeper's leaves are single flat faces (it is against a wall); most market props are `fillers` (thinned on low tiers).

**Added after the first pass** (the owner: "make it a very complete level, don't hold back").

- **The roofs are fired clay**: a route may say `tint` (`Routes.js` → `TrackMesh`), [r, g, b] times the circuit's road or, as here, a colour by name for a plain surface with the road's grain and none of its paint.

- **Viaducts of the world's own** (`viapier`, stretched; `viahead`, not: corbels, braces, a fire basket hung either side for whoever is on the road below): `extras.pier = { shaft, head }` for the routes (`Extras.routesStep`), `_pylonsSteps(prop, { head, width: f => … })` for the circuit. There are few of them: every road here is on a ledge of its own except where it bridges.

**Not known.**

- NOT driven by a person, and not seen in motion: every time above is the test driver's. The Rooftops at speed, the three landings, the Whorl (R125, banked 38°) and the Cut's causeway are new shapes.

- The Narrows' own district steps (`Narrows.js`) are no longer run by anything.

- The lap is long (12.9 km, two laps about five minutes). `laps` in the layout's `meta` is the lever.


### 2026-12-09 · 4p · Obsidian Deeps after the owner drove it (9 December 2026, later)

**What he said, in his words.** "there is a overuse of rocks from fire launching as I near .. the effect happens like 8 times in a row, can it looks more natural.. like there is rocks launching in every direction, some are going over the track some to the sides.. also vary the sizes more.. also I need the height of the fire plums varied a big, bring them closer together, then add some other visually interesting things in the part.. the bends are too far apart during that section too.. and the track too wide.. I imagined it would feel more claustraphopic.. the walls looming over.. narrow track, bends in the track, fast moving". "could the banks be more extreme too? closer to sideways, they felt like slight banks". And of the market: "the ramp in the village part needs to blend is more not be lit no signage.. more subtle that it is there.. and not centered to the track cause that is just more or less forcing places onto the bonus route"; "the ramp should appear to be a intentional part of the buildings". And of the float check: "wouldn't you want to check the bottom of the prop is flush to something? it could be other props or the road .. (unless the prop is narratively allowed to fly or hover, and since this is alien planets some things can) (but then it needs visual cues and even some movement to explain it is flying or hovering.. it needs a story)".

**Spitfire Coils is a slot now** (`layouts/deeps.js`, `rev` unchanged; lap 13.05 km).

- Fifteen bends one out of the other, no straight between any two: −80 +50 −55 +80 −100 +90 −35 +80 −35 +60 −45 +55 −30 +50 −35 (R150 for the flicks, R160 for the big ones; nothing tighter). The sequence was FOUND, not drawn: a search over alternating bends for one that ends within 45 m of where the old seven-bend Coils ended, so that the rest of the lap did not move (flex B 335, C 34, as before). Any other sequence pushes the lap out through its flex straights: the first one tried added 1.4 km of straight to close.

- The road is 16 m wide there (`hw: 8`; the rest of the lap is 26).

- Banked 50° (the flicks), 60° and 68° (the 80° to 100° bends), with `bankEase` 0.42 / 0.34 / 0.3 so that the short ones do not snap over. They were 24° to 36°.

- Marks: `coilEnd`, and `ribA` / `ribB` round the −100° bend.

- **What is in it** (`_coils`, a new step; group `coils`): crystal at the kerb and bigger out of the walls overhead (`crystal_0` violet, `crystal_1` blue-green, lit in their upper halves); nine bridges of rock across the slot (`rockarch`, fire dripping off them); brows of rock hanging over the road from the inside wall of the bends (`overhang`: the terrain is a height field and cannot overhang, a prop can); **the ribs** of something very large round the −100° bend, a pair every 16 m with the spine over the middle of the road (`ribpair`); and cracks in the walls (`fissure`) that the show lights: a jet of burning gas across over the road.

- **The vents** (`_plan`, `_canyon`): one every fifty metres or so in the Coils, in twos and threes; there they are spires built up out of the gutter until the throat is about level with the road, ten metres from the kerb (`hornito` stretched in Y).

**The Rooftops' ramp** is on the far left terrace (lat −36, against the wall), not the left-centre one in front of the grid's nose; the roof walk and the ramp have no rim and no edge lights (`bare: true` on the route → `TrackMesh`), are the town's dark clay (`tint`), and **the ramp is a building**: the same terrace carried on as a row of lean-to stores, each a little taller than the last, with the terrace's foot, washes and eave band, a pilaster between each and the next and a shut, strapped door (`blindarch`, nothing lit) in every wall tall enough. No sign, no lamp.

**`tools/float-audit.mjs` was rewritten to the owner's rule.** It used to ask "is there ground, road or water under the lowest corners of this prop's box", looked for road within 24 m only, and knew nothing of buildings: on this circuit it listed 23 kinds of prop, nearly all of them fixed to a wall, and a real fault could not be told from them. Now: every prop instance and every solid one-off mesh is sampled all over its surface into 0.3 m boxes; things whose samples share or neighbour a box touch; a sample at or under the ground, in a road's slab or in the water touches the world; anything not joined to the world through any chain of touching is listed. The one way out is a reason that can be seen: a prop definition may say `air: 'lifters underneath'` (PropDef.js) and must then also have `anim`; what a show moves is listed separately for a person to judge. Terrain meshes are tagged `userData.land` (Terrain.js) so that the land is not mistaken for something standing on it. About 3.5 minutes a circuit.

**The new float check on the other circuits** (not yet gone through: each entry is either a fault to fix or a thing that needs its reason said and shown, `air` + `anim`):


### 2026-12-09 · 4q · Obsidian Deeps, the owner's second drive (9 December 2026, later still)

- **The roof is a roof.** The route is `hidden` (Routes.js → TrackMesh skips it: no road is drawn, so no dashes, no kerbs, no arrows) and the scenery tiles it (`roof`: a slab along the whole route, a course of tiles every metre lapped over the next, a different clay for every house). Its four strips are not arrows but the blue-burning grilles of sled lifters let into the tiles (`roofgrille`). **The way up is the terrace's last house**: a lean-to between streets A and B whose tiled roof comes down to the street in 22 m (it was 74 m), with the terrace's own walls under it. There are no strips at street level.

- Measured by the test driver: 6.2 s over the roofs, 12.3 s by the streets.

- **They are explosions out of the river, not fountains out of cones** (`lava: true`; no `hornito` stands there any more except at the Cauldron's lake and under the Blowhole): the skin lifts and whitens for a third of a second, then everything goes up at once (heavy gouts that clear the road and fall back, spatter, a ring across the fire, rock and flat slabs of crust, a boom sized by the explosion), sometimes a smaller second one.

**Forks under one frame** (`Extras.forksStep`): roads that leave the circuit at the same place share one gantry whose legs are outside all of them. (Each fork had a frame from the far kerb of the circuit to the far kerb of its road: at the Trident, where a road leaves each side, that was two frames with a leg each in the middle of the road.) This changes every circuit that has two forks at one place; none of the other seven does.

- Published as `1796845247-4df0` (over `1796838532-5907`): 4q.


### 2026-12-09 · 4s · The Firefall's cliff is the canyon's wall (9 December 2026)

**What was wrong** (measured: `tools/eval.mjs`, land height beside the road). The land there is flat to 50 m from the centre line and then climbs at about 65°. The lofted cliff stood 25–30 m in front of that as a slab: four flat panels a station, its own maroon, its top edge at 111 m where the land behind it was at 40, and both ends cut off square in the open.

**What it is now** (`_firefall`: `topPts`, `prof`, `dress`, `beyond`):

- The cliff leans back at 45° from the back of the brow until it is inside the land; where that is, is found at every station (`landRel`), and the top point is six metres further in. No top edge. The rivers begin there, each out of a `lavamouth`.

- Its face is seven pieces (`NC`), each pushed about, except under a river (`nearRiver`: the lava is laid on the same points, `st[i].top`).

- It takes the land's colour: `landColour(biome, x, h, z, slope, maxH)`, new in Terrain.js, the same sums as the terrain mesh (KEEP THE TWO ALIKE). `ROCK`/`ROCK2` are no longer used for it; the lip is `HOTR` only where lava goes over it.

- Nine stations beyond each end (`NE`, `beyond`) take every point back into the canyon wall: each point goes straight back until the land is over it. The cliff comes out over the whole 54 m; the roof comes out of the cliff in the last 30 m, as a prow. The loft is `ALL` = nine + `st` + nine; `heat` is offset by `H0`.

- A WARNING for whoever edits this file by script: `const geo = yield* this._loftSteps(st, (i, s) => {` occurs twice (the Coils' walls too). An edit anchored on its first occurrence deleted 980 lines; the file was put back from the published source zip. Anchor inside the function.

- Published as `1796873078-ca17` (over `1796851284-81c0`): 4s.


### 2026-12-09 · 4t · A survey of the whole lap, and what was built from it (9–10 December 2026)

**What he said.** "review the [map] for visual issues, or boring or incomplete parts and just have at it, be creative, change anything you think would improve it .. go nuts - make a plan then do it"; then, while it was being done: "maybe the race could start closer to the drop, I'd like to cross the starting line and drop down to the canyon almost immediately"; "and could we have big lava splashes and waves?".

**What was built.**

- **The line is at the edge** (layouts/deeps.js, `LINE = 180`): the lap is the same road in the same place (features moved under half a metre), begun 574 m further round. `b.start(108.86344, 250, -547.41773, 30)` is the old pose there. The run along the rim and Rimrock Sweep are now the END of the lap; the grid is on the straight to the edge; The Drop begins 180 m after the line. EVERY s IN THE NOTES ABOVE THIS SECTION IS 574 m MORE THAN IT IS NOW. `_rim`'s stands, flags, urns and lamps were moved with the line (they were written in samples from the line).

- **Waves and big splashes** (show: `wave`, `bigSplash`, `ringGeo`, `crownGeo`): a wave is a ring of the lake stood up and running outward; a crown is a wall of lava thrown up and falling back. Both `lavaFlowMaterial`, twelve and eight meshes used in turn. Thrown by the Wyrm (a big one where its head breaks out and where it goes in, more for as long as body is going through), by every fall's foot (waves), and by the lake itself: about every two seconds it heaves and bursts somewhere 80–320 m ahead and off to one side (`burp`), where there is lake and no road within 12 m.


### 2026-12-10 · 4u · The last third reshaped; eruptions; a lake that moves; geode masonry; high flag lines (10 December 2026)

**The lap is 12.42 km (was 13.41)** and every s after the Kiln Rollers has changed. layouts/deeps.js:

- THE BRAIDS are short: a left (R190) and a hard right (R170), road half-width 8, banked 32–40°; The Whorl inside the first and outside the second, The Undertow the other way; one road again at `deckB`, 780 m after the landing.

- THE WYRM'S REACH (feature `wyrm`): everybody's road, straight, the canyon opened to lake 70 m more each side of it (`_land`, `reach`). `_wyrm` puts the crossings at 30 % and 66 % of it. He did not see the Wyrm before because it was on the middle braid only.

- Then a left and a right, the Updraft as it was, and HOME: the old lap went on south, came up at the far corner of the mesa and ran back along two sides of it. Now the Reach points at the line: one 120° right-hander (Homeward Bend) and 211 m of straight to it. Rimrock Sweep is gone.

**Cleanup pass**: no array made per particle in `erupting` (`FR`); the cone and ring meshes and their geometry builders removed; unused `SLATE`, `DSLATE`, `laneTaper`, `AdditiveBlending` import removed; the experiment switches (`XP`) taken out of the layout.

- Published as `1796911719-84d9` (over `1796878702-7ace`): 4u.


### 2026-12-10 · 4v · The Cinderback; a continuous roll through the Coils; smoke on the lake; the mesa filled (10 December 2026)

**The Coils roll in one piece** (layouts/deeps.js, `coil()` and the block after the bends): the road is where it was. Each bend's bank used to ease out to level and the next ease in from level, and an ease is slowest at its ends, so the road sat near level either side of each join. Now, over the same stretch the two eases took, the roll goes from one bank straight to the other, quickest through level. It is done by turning each point's `u` about the way ahead (`K` finds which way round that is).

**The mesa** (`_mesa`, beside the road): no balloons. Stacks of rock; `geodegiant` (a split geode the size of a house, in the five colours); `monolith` (standing stones with crystal let into them), alone and in rings of eight round a geode; house-sized crystal; spatter cones; cracks of fire in the ground; and THE OLD ONE: eleven pairs of ribs over the road where it comes down from the Updraft, and a skull (`torthead`) at the end of them.


### 2026-12-10 · 4w · The start line rebuilt; the Cinderback's roar (10 December 2026)

**What he said**: "the starting line looks boring redo the gate, stands everything .. make it much more awesome and in theme"; "the turtle roar is way too weak I need a deep guttural balrog, a demonic roar that digs into the bones".

**The start** (scenery `_rim`; props in `deepsProps` under "THE START"). What was there was the Narrows': plaster stands under cloth, pink urns, pennons, pink towers at the lip, a pastel town. Now:

- THE FORGE GATE (`gantry`, placed by `_rim` itself at 1.15 × the road's width, all three ways: `_gantry()` scales across and up only, which made six-sided columns into slabs): a stand of basalt columns each side, the tallest 31 units, fire in the joints, bowls of fire and geode crystal on top, a basin of lava at each foot; an arch of the same columns laid end to end with fire between them; a split geode the size of a house hanging from its crown, crystals down, in the five colours; the lintel with the chequer in black glass and fire.

- `forgestand` (the same seats as `ledgestand`, so the crowd is where it was): eight tiers of basalt, a seam of fire along the foot, a wall of columns like organ pipes behind, and five shards of obsidian standing out over the crowd where the cloth was. Also at the Updraft's landing. (Discs of cut geode in its wall were tried and taken out: from the road they read as balloons.)

- A CHANNEL OF LAVA each side of the grid between the kerb and the stands, from 200 m before the line to the lip of the Drop, running the way the cars go: `lavaFlowMaterial`, told its surface is steeper than it is so that more of the melt shows.

- Published as `1796940445-1da0`.


### 2026-12-10 · 4y · Ten things from an afternoon of his playing it (10 December 2026)

Each is what he said, then what was done.

4. **"this wheel is kinda boring and the pillars are the older style .. redo the pillars, make the wheel cooler. if it is moving lava then I need to see lava pouring into it and down the walls, and just more going on"**. Its towers are `basaltpier` (columns, fire in the joints) with a bowl of real fire on each. The wheel has a channel of lava round it between its rims, fangs of crystal inward from the inner rim (you fly through its teeth) and outward from the outer, lamps in the five geode colours, heaped buckets. Four falls come out of the two walls either side of it into the lake it turns in. The show sets the lake off round its feet every second or so.

5. **"all these lava chutes look too thin and the lava coming down is too thin .. lava is gloppy and thick"**, and then **"the lava on the chute does not match the lava pouring down .. we did better on the lava waterfall where it is more continuous"**. A fall is no longer a flat sheet: it comes over the lip heaped and falls as a body whose front stands out from its edges by a quarter of its width (`_fall`, nine columns, its own normals). The chute is a trough of slag nearly four units deep with walls, ribs and an apron. And the lava IN the chute is the fall's own sheet, lying before it goes over (`_fall` `back`, material `roll` = `FALL_ROLL`): one flow, one material. The canyon's falls stay whole half as far again before they part into ropes (`tear` 46).

10. **"when lava explodes upward in the map I am seeing blue flashes"**. The FLASH particle row is blue-white (a gun's). Nothing in this world's show uses it now: a burst of lava lights with CORE, white-yellow to red. **"these spinning things are silly the theme of the map is not wind do something cooler"**: `whirligig` here is a geode orrery: a stele with a split geode on it and five shards of crystal going round it in the air.

Also: the skull on the mesa is gone (4x).

- `tools/full-audit.mjs` does not count a mesh marked `userData.light` (the beams and the pools of light): they were listed as 237 things in the road.

- Published as `1796943347-ad95`.


### 2026-12-11 · 4z · A second round from his playing it (11 December 2026)

2. **Spotlights**: "be careful those spotlights are positioned to not go through lava .. best in the larger more open parts .. a bit more warm toned"; "I see spotlights right on top of each other and clipping into each other"; "I imagined it would open to a wider cone, and just be 1 per spot". Now: ONE lamp a rig and one beam, 26 m across where it lands (it was 13), with no end to see (it thins to nothing from half way); only where the canyon is 120 m wall to wall or more, not in the Coils; no beam that passes within reach of a fall (`clear`, against `fallFeet`); amber and a redder amber, no blue. Thirteen rigs.

6. **"the roads here do an abrupt taper .. coming in at angles just continued into 1 track, instead of going parallel and THEN tapering"**. Every route's `b.exit(60, 40)` (alongside for 60 m, gone in 40) is `b.exit(14, 130)`.

8. **"market needs another ribbon or 2 in the upper air"**: `_marketLines`, five lines wall to wall 60 to 120 m over the streets.

9. **"building inside this chute"**: `_wallFall` records each chute (`this.chutes`); `_settle` takes out any house, hall, tower, awning, geode or light rig built in one.

11. **"can the market road get rugs, carpets, and other colourful things to fill it out more, nothing we would drive through, just stuff in the ground .. maybe a big colorful scifi neon sign hovering in the air as we drive in advertising the market, it would be in an alien language but could have a mascot squid on the sign with a hat .. all neon"**. `_marketFloor`: rugs (a border, a field, lozenges, end bands), striped runners along the foot of the buildings, round ones in rings, and bands of tile across the street, every 24 to 40 m of every street; one mesh of flat colour five centimetres over the road, marked so that neither audit counts it as a thing. And `neonsign`: sixty metres by twenty-seven, hung over the road sixty metres before the market on four lifters, rocking: the squid in tube (mantle, eyes, a smile, six arms, a top hat at a tilt), three lines of writing made of strokes on a grid, three arrows down, two borders and a row of bulbs.

- Published as `1796950581-9d26`.


### 2026-12-11 · 4aa · The lava's sounds (11 December 2026)

**What there is now.**

- `_tone`/`_noise` take `this._out` as a destination (set and cleared round a call).

- Published as `1796954266-020d`.


### 2026-12-11 · 4ab · The lava's sounds again: nothing with a pitch (10 December 2026)

- Published as `1796959144-1d4b`.


### 2026-12-11 · 4ac · No vents on the ground; no sound cut short (11 December 2026)

- NOT CHECKED: float and full audits not re-run (props were only taken away); sim and race tests not re-run; nobody has heard it.

- Published as `1796967990-c8b2`.


### 2026-12-11 · 4ad · A long round from his playing it (11 December 2026)

Twenty things, in the order he sent them. All in one build.

3. **The awnings** ("curtains that are flush to the building .. waving in the wind so they keep clipping into the building and disappearing"). Narrows' `awning`: its pole stands 0.45 m off the wall on two brackets and the cloth is blown outward only (`LIFE.awn`). (Every circuit that uses Narrows' town gets this.)

4. **The volcano** ("could this large rock in the middle that the track go around have a lava-y volcanic crater on the top and be oozing lava down all sides"). `_volcano`: finds the island (the highest ground in the Trident that stands alone), sets a crater on it (a craggy rim round a pool, a notch for every flow), and ten flows go out of the notches and DOWNHILL over the land as they find it (`_hAt`, steepest way with a wander) to the lake. All ten reach it. The show keeps it spitting and smoking (`S.volcano`).

8. **The dishes** ("as they turn they disappear and reappear"): the bowl was an open cone with one face. It is a lathe with a back, a rim and an inside.

9. **The organisers' lights** ("at a poor angle to the track so it is not clearly all hitting the track"; "soften the spotlights a bit"; "it is cutting off on the track .. not round as expected"). Aimed at the road's own centre 30 to 45 m on (was 50 to 80 and 6 m aside); none built that would look down at less than 28°; the beam two thirds as bright, softer at its edge, and it reaches the road before it thins away; the pool on the road is laid sample by sample on the surface (it was a flat fan in one plane, half under a road that bends or banks), an ellipse brightest in the middle.

12. **Flags** ("flags are below the track here they should never go below track .. hang flags generally high up and at angles crisscrossing the canyon"; "flags kinda low here"). `_stringLine`: a line that would pass anywhere with a road above it or less than 20 m under it is lifted 12 m at a time, its ends taken out to the walls again, until clear; not strung if the walls give out. The low strings go from this wall here to the other 32 m along: never square across.

- The buttress (16): no road passes through it, under it or over it (every vertex of it asked: `roadNear` 0 of 1848); it stands 40 to 139 m up on the wall beside the road, not on the road.

- Published as `1796972975-47a1`.


### 2026-12-11 · 4ae · The same day, from the build of 4ad (11 December 2026)

2. **The volcano's flows** ("lava flows are clipping into the rock"). They were laid on `_hAt`, the land's heights smoothed; the land as drawn is flat facets. `_volcano` now takes every triangle of the land and the crater within 420 m, sorts them into 8 m squares, and lays the flows on the highest triangle under each vertex (and under half a step up and down the flow from it): 1.4 m steps, five vertices across.

3. **The buttress, in the right place** ("you never added the rock outcropping here I asked for"). 4ad's was on the wall over the circuit's own road beyond the Cauldron. The wall he circled is over the HIGH ROAD along the north shore of the Cauldron's lake. `_outcrop` finds it from the Cauldron (136 m on from the middle of the jump, 174 m to its right, the nearest route's road), stands six courses on that wall beginning seven metres over the road (low enough for the lake to light it), 160 m long at the foot, with a dull red under its lowest three ledges.

4. **Fewer signs, none alike** ("too many signs .. could do half as many and I am seeing a lot of repetitive signs"; "signs should be double sided"). Twenty-four props (`shopsign0…23`): each trade three times, a third of the way round the colour wheel apart, no two of the twenty-four the same colour; twenty-four hung at most, each a different one, never two within 52 m. Both faces of every sign are drawn, the back the right way round.

6. **The stall** ("this prop has overlapping shapes that are flickering"): `stall_1`'s five bolts of cloth each ran 0.3 m into the next in the same surface. Each is its own thickness now and none touches.

8. **The way under the roofs** ("if you take left path through market (not roof) there is geometry blocking the exit at end"). Where a street goes under the terrace the roof was carried on an arch sprung from the street at both ends of the gap, and a street goes under on the skew: it passes each edge of the roof at one end of the gap, where an arch is lowest. It is a beam now, at full height for all but the last three metres at each end. (And a strip of building beside the terrace must be seven metres thick to be built, not three: no blades.)

9. **A rug under the ramp** ("exit ramp and a rug are clipping"): no rug where a ramp or roof is within nine metres over it.

13. **The market's door** ("market entrance could benefit from a spotlight or 2"): two rigs high on the walls ninety metres before the first buildings, thrown on to the square.

**Review and tidying (he asked for one at the end).**

- NOT CHECKED: nothing seen in motion or heard (ships, arches, roar, signs bobbing, lamps coming and going); frame cost on a real GPU.

- Published as `1796977543-23b0`.


### 2026-12-11 · 4af · Clouds that move, and a sky of its own for every world (11 December 2026)

- GLSL words that are taken and cost a build each: `flat`, `cast`.

- Published as `1796980958-d2d1`.


### 2026-12-11 · 4ag · "game broke when I hit this jump": a still picture with the race going on behind it (11 December 2026)

**What there is now.**

- `Game._fault(where, e)`: once to the console, and a red box at the left of the screen: what, which part of the frame, the build's name, and the first positions of the stack. A screenshot of that box is enough: `node tools/where.mjs <build> <line>:<col> …` gives the file and line (every build now has a name, `__BUILD__`, and its source map is kept under `maps/`, the last dozen; not in `dist/`).

- Published as `1797009768-3b21` (build name `tpw5lw`).


### 2026-12-11 · 4ah · The freeze, found: the Blowhole's `jet` was used before it was made (11 December 2026)

**So that it cannot sit unseen again.**

- `tools/tdz.mjs <file …>`: every `let`/`const` mentioned earlier in its own scope than the line that makes it, and whether that is in the open (throws as written) or inside a function (harmless unless called early). Run over all of `src/`: the Blowhole's `jet` was the only one in the open; the eight inside functions were read and are called only after.

- NOT CHECKED: the Blowhole's fire in motion; the shows of the side routes (the stress carries its watcher down the main road only).

- A LESSON FOR THE CHECKS: after any change to a show, `show-stress <track> 0 lap` is the test; the driving tests do not run shows.

- Published as `1797010362-e745` (build name `tpw616`).


### 2026-12-11 · 4aj · A review of every circuit, begun (11 December 2026)

- **`flameGeo(h, r, lean, twist, seg, light)`** in `world/Geo.js`: a tongue of flame (a lathe with a belly, a waist and a tip that leans and twists). Fire is built of these, never of cones.

- Published as `1797020597-94f7` (build name `tpwdww`).

- CHECKPOINT 12 December (nothing published since `1797020597-94f7`): see NEXT.md for what is in the working tree, what is unverified, the owner's restated quality bar, and the order of work.


### 2026-12-12 · 4ak. The review, second sitting: surfaces, contact shade, windows; positions; ~70 props rebuilt (12 December)

What every prop on every circuit now has, without a triangle more:

- `hipGeo(w, d, h, ridge)` in Geo.js: a true hip roof. NEVER turn a shape 45° and stretch it in one `add` (scale comes
  first, in the shape's own frame: a rhombus). The house roof was that.

- Published as `1797042136-8b35` (build name `tpwu7l`).


### 2026-12-12 · 4am. The crowd (12 December)

The owner: "this is a scifi narritive, so the crowds of people and spectators in maps needs to include an assortment of
aliens too of various designs, humans are fine but their clothing needs to be scifiy .. the people I saw in the stands looked
too basic stick figury and all human"; then "maybe some short aliens too.. look at starwars for inspiration but legally
distinct".

- Published as `1797052959-8b40` (build name `tpx2or`).


### 2026-12-12 · 4an. Fourth sitting: all eight circuits' props, motion, fighting faces (12 December)

The owner: "I saw the windmills had malformed geometry in motion .. things with animations need to be checked in motions and
verify the model changes work with the animations"; "a house had some overlapping bits that seemed to have the tris fighting
and flickering.. you need to try to ensure we don't have issues like that"; "ensure faces are projecting the correct way and
we don't have see through sections on objects unintentionally".

- Published as `1797059898-8b81` (build name `tpx7y3`).


### 2026-12-12 · 4ao. The road up close; landmarks keep their shape longer (12 December)

- Published as `1797061322-6c60` (build name `tpx96t`).


### 2026-12-12 · 4ap. Far versions are the near ones' shapes (12 December)

- `FAR=1 node tools/prop-sheet.mjs <circuit>`: near and far side by side (now including props whose squares all start far).

- Scatter: a prop over 30 m with 40 or fewer placements keeps its near shape to nine times its size (up to 900 m).

- Published as `1797065676-bedf` (build name `tpxcqv`).


### 2026-12-12 · 4aq. The grid in the shade and the lines on the sea (12 December)

- Published as `1797067185-41d8` (build name `tpxdqq`).

- Published as `1797068700-39e5` (build name `tpxf16`).


### 2026-12-12 · 4ar. The road after a change of quality (12 December)

- Published as `1797069691-e050` (build name `tpxfnq`).


### 2026-12-12 · 4as. Part 6 on every circuit: positions, motion, and the props that were still weak (12 December)

- Published as `1797102072-d39a` (build name `tpxn95`).


### 2026-12-12 · 4at. Narrative placement, the lifter, the pier in three (12 December, seventh round)

- **`tools/zfight.mjs`**: the same-plane test compared two planes' distances from the prop's origin, so faces a hair out of
  parallel 30 m out and 20 cm apart came out as fighting. It now measures one face's middle against the other's plane.

- **`x_pier` in three** (Extras.js): the stretched shaft (eight-sided, four ribs, two thin collars), `x_pierfoot` (pad,
  plinth in two courses, collar, a buttress under each rib) and `x_pierhead` (bearing slab, crosshead on haunches,
  capital, bearing blocks, a lamp under each arm), neither stretched. Worlds with piers of their own are as they were.


### 2026-12-12 · 4au. Round 7 merged on six circuits; the owner softens "not earth" (12 December)

- Published as `1797114308-b1ca` (build name `tpycj8`).


### 2026-12-12 · 4av. Rapids and Wake round 7, Starfall and Dreadnought round 8 (12 December, late)

- Published as `1797117854-d20f` (build name `tpyg7f`).

- Running: round 8 on sr-d (r8-a), sr-g (r8-b), sr-e (r8-c); round 9 on sr-h (r9-d).


### 2026-12-12 · 4aw. Cinder and Frostbite round 8 (12 December, late)

- Published as `1797119450-81f3` (build name `tpyhi1`).

- Running: sr-d (r8-a), sr-e (r8-c), sr-g (r9-b), sr-h (r9-d).


### 2026-12-13 · 4ax. Solstice and Deeps round 8 (13 December, early)

- Published as `1797123920-881d` (build name `tpyliw`).

- Running: sr-d (r9-a), sr-e (r8-c), sr-g (r9-b), sr-h (r9-d).


### 2026-12-13 · 4ay. Starfall and Dreadnought round 9; the fork gantry (13 December)

- Published as `1797125801-3e24` (build name `tpymxm`).

- Running: sr-d (r9-a), sr-e (r8-c), sr-g (r9-b), sr-h (r10-d: THE DRIVER'S EYE, brief `briefs/drivers-eye.txt`: the whole lap
  from the driver's seat with tools/tour.mjs, rank what a player would notice, fix from the top).


### 2026-12-13 · 4az. CHECKPOINT: rounds 8/9 of the last three helpers merged; everything verified on a quiet machine (13 December)

- Mine: the forge's five door rails overlapped each other (12 lit/lit pairs, 0.39 m² each): one rail now.


### 2026-12-13 · 4ba. The interceptor (13 December)

The owner, of the round-7 jet (a white dart): it did not have the feel of the fighters he had shown; "legally distinct
means similar is allowed, just don't try to duplicate things"; "I wanted forward swept wings"; of a second try (narrow
body, tall shoulder fins): "design 1 was closer .. you simply changed too much"; "the wings should be angled downward
toward the ground"; "the tails you added are way too big"; "I intend to have these flying around later so consider how the
landing gear can tick up clean too and how engines would look when on".

- The two earlier fighters are kept in attic/ (jet-dart-r7.js, fighter-r8.js).

- Published as `1797130473-0819` (build name `tpyqoe`).


### 2026-12-13 · 4be. Reviewing on the owner's GPU (13 December)

The owner asked why the review is slow and whether a GPU could be used. The cloud workspace has two cores and no GPU; his
PC ("kaitlyn-pc", Windows) is linked to this chat now, with NO shell on it (the device shell tool is not offered) and no
folder connected, but the desktop app's built-in browser runs there on his graphics card.

- The pane is one, on his machine, while the app is open: main drives it; the cloud tools (lap tests, audits) are as
  before.


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

WHAT CHANGED, by circuit (ids are in `/home/claude/issues/<circuit>.md` and `<circuit>-gpu.md`; on the PC in project\issues\):

- CINDER: every fall outside the crater remade as a real fall (`_fireFall`); `cliffwall`; glare bursts off the road; geysers
  and smelter flames as soft puffs (props/cinderAir.js); THE CRATER: eruptions NEVER WORKED before (dragon.js read P.x; P has
  only P.pos) and now go up every 0.9-2.5 s, 170-280 m tall, under the wall ahead of the player; smoke columns up the walls,
  mist bank, 2,600 embers, walls lit by the lake, a crust shelf for a shore, nothing standing in the lake. From the Caldera
  Ring (s 1511-2501) the driver sees the air over the far wall, never the lake: everything was aimed there. FOUR KINDS OF
  PYRAMID (props/pyramid.js: great one, temple, needle, crown; tiers with cornices, buttresses, glyph bands, doorways), an
  avenue of temples with a lit causeway to the great one. Start gantry lighter.

- RAPIDS: bedded rock over the gorge, the Leap's ridge, Skyfall's benches and the right cliff (props/cliffskin.js: it had been
  wound backwards and set behind the land); riverstand ends; millwheel; aqueduct trough with water; flume trestles reach the
  channel; lagoon fishing platforms, junks, markers (props/lagoon.js); linen, lily, aqpier.

- Tools: SceneryBase `hang`/`awn` freeze anything within 0.45 m of a prop's middle; Occupancy `roadAbove` counts a road 21 m to
  the side; `roadNear` widens its height window by the radius; `_smoke` sprites capped at 90 px.


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

WHAT CHANGED:

- WAKE: piers (props/icepier.js), far bergs, x_ridge, hulk planking, bergstand as a sawn berg with a timber stand
  (props/bergstand.js; renamed bergslab/icestand because Declash treats "berg" as rock), bonepile, blowhole, Stalwart
  containers.

- STARFALL: plasma hoops as field rings, lattice as steel with lamps, flank asteroids, debris, crate fighting faces, spouts
  with Plume, engine bell liners graded.

NOT DONE / BELOW THE BAR / UNVERIFIED (start here next time):

- WAKE: s 1200-1250 sparse; blowhole dark; far bergs pale through haze from the drone.


### 2026-12-13 · 4bh. ROUND 14 (13 December, evening): decals, fewer triangles, and what a frame really costs. Built on 4bg.

NEW IN THE ENGINE:

- The road: light strips one-sided; straight road leaves out cross-sections within 4 mm of the line between their neighbours.

- RAPIDS: tufts as three crossed `grasstuft` cards (128 → 12, x4333); turf over the plain at s 7120-7440; pagoda windows.

NOT DONE / BELOW THE BAR / UNVERIFIED (start here next time):

- SHARED: landing trusses do not reach their supports; Occupancy.free refuses every spot within 25-48 m of a raised road;
  Remote `find`/`props` read only the near copies of a split square; `grasstuft` is lit and has no straw colour; the stencil
  alphabet is crude; `stud` / `lamp` not yet used on the gantry feet and board lamps.


### 2026-12-13 · 4bi. ROUND 15 (13 December, night): FEWER DRAWS, the rest of the far flicker, round 14's leftovers and a review of it. Built on 4bh.

PER CIRCUIT, besides the above:

- WAKE: THE PALE STRIP WAS THE LAND'S OWN FLAT-SHADED FACES where the shelf under the road drops to the floe (tilted toward the
  low sun): the land now uses its smooth normal where gentle and the facet where steep; landings have piers; the blowhole is
  glossy dark water (`wet` material) round a smaller head; lookout decks `planks`.

NOT DONE / BELOW THE BAR / UNVERIFIED (start here next time):

- Every prop with a hand-made `far:` in a light batch is drawn far now: nobody has looked at all of them.

- SOLSTICE: the hollow each side of the road's descent on the plateau's south end (flat dark red: land shading); the landing at
  s 3538 has a road under its nose (needs a portal); Launcher ports, Interceptor seams.

- DEEPS: town street plinth / door reveals (ASK what is wanted); the wheel's face-on brightness (the owner to judge).

- THE OWNER HAS NOT SEEN: everything rebuilt in rounds 14 and 15 (lists in 4bh and above).


### 2026-12-13 · THE PROJECT FOLDER MOVED (13 December, after round 13)

The ignore rules live ONE LEVEL UP, in `C:\xampp\htdocs\kales0.github.io\.gitignore` (lines anchored to `/rush/`): the git repository is `kales0.github.io`, and this project is its `rush/` folder. Do not write a `.gitignore` into `rush/`.


### 2026-12-13 · AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)

- Published: `1797176457-544c` (over `1797175878-9eca`, the pads-only build, over round 13's `1797174501-a313`).

- Published: `1797176841-57c2` (over `1797176457-544c`).

- SCOPE (the owner, 13 December): "that was rules for this ship, stop mistaking things as a project rule". What he says about one model, circuit or effect applies to that one. Only what he states as general (the standing preferences at the top of these notes) is general.

- PARKED SHIPS' ENGINES ARE SHUT DOWN (the owner: "if the ship is parked shouldn't the engine be dark or darker at least?"): with
  `gear`, the field in each well and in the transom's slot is all but out and the power bays are on standby. Not seen on his
  card either.

- Published: `1797183308-4bf3` (over `1797182959-ddef`).

- CORRECTION: on a parked ship ONLY THE ENGINE WELLS are dark. The coordinator had also dimmed the transom's slot and the power
  bays, which the owner had not asked for ("I only asked engine, you seem to have darkened other things"): both are lit again.
  DO WHAT WAS ASKED AND NO MORE.


### 2026-12-14 · 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

**The engine.**

- Gantry feet and pier heads: 6 and 4 z-fights → 0.

- `roadRuns`: runs of up to nine neighbouring FAR road chunks stay merged, one mesh a material.

**CHECKS RUN on the merged build.**

**NOT DONE / NOT SEEN.**


### 2026-12-14 · 4bk. ROUND 17 (13 December, late; 14 December UTC): what a "card-bound" frame really is, fewer draws and state changes, fire that obeys depth, a review of round 16 and each circuit's weakest things. Built on 4bj. Published `1797222637-7b95` (over `1797215209-03a4`).

**Fire (world/props/softflame.js, world/Shows.js).**

**Models (each paired against the published game on his card; "better" unless said).**

- SOLSTICE: far tree crowns keep the near crown's clusters (232 → 224); 5 more piers.

- DREADNOUGHT: belt rocks moved out of the frigates' hulls and plumes (`_clearShips`); faceshovel joined.

**NOT DONE / NOT SEEN.**

- THE W-LISTS of Solstice, Frostbite, Wake and Dreadnought in `issues/r17-review.md` are untouched.


### 2026-12-14 · 4bl. AFTER ROUND 17 (14 December): the owner's answers, smooth hills, Deeps' piers, the dash. Published `1797225451-4646` (over `1797222637-7b95`).

**HIS ANSWERS to the open questions (asked as click-through questions; his own words in quotes):**

- What goes first next: "Below-bar leftovers" (Cinder's show skull and brazier stand, Frostbite's bonfire, Starfall's
  lattice at distance, Deeps' houses), before the W-LISTS of the four untouched circuits.


### 2026-12-14 · 4bm. 14 December, later: the frozen lake, the cliff town's weather, and things the owner logged. (Lean: the coordinator alone, few tests.) Published `1797227630-5576` (over `1797225451-4646`).

**TO FIX, LOGGED BY THE OWNER, NOT STARTED:**


### 2026-12-14 · (no heading)

### End of session, 14 Dec: NEXT.md rewritten as the entry point
The owner asked whether the handoff was good for a new chat. It was complete but not usable cold: NEXT.md had today's notes on top of a stale 12 December checkpoint, and this file is too long to read whole. NEXT.md is now a short current start-here; the old one is NEXT-archive.md; CLAUDE.md points to NEXT.md first. His folder's `src/` and `tools/` were compared with the working copy: 322 files, identical.
