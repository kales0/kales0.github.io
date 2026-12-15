# Solstice (night circuit)

## Now

This section is the truth for this circuit. Rewrite it in place whenever the circuit is worked on (rule in `docs/README.md`).
It was written on 14 December from that day's work and the owner's list; the notes below it have NOT yet been distilled into it.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Solstice Circuit"; names and details have moved since, so confirm with the owner before leaning on it, then rewrite this paragraph.
- World: Halcyon, an ocean moon.
- Look: golden hour, warm stone, amber and cyan.
- Signature: loops over a lantern-lit bay, a city crossed on the ceiling, a cannon.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### Open, asked for by the owner
- Night re-review, district by district, old/new pairs, he picks the level. Start with the road fills `PIPE` and `SPILL` in TrackMesh.js.
- Crowd in the start stands too dark, though there are lights over them.
- Lantern Bay has lost its many small lights in the water ("feels less lit ... more empty").
- A mushroom blocks a hover stand's view.
- High planes look bad; a nose cone floats disconnected.
- "could that tunnel just feel darker" beyond the road-fill cut.
- Lantern Parade road has squiggles (road texture stretched where the road is wide).

### Changed on 14 December
- The six monoliths removed.
- The barrel's wall is a tinted moving forcefield (this circuit only), its hoops and ceiling pad lit, its road darker.
- Launch runways are light only.

Never change unasked: the ringed planet.

## Notes from the old log that mention this circuit, oldest first

Sorted here by a script from the dated log. A later note overrides an earlier one. Fold each into "Now" and delete it from here when this circuit is next worked on.

### 2026-12-07-and-before · 4d-6 — after `1796613661-73c0`

- Only Solstice Circuit rolls its time of day. Every other circuit has one fixed sky (`theme.sky`), none of the Frontier Cup's is a night.


### 2026-12-08 · 4i · Preparing circuits behind the menu, without holding it up (8 December 2026, later)

- **`check full`** now passes on Solstice and Frostbite: the koi and mammoth (moving obstacles), the two spirals and the Under the Ice route are recorded as by design in `tools/check-known.json`; the one real defect (a slab of ground over the Maelstrom inside kerb, rows 2949 to 2952) is listed there under `_open` and printed on every run without failing it.


### 2026-12-08 · 4j · Game.js by job, the code formatted, the Maelstrom kerb (8 December 2026, night)

- **The Maelstrom kerb is fixed**: the city's ground stood through the banked road's inside kerb for three rows. `clearRows` on Solstice now covers the Maelstrom and the 230 rows of coil after the part that bears its name. `tools/check-known.json` has no open defects.


### 2026-12-09 · 4l · The game is its own worker; props made off the page; sea surf on; lake waves; anchors everywhere (9 December 2026, later)

- **Sea surf is on.** I had left it off (`surf: false` on the ocean) after a first try that looked wrong, and listed it as "off" instead of fixing it. Looked at properly (`tools/shore-shot.mjs`: stills from over the liquid at the shores nearest the road), the line is where sea meets land on every coast checked on Solstice, Jade Rapids and Leviathan's Wake. `#nosurf` in the address leaves it off, to compare.


### 2026-12-09 · 4n · The circuits' pictures are staged shots, and how each was taken is on record (9 December 2026)

To choose a new shot: `node tools/thumbs.mjs --try <circuit> "<where>" "<where>" …` writes `dist/thumb-try.png`, up to six candidates side by side with their strings under them; copy the one you like into `thumbs.json`. Things learnt choosing these: put the subject in the upper two thirds (the name covers the bottom of a tile); 15 to 40 m to the side and 6 to 14 m up shows the road AND the place; a run-up is what sets a set piece off (the serpent is in Solstice's picture because the cars arrived); the run-up is stepped without drawing, so it takes seconds and comes out the same every time.


### 2026-12-11 · 4aj · A review of every circuit, begun (11 December 2026)

- **Props** (15 rebuilt; the list of the rest is in REVIEW.md part 4): Solstice's `cypress`, `tree`, `bush`, `house`, `stall`, `container`, `lamp` (`world/Props.js`); Cinder's `spire`, `fumarole`, `geyser`, `obelisk`, `lavafall`; Frostbite's `lantern`, `bonfire`. Each keeps its size and its foot. New `lamppile` under Solstice's harbour lamps.

- **Far versions**: a prop may say `lod: true` (a far version even in a kit that has none: Solstice's seven) or `far: (solid) => …` (a hand-made one: Cinder's `spire`, `fumarole`, `geyser`); a prop with a hand-made one is cut into squares from 12 000 triangles a batch (`Scatter`), where others need 60 000.

- CHECKED: `check quick` on Solstice, Cinder, Frostbite: clear. The rebuilt props drawn by themselves and looked at. `device-shot` at all four sizes after the changes: nothing off the glass or out of reach. Frame cost before and after on the three circuits (REVIEW.md).


### 2026-12-12 · 4ak. The review, second sitting: surfaces, contact shade, windows; positions; ~70 props rebuilt (12 December)

- **Windows that are not all alike** (`Geo` `windowOf`, `applyWindows`): a thin lit pane is given a number; the glow
  material makes each brighter, dimmer, warm, cool or dark. Solstice's `block` has a pane for every window.


### 2026-12-12 · 4al. Third sitting: Solstice props rebuilt, spectators, lava puffs, faces the right way (12 December)

- **Solstice: ~40 props rebuilt** by a helper (`Props.js`, `kits/solstice.js`; `Solstice.js` untouched, nothing moved):
  cypress, tree, bush, pod, coral, mushroom, tentacle, jelly, seastack, spire, floatrock, radar, radome, turret, rocket,
  warship, derrick, mast, ctower, island, pier, huts, junk, airship, tent, coaster, grandstand, hoverstand, sunring,
  skylantern, balloonbunch, neon, lighthouse; hand-made far versions for the heavy ones; a materials audit of every part
  (rock is rock, painted steel is metal, concrete where there was brick, wood, cloth). NOT rebuilt: container, lamp, tank,
  stall, x_stall. Seen in the world by me: radar, warship, huts, trees, cypress, grandstand, tent, lighthouse, junk, mast,
  coaster, sky lantern, floating rock.

- **Spectators are people** (they were four boxes of one colour, facing anywhere): legs, a body, a head with hair, arms
  that hang and are thrown up about the shoulder when their owner jumps, own skin and hair, lit by the sun, facing what
  their stand faces (`crowdYaw`). 69 triangles (48 before). `SceneryBase._buildCrowd`. The skaters (`_gliders`) are still
  boxes.

- **Faces the wrong way**: `tools/inside-out.mjs` (every prop: closed shells that face inward, triangles lit from the
  wrong side). Found and fixed: `tubeGeo` (ShowTools) wound every tube inward (Solstice's serpent hoop, the dragon's
  ribs); `Geo.add` now turns the triangles of a mirrored part back. STILL OPEN: Frostbite `trestle`, five braces inside
  out (the local `tie`/`strut` helpers build with a matrix whose scale goes negative when b is left of/below a: swap a
  and b there).

- **Performance**: quality setting `relief` (Low: false): the grain without its relief, one texture look a pixel in place
  of three. Corner shading (`ao`) in the post pass, off on Low.

- Checks on this build: `check quick` clear on all eight; `lap-test boost` PASS, nothing thrown, on all eight;
  fingerprints saved. Start line on High: Solstice 1734k triangles. NOT re-run: float, bury, clash and motion audits.

- Published as `1797046357-23cc` (build name `tpwxm0`).


### 2026-12-12 · 4am. The crowd (12 December)

- `_buildCrowd`: kinds mixed seat by seat (`share`), seats in 300 m squares, a batch of each kind a square, culled by view,
  by distance (1200 m) and swapped for the far shape beyond ~100 m (`_crowdCull`); spectators face what their stand faces
  (`crowdYaw`) or the nearest road. Solstice start line: 1.49 M triangles (1.73 M with every spectator always drawn).


### 2026-12-12 · 4an. Fourth sitting: all eight circuits' props, motion, fighting faces (12 December)

- **Windmill (Solstice)**: the `turn` animation turns whatever lies in a slab of space; the sails were inside the gallery
  (they swept through it) and the gallery's bracket ends lay in the slab and went round with them. Sails now at z = 4.75,
  in front of the gallery, on a longer shaft with a brace; the slab is z = 4.75 ± 0.2 and the prop says so.


### 2026-12-12 · 4ao. The road up close; landmarks keep their shape longer (12 December)

- The owner: "when I am in first person driving from the nose or cockpit .. the road seems kinda low res .. sorta pixelated
  and shiney .. the close up of the road is just not as high res as I'd like". The painted road is 1.75 cm to the texel;
  two metres from a low camera that is eight screen pixels, and its per-texel speckle and the bumps made from it show as
  soft shiny squares. `src/render/RoadDetail.js`: a 256² repeating texture of crushed stone in binder (slope, tone,
  dullness), laid over the road at 37 cm and again, turned, at 1.3 m; within 40 m it varies the road's tone and dullness
  and bends the light stone by stone, within 10 m the painted bumps give way to it, and the road is a little duller there.
  Hooked onto `roadMat` (and a route's tinted clone) behind the shadow system's own hook. Seen before and after from
  0.65 m above the road on Solstice. `BIG=1` on tools/free-shot.mjs takes 1280 x 720 stills.


### 2026-12-12 · 4ap. Far versions are the near ones' shapes (12 December)

- Open: Cinder gantry basket faces (5 m²); weakest far pairs: Solstice tree and bush crowns, Rapids kapok rims and mossrock.


### 2026-12-12 · 4as. Part 6 on every circuit: positions, motion, and the props that were still weak (12 December)

- **Solstice**: the Terrace Hills covered most of Fort Halberd and the west of Meridian City (the fort could not be seen
  from above, and was seen through the hill from the road). The city and the fort now CLAIM their ground: the hills are
  held under their level inside each outline and rise from its edge. Sea things are taken off land, drifting things out of
  hills; houses and barns stand level with deep footings; strewn buildings and vehicles keep a footprint that later ones
  avoid (clash kinds 47 → 8). Frame at the start line 1569k → 1379k (buried props are no longer drawn). `x_stall`
  rebuilt, tree and bush far crowns are the near leaf masses, `lamp` has a far version of its own.


### 2026-12-12 · 4au. Round 7 merged on six circuits; the owner softens "not earth" (12 December)

- **Solstice / Deeps** (review/progress-r7-solstice-deeps.md): the fort rebuilt (tank, hangar, bunker, radar pylon + turning
  `radarhead`, radome, turret, warship, searchlight on a ball joint, floodlight, crane with a load, container), the
  `jet` is an original space interceptor (lifting body, heat-shield belly, sealed canopy, thruster pods, rocket bell;
  I made its parked drive an idle glow: the whole bell mouth was a white disc), jets in two rows nose to a taxiway;
  flying things each keep a height band and every path is walked before use; searchlight beams follow the lamp and never
  reach road. Deeps cliff town: the basalt tint had blackened every pale accent; basalt is now in the walls, with courses,
  lime-wash bands, baked lamp light and a `lamplit` material.


### 2026-12-13 · 4ax. Solstice and Deeps round 8 (13 December, early)

(review/progress-r8-solstice-deeps.md) Solstice: the carrier is nine 26 m bays with bow and stern (it was one section
stretched 236 m), parking rings the interceptors stand on, three deck-edge lifts, sponsons, a rebuilt `island`;
`skybridge` + `skycollar`; `block`; `towercap` built at true scale (plant room, coolers, tank, lit pad; `towercapb`
without the pad where a road passes over); buoy, lamppile, boat; vapour venting from the lifters' spheres and tail;
floating rocks only where they hang 72 m over land (two mushrooms stood inside them). Deeps: volcano, overhang, hangrock,
shade (now `awn`: `sway` slid it off its wall), windsock, slab, cord; signs and shades taken out from under the market's
roof domes. Float audits clean in four strips on both.


### 2026-12-13 · 4az. CHECKPOINT: rounds 8/9 of the last three helpers merged; everything verified on a quiet machine (13 December)

- **Solstice / Deeps round 9** (review/progress-r9-solstice-deeps.md; its own closing checks passed): harbour `huts` and
  `pier` with shared fittings; `mast`, `lamp`, `skylantern`, `container` (white became a grey-blue livery),
  `excavator`; the sun rings no longer pass through each other (nested, pinned at pivots); Deeps `hangrock` and
  `overhang` lit from the lava below (`lakelit` material, colours baked warm under, cool over); `firebowl`; the launch
  pads' vapour now spills along the four blast channels and off the deck (`Solstice._spill`, one draw for all pads).
  Everything of rounds 7–8 was looked at on Medium: nothing broke.


### 2026-12-13 · 4ba. The interceptor (13 December)

- `src/world/Interceptor.js`: `interceptor(s, g, { far, gear, pal, flip })`, the game's own design, one builder for
  Solstice's `jet` (+ `jetfly`, defined, NOT YET PLACED) and the fleet's `fighter` / `fighterfly` (Broadside.js, nose to
  +z: `flip`). One broad blended skin lofted across the span (tables LE, TE, TH, YC by span fraction): a spade nose, the
  leading edge back to the shoulders and then FORWARD along each wing, the trailing edge forward from the drive to the
  tips, the wings leaning DOWN 1.1 m to their tips; gunmetal over a dark belly, a red belt across each wing; faceted
  canopy with a frame, spine, radiator slats; a slot drive in an eight-sided housing with two verniers; tip pods with
  running lights, a small canted fin over each tip, stores, marker lamps. GEAR: three legs with skids folding forward into
  bays between doors; `gear: false` shuts the doors flush (seams only) and lights the drive: the slot white with a row of
  flame tongues (flameGeo), the verniers burning. 2232 triangles near, 1060 far (same builder).


### 2026-12-13 · 4bb. The sea moves; the whirlpool is a funnel; nightfall on Solstice; shader exhaust (13 December)

What the owner said: of the fighters' flame tongues, "low effort and unfinished, why is it just some polygon cones? it even
is clipping through the engines … these are scifi engines, they can be colorful like blue or magenta"; of Solstice at dusk,
"can we just make this the default for when that map is played? but I really cannot see our fighters here at all at night
and the rocket on the launch pad could use some lights shining on it"; of the Maelstrom, "what is wrong with the water
here why is there like.. moving light beams in the water?", "really does not look like a whirlpool to me", "wouldn't a
whirlpool only spin in 1 direction?", and a picture of a funnel: "like this.. is a whirlpool.. also the ocean in general on
this map does it have waves, swells, whitecaps?"; "make the water awesome and improve it, obviously we want good game
performance.. but a still ocean seems unlikely"; of a warship's waterline, "why do you suppose the white edge where the
boat meets the water becomes super thin in some spots?", "ships are not special I want good foam lines on things in
general", "if lava has similar line logic ensure it does not have the same bug".

- **EXHAUST** (`Interceptor.js`, `render/Plume.js`): the modelled flame tongues are gone. `interceptorPlumes(pal, flip)`
  gives three entries for the game's shader plume (`plumes()`: now takes `x`, the slot's direction, and `r2`, a second
  radius, for a flat plume): the slot and two verniers, in the drive's colour (Solstice blue, the fleet magenta). The
  fleet's patrol (`Broadside.js`, each `fighterfly` mover) carries them. Solstice's `jetfly` is still not placed.

- **SOLSTICE AT NIGHTFALL BY DEFAULT**: `WORLD.skyDefault: 'dusk'`; `World.skyName()` = the theme's `sky` (a signature
  sky), else its `skyDefault` unless the player has locked a time of day (`#tod=` sets `settings.values.skyLock`), else
  the setting. A `floodlit` material (`Solstice.begin`, in `sc.mats`): the prop material plus light from above when the
  preset is a night (`uFlood`), used by `rocket` and `jet`. The interceptor has formation light strips (`C.form`). The
  searchlight beams dim when looked at from above.

- **THE SEA** (`render/Ocean.js`, rewritten). Six trains of waves (two swells, four of the wind's; `TRAINS`), each a
  sharpened sine with its slope had analytically; the first four are real shape in the vertex shader (`SEA_LIFT`,
  `seaLift(xz)`) on a mesh of rings that follows the camera (160 round, 7% apart to 1.3 km, 28k triangles: it was 224 and 5%, 53k, in `e437`), all six are
  shading. Each train swells and slackens by one channel of a slow 64² texture (waves come in sets). Ripples and the
  foam's grain: one 256² tiling texture (`seaTextures().ripple`: rg slope, b and a grain), mipped, read three times.
  WHITECAPS where the wind's trains crest together: a core and lace behind it, lit by the sky and the sun (a grey glimmer
  at night). A train finer than the pixels showing it fades (`fwidth`). The sea is drawn AFTER the solid world
  (`renderOrder` 900, as the sky is), so what is behind road and land is never shaded. A world's weather:
  `WORLD.sea = { height, white }` (Solstice 1 / 0.5, Monsoon 1.45 / 0.78, Leviathan 0.85 / 0.42).

- **THE SEA'S CHART** (`SceneryBase._seaChart`, after the contact foam; `Ocean.setCalm`): a 512² or 1024² texture over
  the world: r how far from land or from any prop whose shape crosses the water's level (flat within ~25 m of them, full
  height 85 m further out), g how shallow (the water pales). So every shore's surf, every collar of foam and every boat
  still meets the sea at its level. A world adds what is neither land nor prop with `this.seaCalm.push([x, z, r])`.
  `stats.seaChart` prints its cell size and time (Solstice 12.6 m; ~0.3–0.8 s on the software renderer, in slices).

- **THE LONE SWELLS** (`render/Swell.js`) ride the sea: their vertex shader adds `seaLift` (`o.sea`, the ocean's
  uniforms; `stillSea()` for a world with no ocean).

- **THE MAELSTROM** (`render/Maelstrom.js`, new; `Solstice._maelstrom`): a funnel mesh (`whirlHeight(r)`: a 14 m dish
  125 m across steepening to a 60 m throat, a Rankine vortex's shape), one draw. Everything turns ONE way, faster toward
  the middle (`om`), the pattern wound up in two alternating nine-second phases so it shears without smearing; long thin
  streaks (the sea's grain texture read in polar coordinates, `textureGrad` with the angle's seam avoided), three arms
  wound inward, white at the lip and the throat, a dark hole with a little cold light. AFTER DARK the churned water
  shines (cyan), or the thing is invisible at the map's default hour. The sea is not drawn inside it (`Ocean` `uHole`,
  the world gets the sea as `ctx.ground`), lies flat round it (`seaCalm`), and the sea bed under it is 90 m down
  (`Solstice._island`). No polygon offset on it and its rim tapers to the sea: an offset drew a dark ring at its edge.
  The junks keep 205 m off. The spire and lighthouse that were asked for at its middle (never placed) are gone.

- Do not run `prettier --write src` whole: `src/ui/index.html` and `styles.css` have never been prettier-clean and are left so (formatting them grows
  the build 6 KB and may move the interface). Format the files touched.

- **CLOUDS** (`render/Clouds.js`; a helper's work, then mine after the owner's words on it): "at most half fill a sky
  with clouds"; "larger wider clouds look better then tons of tiny clouds"; of the planet: "don't try to fully avoid
  covering the planets cause that will look unnatural, I just need at least 30% not covered when it is a very cloudy sky
  .. 100% uncovered when the sky is otherwise full of clouds would be weird"; a clear sky may show all of it.
  The helper's half-sky cap is kept (the weather measured against its own blurred self, covers lowered per kind). Its
  clearing round the planet (cover ×0.1) is GONE: the weather crosses the planet's face like the rest of the sky, but the
  deck over the face is broken by ragged, slowly shifting rifts (two sines in the face's own coordinates plus the deck's
  noise), about half its area. Every kind's `cell` is about 1.7 times what it was. Measured with `tools/cloud-cover.mjs`
  (the helper's; kept), High, twelve times over four hours: sky covered at most 46 % (means 26–39 %); the planet's disc
  at least 37 % clear at its worst (dusk), means 82–95 %.

- **CHECKS ON THIS BUILD**: prettier clean (js); `check quick` clear on all eight; `lap-test boost` PASS, nothing thrown
  or leaked: solstice 0.21 ms a frame, dreadnought 0.29, wake 0.19; Solstice: float audit clean in all four strips, bury
  0, clash only the two known by-design pairs, sky audit: rockets and searchlights 0 under road; inside-out clean; zfight
  only the small known ones. Solstice start line, High: 335 draws, 1462k triangles (was 1437k: the sea's mesh).

- Published as `1797136876-e437`. NO HELPERS ARE RUNNING.


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

HOW THE WORK WAS DONE (keep doing it this way). The cloud machine cannot draw (two cores, software): eight helpers rendering at
once took it to load 26 and out of memory. All looking now happens in the owner's Chrome on his PC (RTX 3080 Ti), served by his
XAMPP: `http://localhost/Claude/Solstice%20Rush/<file>.html?r=N#track=<id>&q=high&autostart=race&auto=1&nodr&pump=1`.

- SHARED: TrackMesh (pads on water/glass/road with frames and lamps; launch runways as fittings; gates as trussed arches;
  landing ends with lit nosing and ribbed underside; flyover undersides with girders and lamps; deck plating; pipe hoops;
  the road's own light where dark: `roadSpill` TOPS UP to a set level (the first version multiplied the road's colour and
  turned Solstice's night road white: caught on the card against the old build)); RoadDetail/RoadPaint roughness floor 0.3
  (no white smears); Ground.js lake ice without a grid and a ploughed lane; Extras.js x_gantry (beam, legs, feet), x_boardpost;
  Plume.js exhaust as a soft tinted volume; Beasts.js leviathan rebuilt (10.4k tris), Creatures.js fin calves, Colossus
  smoother; shows/spouts.js columns; shows/broadside.js (the gun's ring and mist were emitted ON THE ROAD at the car: the
  whole-frame grey veil reported as DRE-1; now at the turret); Crowd.js calmer shading.

- Game.js: a `tod=` pin no longer outlives the visit (it was saved with the settings: after a review at noon, Solstice stayed
  at noon from that address).

- Solstice half-pipe stretches s 1100-1300 and 14580-14700 sparse; pitbox back wall; junk sails; x_pier/x_pierhead/x_pierfoot
  (Extras.js) blocky; brown slab structures at s 3360, 12480-14400 (TrackMesh); the s 3480 landing under the headlamp.


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

- THE OWNER'S CALL, untouched: the ringed planet at Solstice's nightfall; the car's cockpit nose; speed lines and motion blur;
  the boost flash (flashFx 0.22); Deeps shaft walls (heatGlow), lava lake pattern and the glow beside s 1980-2460; the town
  street's width (layout); Cinder's vents in the road (layout).

CHECKS ON THE PUBLISHED ROUND-13 BUILD (`1797174501-a313`, 3200102 bytes; over `1797159666-4567`): cloud `check.mjs quick`
all clear on 8 circuits; `lap-test.mjs <id> boost` PASS on all 8 (nothing threw; geometries, textures and heap level from
start to end); on the owner's card `up()` errs empty on all 8 at High. Looked at on the card in the final build: Dreadnought's
Borehole (road mid grey, headlamp pool visible), Wake's Blue Room (road dark blue-grey), Solstice at nightfall (dark road, warm
pool, coloured edge lines). NOT run on the final build: zfight / inside-out / fingerprint tools, q=medium.


### 2026-12-13 · 4bh. ROUND 14 (13 December, evening): decals, fewer triangles, and what a frame really costs. Built on 4bg.

THE MOST IMPORTANT FINDING (helper "perf"): ON HIS CARD THE FRAME IS BOUND BY SCRIPT, NOT BY TRIANGLES OR PIXELS. A quarter of
the resolution changes nothing; half a million triangles fewer changes nothing; what costs is each DRAW the script issues
(about 800-1100 a frame at 4-6 µs; a draw ≈ 8000 triangles, measured). The first merge of this round had 10-25 % fewer
triangles and was 12 % SLOWER. Cause: three.js keeps one vertex-array state per (geometry OBJECT, program); instanced batches of
one prop in different squares shared one geometry object, so every such draw set up all its attributes again (3,281
vertexAttribPointer a frame on Solstice). `SceneryBase._ownGeometry()` now gives each such batch a VIEW of the geometry (same
buffers, nothing copied): GL calls a frame 9,787 → 4,405. FROM NOW ON: count DRAWS and script time first
(`__review.prof(n)`: script and card ms, calls and triangles BY PASS; `__review.feature(name, on)` switches views / shadowFar /
decals / squareLod / crowd / farGlow / zrev / a2c / plainMat inside one loaded page; between two LOADS the time moves ±0.3 ms,
so only A/B in one page can be trusted). `time(120)` with other tabs live is worthless.


### 2026-12-13 · 4bi. ROUND 15 (13 December, night): FEWER DRAWS, the rest of the far flicker, round 14's leftovers and a review of it. Built on 4bh.

THE REVIEW OF ROUND 14 (issues/r15-review.md; a helper that changes no code). Found and cured: the forge's far chimneys lit;
Starfall's solar backs and the convoy containers' corrugation too faint from the road (THE GEOMETRY IS BACK: both round-14
conversions undone); the Solstice monolith's shards hanging free (now on tethers from emitters; its foot spike = three rings of
light); the balloon's basket a cube (wicker, sandbags, a pilot); a pod lantern; the pagoda's and seatwin's far versions.
NOT FAULTS: "a line across the road" = the expansion joints painted into the road texture every 6 m (RoadPaint, deliberate);
the chalet's "red far version" (the near one's red shutters are a companion prop the props sheet does not draw); the snowshed
(joins up in place); the 254-triangle `whale` (placed nowhere; rebuilt anyway); the gorge's "grey wash" = the boost-pad flash
(`at(5800)` puts the car on a pad). THE CROWD: no visible change of shape at 20 px or 8 px on four circuits.
OPEN from it: the first frame after a long camera jump is washed pale (exposure adapting): matters only if a respawn shows it.


### 2026-12-13 · THE PROJECT FOLDER MOVED (13 December, after round 13)

The owner moved the repository to `C:\xampp\htdocs\kales0.github.io\rush` (served by his XAMPP as
http://localhost/kales0.github.io/rush/ ; `index.html` there is the deliverable). EVERY older mention of
`C:\xampp\htdocs\Claude\Solstice Rush` or `http://localhost/Claude/Solstice%20Rush/` in these notes means this new folder
and address. agents/gpu-fix.txt, gpu-review.txt and LAUNCH-r13.md already use the new ones (helper builds:
`agents\builds\w-<name>.html`, git-ignored; resting page `agents/builds/idle.html`); the older r13-*.txt briefs keep the paths
they were run with. The old `project\` folder and root `w-*.html` were not carried over.


### 2026-12-13 · AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)

- STARFALL'S STATION FERRY (props `shuttle`, `shuttlefly`: `ferrySec`/`ferrySkin`/`ferryB` in scenery/Starfall.js). The owner
  of the old one: "too.. simple, blocky, childish.. not sleek .. back fins would do nothing in space .. no elegant curves (I do
  like edges but they are all straight) .. engines not scifi enough, not emitting good light or trails .. round engines
  suggest chemical engines but these people are more advanced". REBUILT as one lifting body: ten chine lines, each a curve,
  through 31 stations (smooth along a strip, a hard edge across a chine: `ferrySkin` gives each strip its own normals); a
  leaf-shaped wing flowing out of the flanks; nothing standing up (no fins, radiators or nacelles); canopy band, spine,
  docking ring, light-line on the wing's edge; THE DRIVE is a slot with emitter vanes in the stern and a seam in each wing's
  trailing edge, and in flight three flat ribbons of light (Plume.js slots, added to each mover). Seen flying from two sides
  and parked on its gear. Starfall start line 3.37 ms. (What he said of that ferry is about that ferry: it is NOT a taste to apply to every other craft.)
  The other ships (Starfall's freighters and convoy, Solstice's interceptors, the Dreadnought's fleet) have NOT been reworked
  to this standard.


### 2026-12-14 · 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

**The kit (world/Geo.js).** The automatic far version used to drop every part under a size, so it dropped the THIN part
that holds something up (a crane's rope, a lantern's hanger, a lamp's post) and left the thing floating. Now a part that is
long and thin is kept (`d[1] < lod.thin` only drops it when its longest side is under `lod.min * 5`), and a builder can
force a part into the far version with `s.held(() => { ... })`. `farFrom` (Solstice, Narrows/Deeps) honours `held` too.
Under the rule a few props have no cheaper far version left (Deeps `hoist`, `monolith`): the near one is drawn at every
distance, no extra draws.

- `fleet` (render/CarModel.js): every car in six BatchedMeshes. **OFF BY DEFAULT.** On his card it took 40-50 draws off a
  grid and still cost 0.1-0.3 ms a frame MORE, script no lower (Solstice start 3.93 against 3.77 ms, s 3000 3.78 / 3.67,
  Deeps start 4.42 / 4.08, Frostbite start 3.89 / 3.77; medians of five, same page, alternated). WHY IS NOT KNOWN (drawing
  the batches first changed nothing). The code and the switch stay; the pictures with it on and off differ by less than two
  frames of the same picture do.

- Cinder: crane / banner / obelisk decals; the cave seen through a mouth from afar; flames at nightfall. Solstice: a diagonal
  crease is left on the plateau's south end. Extras' coarse `roadAbove` check may hide piers on other circuits.
  `Geo._settle` thickens lattice members. Game.js: the player's `shadowProxy` is an empty draw in the seat view. A shared
  `softFlames` hook in SceneryBase instead of one line a scenery. The road's near chunks, pads, rail lights and headlamp
  beams are the draws left.


### 2026-12-14 · 4bk. ROUND 17 (13 December, late; 14 December UTC): what a "card-bound" frame really is, fewer draws and state changes, fire that obeys depth, a review of round 16 and each circuit's weakest things. Built on 4bj. Published `1797222637-7b95` (over `1797215209-03a4`).

- the world's opaque list sorted by shader, then material, then nearest first (`noProgSort`; shader switches 124 → 101 a
  frame at Solstice's start);

- PIERS (world/Extras.js `through()`): the coarse check refused piers where no road passes: Solstice +5, Cinder +6.
  `Solstice._landingPiers` is a no-op now. Deeps' 23 places are HELD BACK (+2.6 % triangles at its start): the owner's call.

- Solstice's plateau crease is a gully the land grid gouges under the descending road (east rim of the bowl): a land
  matter, not seen from the seat.


### 2026-12-14 · (no heading)

### Checkpoint: everything sized in pixels follows the render scale (14 Dec)
Owner: "ok so it was a resolution scale issue? ... if you patched the scale issue would that not have been enough ?", then "I was at 200%". So at 200 % every flake was half as big each way, ON TOP of the hairline streaks; both mattered for him. And the same was true of every other effect drawn as points, on every circuit, since super sampling and the render scale slider went in this morning (my change): sparks (`render/Particles.js`), fireflies/motes (`SceneryBase.js`), Solstice's two point systems, Cinder's air, ships' lights, Veil Mountain's.
DONE: `core/Px.js` exports `PX = { value }`, set to the picture's scale in `Graphics._applyScale` (1 at 100 %, 2 at 200 %, follows dynamic resolution). Those seven shaders multiply their point size by it (`uPxK`); the weather shader's `uPx` is the same object (it was height/1300 for an hour: replaced). At 100 % nothing changes on any screen. Already right and not touched: the puffs at `SceneryBase.js` ~3172 (sized from the picture's height), `Water.js` stamps (not on screen).
CHECKED: `check quick` all 8 circuits clear; in the page, render scale 1 / 2 / 0.5 gives PX 1 / 2 / 0.5 on the weather and the sparks, no shader errors. NOT LOOKED AT by eye at 200 %.
LEAD, not checked: he may have been at 200 % for other things he reported today after the options change (small lights, thin detail). Anything "smaller / emptier / dimmer" reported at 200 % before this build should be re-looked at first.
