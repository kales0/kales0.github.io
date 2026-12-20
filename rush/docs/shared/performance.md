# Performance: what a frame costs, and every lever that controls it

## Now

Distilled on 15 December 2026 from every note sorted into this file from the old log (all read, none left below), checked
against `src/` as it stands. Where a note and the code disagreed, the code is what is written here. Edit this in place when
something changes. The raw notes by day are in `../archive/`; rounds 14 to 17 (13 and 14 December) are where the measuring was
done. `CLAUDE.md` carries the short form of the first two sections: keep the two in step.

### What the owner has said
- "Performance is king." Frame rate must never change behaviour. (carried; `../02-owner-rules.md`, Part A)
  How the engine keeps the second half: the simulation runs in fixed steps of 1/120 s (`DT` in `game/shared.js`; at most eight
  a frame in `Game.js`, so under 15 frames a second the game runs slow instead of stepping differently); far versions swap by
  where the camera is, never by time; wakes are weighted per metre driven, not per frame (`water-lava-ice.md`).
  Anything scaled by the frame is a fault.
- Carried from his early December notes (substance his, wording not; `../02-owner-rules.md`, 'Performance'): what is on screen
  has priority over anything being loaded; hitches belong behind a loading screen; dense scenery and crowds are batched, not
  drawn one by one; his PC is high-end, the concern is lower-end players, so everything needs a cheaper tier.
- FAR VERSIONS (settled, 12 December): they "need to keep similar shapes so the swapping of models is not super obvious.. the
  flying islands in prix 1 map 1 have less segments far away then closer.. so they go from say 3 or 4 rings to suddenly 8".
- DYNAMIC RESOLUTION (12 December): "with it all off on load I keep a consistent 165fps, so is there a flaw causing it to lower
  when it did not need to?" There was one; see 'Dynamic resolution' below.
- THE OPTIONS THAT CONTROL COST (14 December; the screen itself is in `ui-hud-audio.md`): "dynamic resolution on/off; super
  sampling on/off <-- (when dynamic is on); and when off.. offer options to chose your own scale". Of Medium and Low:
  "anything below high is a blurry mess". Of Low switching bloom and motion blur off whatever his rows say: "it can force them".
- A TRADE HE CANNOT SEE IS NOT BROUGHT TO HIM. Asked whether the dash might be drawn a cheaper way that changes its figures'
  edges by 2 parts in 255: "the cockpit is mine what does that even mean, you made this entire game.. just make a decision
  here". Decided: on (`dashSoft`).
- COST FOR LOOKS (round 14, from the archive of 13 December): he asked to "reevaluate all 'finished' models for where we missed
  opportunities to use decals or textures for improved performance with none or negligible visual fidelity loss but
  performance gains", and during it: "it is important the decal versions are of similar quality to the original, that we don't
  lose too much". So a cheaper version is kept only if it looks the same or better from where the thing is seen, in a
  before and after pair on his card. Decals: `rendering-and-shaders.md` and `DECALS-READY.md`.
- THE COCKPIT HITCH (14 December): "when I toggle cameras mid race I find there is stutter when it switches to cockpit view, why
  is that?" See 'Warm-up'.

### What a frame costs on his machine
Windows, RTX 3080 Ti, 165 Hz (a frame has 6.06 ms), 2560x1440, High quality. He plays in Firefox and has run at 200 % render
scale. EVERY TIMING BELOW WAS TAKEN IN HIS CHROME, at 100 % with dynamic resolution off (`&nodr`): see 'Not verified'.

- THE FRAME IS BOUND BY THE STREAM OF DRAWS AND STATE CHANGES, not by triangles and not by pixels. Each draw the script issues
  costs script time, and the time the timer queries call 'card' is mostly the browser's GPU process working through the same
  stream of draws and of shader and material switches. Measured in round 17: the picture at 1/4 and at 1/16 of the pixels,
  and every mesh at 30 % of its triangles, gave THE SAME card time. Rounds 15 and 16 had read places like Rapids' and
  Frostbite's start lines as 'card-bound' and expected nothing from fewer draws there: that reading was wrong.
- So: FEWER DRAWS AND FEWER SWITCHES make a frame shorter on his card. Fewer triangles and fewer pixels barely do.
- ONE DRAW IS WORTH ABOUT 8000 TRIANGLES (`EXCHANGE` in `world/Scatter.js`, used wherever the engine weighs a draw against
  triangles). Measured at Rapids' start, 13 December: 2990 more draws of a 48-triangle shape cost +8.21 ms (2.75 microseconds
  a draw); 15 million more triangles in one draw cost +5.16 ms (0.34 ms a million). The perf helper's own figure the same day
  was 4 to 6 microseconds a draw. Both are in the notes; the constant in the code is 8000.
- The real pixel costs are few: the post chain (about half of its 0.5 ms), the sky dome, a sea of ice or lava under the world.
- Draws a frame (as `up()` reported them on the merged round-15 build, High): Solstice 874, Deeps 808, Cinder 684, Starfall 482,
  Wake 478, Rapids 429, Frostbite 423, Dreadnought 347. Rounds 16 and 17 took more off (picture and shadow draws down 10 to
  30 %; car draws 84-94 down to 28; Solstice's start 892 to 830 calls in round 16). NOT re-counted per circuit since.
- Frame time, ms, the last QUIET measurement (round 16; High, the tab alone, median of five `prof(60)`; start line / a heavy
  place): Solstice 3.96 / 3.60, Frostbite 3.90 / 4.40, Cinder 4.09 / 3.11, Starfall 3.44 / 2.72, Rapids 3.77 / 4.10, Wake
  3.06 / 3.26, Deeps 4.13 / 4.42, Dreadnought 2.90 / 2.55. All inside 6.06 ms. Which place is 'heavy' was written down only
  for Rapids (1130 m).
- Round 17 was timed while his PC was busy with something else (the same build read 4.6 to 7.3 ms on Deeps within ten
  minutes), so only its back-to-back pairs mean anything, and only as a direction: shorter than round 16 on Solstice,
  Frostbite, Deeps, Starfall and Wake, level on Rapids and Dreadnought, Cinder's start 0.12 ms longer and its heavy place
  shorter. Script time was lower on every circuit (Solstice 2.92 against 3.27 ms, Wake 1.96 against 2.41, Starfall 1.93
  against 2.25). A quiet re-measure was owed and has not been done.
- Start-line triangles on his card after round 14 (single takes): Solstice 3.54 M, Deeps 3.72 M, Frostbite 1.82 M. Round 14
  cut triangles by 15 to 20 %, which helps weaker cards and did nothing on his.

### What actually made it shorter (all on by default; each has a switch so it can be compared in one loaded page)
`F:` means `__review.feature(name, false)`; `P:` means `__perf.<key> = true`; `#` is a flag in the page's address.

- A VIEW OF THE GEOMETRY FOR EVERY BATCH (`SceneryBase._ownGeometry`; F: `views`). three.js keeps one vertex-array state per
  geometry OBJECT and program; batches of one prop in different squares shared one object, so every such draw set up all its
  attributes again (3,281 `vertexAttribPointer` calls a frame on Solstice). Each now has a geometry object of its own over the
  same buffers. GL calls a frame on Solstice 9,787 to 4,405. The same function gives batches without decals a twin material with
  alpha-to-coverage off (F: `plainMat`; the state flipping cost 0.15 ms of script a frame on Deeps). THE LESSON OF ROUND 14: its
  first merge had 10 to 25 % fewer triangles and was 12 % SLOWER, for this reason.
- ONE BATCH A PROP, NOT ONE A DISTRICT (`Scatter._mergeDistricts`; `#merge=0`), and THIN SQUARES MADE COARSER (`coarser` in
  `Scatter.js`; `#coarse=0`). Round 15, with the three items below: draws down 14 to 31 % at start lines; places heavy in
  script 5 to 25 % faster (Rapids at 1130 m: 5.3-5.6 to 4.0-4.3 ms, picture draws 830 to 600).
- THE LAND IN FEWER PIECES (`SceneryBase._mergeLand`; F: `landMerge`; `#landmerge=0`): tiles of one material merged per 1300 m
  square, at most 32,000 triangles a mesh. Deeps had 150 land draws a frame.
- MOVERS OF ONE KIND IN ONE DRAW (`SceneryBase._instanceMovers`, synced each frame by `_moverSync`; F: `moverInst`;
  `#moverinst=0`).
- COARSE SHADOW CASCADES DRAW ONLY CASTERS THAT CAN SHADE THEIR OWN BAND (`world/ShadowFar.js`; F: `shadowDepth`), and a near
  square casts its FAR shape's outline in the coarse cascades and beyond 90 m in the finest, where that saves 3000 triangles
  or more (same file, `MIN_SAVE`; F: `shadowFar`). Rapids' gorge: 1.34 M to 1.02 M shadow triangles a frame.
- THE CROWD: each of its three shapes is ONE BatchedMesh for all nine kinds, 27 draws to 3 (`SceneryBase._crowdBatchOf`;
  F: `crowdBatch`). Measured better on, and kept.
- LIGHTS OF MANY PROPS BAKED INTO ONE DRAW A SQUARE (`Scatter.bakeGlow`, 1000 m squares, at most 60,000 triangles; F:
  `glowBake`; `#glowbake=0`). Deeps' start had 200 glow draws a frame. TRAP: the bake PATCHES THE WINDOW SHADER'S TEXT. It
  looks for the line `float wp = 0.0;` in `render/SurfaceTex.js applyWindows`; change that line and the console warns
  (`bakeGlow: the window shader has changed`) and baked windows lose their pattern's seed.
- THE ROAD (`render/TrackMesh.js`): runs of up to nine far chunks kept merged (`_runSteps`, `RUN_N`; F: `roadRuns`); three near
  chunks merged while all three are near (`NEAR_N`; F: `roadNear`; about 16 MB more memory a circuit); static gates, frames,
  noses and their lights merged per material per 4 km square (`FIX_CELL`; F: `roadFix`).
- THE RIVALS ARE SIX InstancedMeshes, one a material, each holding all four designs; the vertex shader drops the other
  designs' triangles whole (`render/CarModel.js`; F: `fleet`). Car draws 84-94 to 28 a frame. With it on, the triangle count
  that `prof` and `up()` report reads 5 to 17 % high (dropped designs are counted, never rasterised).
- IN THE FRAME ITSELF (`render/Graphics.js`): the opaque list sorted by shader, then material, then nearest first (P:
  `noProgSort`; shader switches 124 to 101 a frame at Solstice's start); the ground drawn after the solid world (P:
  `noGroundLate`; Frostbite's frozen sea 0.24-0.39 to under 0.05 ms, Cinder's lava sea the same); the aurora's noise from a
  4096x1 table (P: `noAuroraLUT`; Frostbite's sky 0.41 to 0.27 ms); the last shadow cascade (300 to 1100 m) redrawn every
  other frame while the camera has turned under 0.6 degrees and moved under 3 m, never after a cut (`_farCascade`; P:
  `noShadowSkip`).
- THE DASH (`CarModel.js`): redrawn and uploaded only when what it shows changes (F: `dashSkip`), and drawn on a canvas in main
  memory (F: `dashSoft`; about 0.45 ms of picture time saved at Cinder's start). The comment above `dashSoft()` still says
  'OFF unless asked': the constructor turns it on, which is his decision above.
- FIRE AS ONE DRAW A CIRCUIT (`world/props/softflame.js`, `softFlames(scenery)`; `__softFlames = false` before loading is the
  old polygons; the shows' fire likewise, `__showFire = false`). The flames cost 0.095 to 0.038 ms at Cinder's start once
  values were computed once a ray. Since round 17 each pixel of fire takes its own depth, so the draw can no longer be
  rejected early by the depth test: that cost was never separated.
- Each crowd square is dealt again only when the camera has moved 6 m (`STEP` in `SceneryBase._crowdCull`): sending the lists
  every 2 m cost 0.2 ms a frame at Frostbite's start (3.33 ms at 2 m, 3.11 at 8 m, 3.09 never).
- THAT NOTHING DRAWN CHANGED was checked with `abFeature` at Frostbite's start for `fleet`, `crowdBatch`, `roadRuns` and
  `glowBake`: on against off differed by less than on against on.
- NEW ON 15 DECEMBER, both measured or bounded: the brightness meter costs 0.005 ms for its pass and 0.02 ms for its read
  (worst 0.1), one frame in eight, by day in a race only (`rendering-and-shaders.md`). The snow-air pass costs nothing while
  no whiteout is up (`sky-clouds-weather.md`); what it costs while one is up was not measured.

### Tried, and it did NOT help (do not repeat)
- FEWER TRIANGLES. Round 14 took 15 to 20 % off every circuit; his frame did not move. Half a million fewer changes nothing.
- FEWER PIXELS. A quarter and a sixteenth of the resolution: the same frame.
- CARS AS BatchedMeshes (round 16): 40 to 50 draws off a grid and 0.1 to 0.3 ms a frame MORE. Why: a three r170 bug
  (WebGLRenderer reads `object.colorTexture`, a BatchedMesh has `_colorsTexture`, so batches without colours re-sent every
  uniform each draw); a BatchedMesh uploads its draw list in every pass; shared materials switched twice; and ANGLE on
  Direct3D 11 has no multi-draw, so one is issued a car at a time anyway. InstancedMeshes replaced them.
- THE COCKPIT DRAWN FIRST in its own nearer depth slice (P: `noNoseFirst`; the `pre` pass in `prof`): no gain on his card
  (4.05 against 4.09 ms at Dreadnought's start, alternated four times). Left on for cards bound by pixels.
- THE POST CHAIN: measured and left. Nothing can be taken without a visible change.
- A SHADOW TWIN WITH ITS OWN CALLBACKS: three.js issues a draw for an instanced mesh of no copies, so each twinned square was
  two draws a cascade. `ShadowFar.js` now hands each square to a cascade in one shape.
- SQUARES TOO SMALL. A draw has its price: a thousand squares of five flowers cost far more than they save. Solstice's 82
  boats were 42 squares, 34 draws a frame at the start. Hence the 60,000-triangle threshold and `coarser`.
- A HEAVIER NEAR MODEL ADDS DRAWS: `coarser` sizes squares by the NEAR triangle count (about 24,000 a square), though most
  copies are drawn far. Known, not changed.
- Deeps' high flag lines took a frame from 531 to 805 draws on their first try; thinned to 329. Cloth strung across a
  canyon is a draw a line: count before and after.
- AUTOMATIC FAR VERSIONS OF PLANTS in light batches: a cruder plant in another green beside the road. Light batches get an
  automatic far version only for kinds built, hut, mass and rock (`LIGHT_FAR_KIND` in `world/PropDef.js`).
- ICE TAKING THE SUN'S SHADOWS cost nothing that could be measured (about 4.1 ms with and without at Frostbite's start;
  `#iceshadow=0` is the old way), so it is no saving to take them away.
- In build code: looking at the clock on every turn of a per-vertex loop was a third of the road mesh's whole cost; looking
  only every eighth turn of a slow loop made a 40 ms step; a count made afresh on each entry to a short loop never learnt.
  Hence one lasting count a loop (`core/Slice.js`).
- Preparing circuits on the main thread behind the menu made the menu stutter (8 December) until every build step yielded by
  the clock and the heavy sums went to workers. In Firefox it still cannot be done: see 'Warm-up'.
- MEASURING MISTAKES: see the traps under 'How to measure'.

### The levers, one by one (file and function; all verified in `src/` on 15 December)

BATCHES AND SQUARES (`world/Scatter.js buildSteps`)
- Props are instanced batches. A batch is HEAVY at 12 or more copies and 60,000 or more triangles in all (`heavyBatch` in
  `world/PropDef.js`), or 8 or more copies and 12,000 triangles of a prop with a hand-made far version. A heavy batch is cut into
  squares of 500 m (320 m when it has a far version and 400,000 triangles or more); each square is a draw, so what is behind
  the camera or outside a shadow cascade is not drawn.
- A prop may ask for its own square size: `cell` in its definition (78 uses). A scenery may set `this.sc.spreadCut` (Deeps:
  700): any batch of 12 or more copies and 6000 triangles strung out further than that is cut into 1000 m squares.
- `coarser`: squares are doubled in width while they hold under 24,000 triangles on average (`COARSE`), never over 32,000 in
  one square (`COARSE_CAP`) nor wider than 8 km. Each copy keeps the swap distance its original square gave it. A scenery can
  exempt props (`sc.coarseSkip`).
- REACH. A square of things under 6 m across with no glow and no hand-made far version is not drawn beyond 240 times their
  size, never nearer than 450 m. A prop may state its own distance: `reach` (123 uses), beyond which nothing of it is drawn;
  `lights: true` keeps its lights at any distance. Deeps' market trim is the worked example (reaches of 200 to 380 m, squares
  of 150 to 240 m): `../circuits/deeps.md`.
- SHADOWS: nothing further than 1200 m casts (`SHADOW_FAR` in `_cull`; the cascades end at 1100 m, `maxFar` in `Graphics.js`).
  A far version casts only from near by: ten times the prop's size, 250 to 600 m (`loShade`; it was 1200 m for all and cost
  Rapids 460,000 triangles and 155 draws a frame).
- QUALITY THINS, IT DOES NOT REBUILD: the full world is always generated; `SceneryBase.setDensity(props, crowd)` draws a share
  of filler props, spectators and weather. Which copies are thinned can differ per square on Medium and Low.
- `__noChunk`, `__noLod`, `__noLightLod` (globals set before loading) switch squares and far versions off, to compare.

FAR VERSIONS (`world/PropDef.js makeLod`, `world/Geo.js withLod`, `Scatter._swap`)
- WHO GETS ONE: every heavy batch, and a light batch of big things (800 triangles a copy or more, 6000 in all) of kind built,
  hut, mass or rock, or of any kind when its far version is hand-made (`wantsFar`). `def(name, fn, { lod: false })` opts a prop
  out (85 uses: props whose far version is never drawn, or that are few and cheap); `lod: true` opts one in.
- THREE WAYS TO MAKE ONE, all from the near one's own numbers, which is his rule above:
  1. Automatic (`withLod({ min: R * 0.05, thin: R * 0.012 })`): the same builder run again, round shapes with half the sides,
     parts too small or thin left out. Kept only if it has 70 % of the near triangles or fewer; otherwise the prop has no far
     version and the near one is drawn at every distance (Deeps `hoist` and `monolith` are such). A long thin part is kept
     (it is what holds something up: at least five times `lod.min` long, however thin), and a builder forces a part in with
     `s.held(() => { ... })`.
  2. `keepShape(builder)` (`world/scenery/Narrows.js`; Deeps' and Solstice's kits): the automatic one WITHOUT halving sides or
     coarsening rocks, so the outline does not jump.
  3. Hand-made: `far: (s, g) => ...` in the definition, usually `farFrom(nearBuilder)` (`world/Props.js` and `Narrows.js`,
     79 uses): the near builder run again leaving out only what is under a pixel at the swap distance. It honours `held`.
     A far version may carry its own glow (`lodGlow`), kept only if lighter than the near glow.
- WHEN IT SWAPS (`lodAtOf`): at six times the prop's size, 120 to 350 m. A LANDMARK (over 30 m, 40 or fewer copies) keeps its
  near shape to nine times its size, 350 to 900 m. Back to near at 0.9 of the distance, so nothing flickers on the line.
- EACH COPY SWAPS AT ITS OWN DISTANCE (`_swap`; `__squareLod = true`, or F: `squareLod`, is the old whole-square rule). A
  square on the line is two draws, and it splits only while the far copies save 8000 triangles or more (16,000 with a far
  glow of its own), with slack each way. Decided by where the camera is, never by time: the frame rate changes nothing.
- `FAR=1 node tools/prop-sheet.mjs <circuit>` draws near and far side by side; `__review.props(list, 'far')` on his card.
- Hand-made far versions of light batches were never drawn before round 14 and some were poor: `carrier`, `haultruck` and
  `cablestation` were switched off until theirs kept what they lost. All three have a hand-made `far:` in the code again; the
  notes record the re-check of the first two only. Judge any new one on his card before keeping it.

THE CROWD (`world/Crowd.js`, `SceneryBase._crowdCull`; the figures themselves are in `general.md`)
- Nine kinds on one frame. By height on the screen: over 20 px the full figure (160 to 230 triangles), 20 to 8 px the plain
  shape (56 to 104), under 8 px a speck of about 35 triangles; a square whose people are under a pixel is not drawn. Sizes are
  read from the camera's own view, so a zoomed camera sees full figures further. Crowd triangles at a start line fell 49 to
  59 %, and round 15 saw no change of shape at the 20 px or the 8 px line on four circuits. F: `crowd` freezes the
  dealing; `__perf.crowdStep` tries another step.

MOVERS (anything a scenery moves each frame: ships, lifts, creatures' parts)
- ONLY PLACED BATCHES GET THE ENGINE'S FAR VERSIONS. A mover is drawn in its near shape from anywhere, unless one of two
  things is done for it: movers that share a shape and a material are drawn as one instanced mesh (`_instanceMovers`, above),
  or its scenery swaps a far shape in its own `tick`. Starfall does the second: `_lodMover(g, prop, d)` (astronauts beyond
  120 m: ten of them at 2,500 triangles each had been drawn in full from anywhere on the lap) and `_ferries` (far freighters
  are one instanced batch of her far shape). No other circuit swaps a mover's shape.

WHAT A PROP MAY COST (before rebuilding a prop there are hundreds of)
- Count x triangles, against the start-line table in `../../REVIEW.md` part 1, and `node tools/frame-cost.mjs high <track>`
  before and after. The first versions of Cinder's three rebuilt props took its frame from 2.08 M to 2.99 M triangles; as open
  tiers and blocks, 2.23 M (an icosahedron rock is 80 triangles, an open seven-sided tier 14).
- That rule is from 11 December, before anything was timed on his card. On his card triangles barely move the frame and DRAWS
  do (top of this file): so also count the squares and draws a new prop adds (`tools/prop-cost.mjs`, `__review.drawsBy`).
  Triangles still matter on weaker cards, which is who the cheaper tiers are for.

THE ROAD (`render/TrackMesh.js`)
- Chunks of about 220 m. Beyond `trackLod` (the quality level's: 220 / 420 / 700 / 1200 m, `setDetail`) a chunk is its distance
  version: every third cross-section, three draws (surface, structure, lights). Straight road leaves out cross-sections
  within 4 mm of the line between their neighbours. (A round 14 note says light strips are one-sided: not found in the code.)
- `farRoad` in a circuit's `meta.theme` (Deeps: 1500; `World._roadCtx`): beyond that many metres only a road's LIGHTS are
  drawn. Deeps' 23 km of road is 103 chunks; this saved 80 draws a frame.

QUALITY LEVELS (`core/Settings.js QUALITY`; applied live by `Graphics.setQuality`, `World.applyQuality`)

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Anti-aliasing samples | 0 | 2 | 4 | 4 |
| Sun shadows | off | one map, 2048 | 3 cascades, 2048, soft | 4 cascades, 4096, soft |
| Corner shading (`ao`) | 0 | 0.5 | 0.7 | 0.8 |
| Motion blur, bloom, light rays | off | on | on | on |
| Surface relief | off | on | on | on |
| Filler props / crowd drawn | 0.5 / 0.4 | 0.8 / 1 | 1 / 1 | 1 / 1 |
| Road full detail to | 220 m | 420 m | 700 m | 1200 m |
| Dynamic resolution's floor | 0.4 | 0.5 | 0.55 | 0.6 |

- THE LEVEL NO LONGER SETS THE PICTURE'S SIZE. Low was held to 1280x720 and Medium to 1920x1080 on any screen and stretched,
  and they forced a scale of 0.75 and 0.9: on his 1440p screen that was most of "anything below high is a blurry mess". Now
  one ceiling for every level, 3840x2160 (`Graphics.resize`). The fields `scale` and `maxPixels` are still in the table in
  `Settings.js` and nothing reads them.
- Low turns bloom and motion blur off whatever the option rows say ("it can force them"); the rows are greyed there.
- The far-pixel resolve (`post.farAA` in `render/PostFX.js`: pixels beyond 150 to 300 m blended 0.8 with last frame) rides in
  the motion-blur pass, so it costs no draw while racing and one more at the start line, when slow, and always on Low.
- The row `Lower quality to maintain performance` (setting `autoQuality`): when the 1.5 s average stays over 25 ms for three checks
  running, with the picture already at its floor or dynamic resolution off, the game drops one level, live (`Graphics
  ._dynamicRes` calls `onStruggle`, `game/Loading.js _stepDown`). Only watched in a race or the menu, fully faded in
  (`gfx.monitor`). A first-boot benchmark picks the starting level (`core/Benchmark.js`).
- TRAP: taking the shadow cascades down on a change of level deletes `onBeforeCompile` from every registered material. His
  report: "if I open the map on high .. switch it to medium manually, then back to high.. the road texture breaks". Any
  shader hook on a registered material must be put back through `Graphics.rehooks` or `addHook` (`rendering-and-shaders.md`).
  `node tools/quality-flip.mjs [track] [sample]` shows it. And test the thing a change touches: the options build of 14
  December was tested for scale and never for a change of level, and threw on the first one.

DYNAMIC RESOLUTION AND RENDER SCALE (`render/Graphics.js _topScale`, `_dynamicRes`, `_applyScale`)
- Settings `dynamicRes` (on by default), `superSample` (off), `renderScale` (1). Dynamic on: the top is the screen's own size,
  or twice it with super sampling. Dynamic off: the picture is drawn at the chosen scale, 50 to 200 %, always.
- Every 1.5 s, from a smoothed frame time: down 0.08 (0.15 over 26 ms) when over 19.5 ms, up 0.05 when under 12.5 ms, never
  below the level's floor. ABOVE the screen's own size it climbs only under 6.5 ms and comes back at 8.5: super sampling is
  never bought with frame rate.
- A HITCH IS NOT A SLOW MACHINE: no frame counts for more than 50 ms toward the average. One long frame (a circuit being
  built, the tab coming back) used to take the picture down a step at once; that was the flaw he asked about. (`_dynamicRes`
  also leaves out frames of 0.25 s or more, but `Game.js` caps the frame time at 0.1 s before it gets there, so that line
  never fires: read from the code.)
- Switched off, the picture returns to the top scale within 1.5 s (it used to stay small for the rest of the session).
- Everything sized in pixels follows the scale through `core/Px.js`.
- It changes the picture's size and nothing else: no behaviour depends on it.

WORKER THREADS (`core/Jobs.js`, `jobs/index.js`)
- A JOB is a name and a plain function of plain data. Pool: one to three workers (cores less one), started from the text of
  the page's own `<script id="game-src">`: the workers run the game's own script, and `src/main.js` serves jobs where there is
  no `document`. So a job may use any code the game has; THE ONE RULE: no module touches `document` or `window` as it loads.
- `runJob`; in a generator build `const r = yield* awaitJob('name', payload)`; `awaitAll(name, payloads)` for one to each
  worker (null for any not done on a worker). Where there are no workers, one fails, one has not answered in ten seconds, or
  a tool drives a build straight through, the same function runs on the page: the result is identical, bit for bit.
- Jobs: `roadPaint`, `contactCut`, `occupancy`, `veinPaint`, `track` (`track/Carry.js`: `dryTrack` / `reviveTrack`), `declash`,
  `props` (prop shapes and their far versions, asked for ahead by `SceneryBase._propsAhead`).
- WHAT CANNOT GO TO A WORKER: anything that makes three.js objects for the scene, and shader compiling. The pattern is always:
  gather plain data here, compute on the worker, build the objects here.
- They start from a blob: URL, which the artifact's host allows. `tools/sandbox-test.mjs` runs the game in a sandboxed frame
  with storage refused, as the host does, and checks that they start.
- F3 in the game shows, beside the frame rate, whether there are workers, what is being prepared and what is kept ready: on
  the live page that line is the proof.

BUILDS IN SLICES (`core/Slice.js`)
- Everything that builds a circuit is a generator that asks one clock: `if (spent()) yield;` between statements,
  `if (spent(SL[k])) yield;` first in a loop. A slice is 1.5 ms. Whoever drives a build calls `began()` before each `next()`.
- NOBODY WRITES THESE BY HAND: `node tools/auto-yield.mjs <file or folder>` after writing world code; `--between <file>
  <function...|--all>` for a long straight-line step. A build step that does not yield shows in `tools/warm-cost.mjs`.
- WHAT A NEW WORLD MUST DO to keep preparation behind the menu smooth: every build step a generator that yields by the
  clock. Generators today: every world's `skyLife`, `extrasLife`, `creaturesSetup`, `buildColossus`; the road mesh's pads,
  noses, grid paint, studs, gates and rail lights; the crowd; the road's quad strips (`pushQuadStrip`); an instanced
  batch's bounds (`instanceBoundsSteps`). `SceneryBase._tolerantSteps` is `_tolerant` for a generator. `yield*
  normalsSteps(geo)` wherever a big mesh's normals are worked out. Where a loop's turns are mostly cheap and now and then
  dear, `if (spent()) yield;` goes straight before the dear call.
- `node tools/prepare-cost.mjs [circuit] [q]` says where a circuit's preparation goes and lists every single build step
  over 5 ms (a step cannot be interrupted, so a long one is a dropped frame however the work is sliced). On 8 December,
  before the workers, Rapids' longest step went 370 to 114 ms and Cinder's 327 to 102 ms, and the longest left on the main
  thread were `skyLife`, `scatter` and `declash`, the scenery constructor, `_land`, the Veil's cliff and pool, `shores`.
  `declash` is a job now and the steps above are generators; NOT re-measured since.
- `render/Grow.js` (`Floats`, `Corners`): growable typed arrays for any builder that pushes vertices. Plain arrays grown by
  `push` were half of the memory outliving a minor collection (308 MB to under 180 MB preparing seven circuits).

WARM-UP: SHADERS, WORLDS AND THE MENU (`game/Warm.js`, `game/Previews.js`, `game/Loading.js`)
- Shader programs are kept for the whole session (`_pinPrograms`, `_keepShaders`): each is compiled once.
- The first load builds one circuit. The other WORLDS are warmed afterwards behind the menu, a quarter of each frame (1.5 ms
  at 165 Hz, 4 ms at 60; `_bgWarmStep`), resting when a frame runs long. `WARM_WHEN_IDLE` is `true` (`game/shared.js`).
- ONLY WHERE THE BROWSER CAN COMPILE SHADERS OFF THE MAIN THREAD (`_quietCompile`: `KHR_parallel_shader_compile`). FIREFOX HAS
  NOT GOT IT, so in his browser nothing is prepared behind the menu: a cup's circuits are prepared when the cup is chosen
  (`prepareCup`, a rush at 28 ms a frame behind a loading screen) and any circuit when it is raced. `firefox.md`.
- A circuit asked for by hand (a round clicked on the cup screen, the course select: `previewNow`) darkens the picture at once
  and is built behind the dark at up to 40 ms a frame. Choosing a cup does not warm the circuit it is about to show.
- A world that leaves the screen behind the menu is put aside whole on the card with its sky (`Previews._parkWorld`): one on
  Low and Medium, two on High and Ultra (`__parkMax` for tools); freed when a race loads or the level changes. Going back
  into a cup then loads nothing (`tools/cupback-test.mjs`).
- The loading screen works through bare yields and lets a frame go only for a progress number or `'wait'`.
- THE COCKPIT: `_precompile` builds the scene with the world camera AND the cockpit group with the cockpit camera, which sees
  its own lights and so needs its own shaders. Before, the first switch to the seat built 6 programs on the spot (77 to 83);
  now 84 from the start and none added by a switch. Six small geometries and a texture still go to the card at the first
  switch. If he feels a hitch on EVERY switch, it is something else: ask which.

PER-CIRCUIT LEVERS (the place they are used belongs in the circuit's file; named here so they can be found)
- Shared, for weaker cards: the sea's mesh went from 53,000 to 28,000 triangles with the same look (`water-lava-ice.md`).
- Rapids: `Monsoon._lazyCull` re-tests a square only when the camera has moved enough (`#debugcull`, `#nolazycull`).
- Cinder: `_caveCull` draws the Crystal Cave's contents only near it; its chartrees, fumaroles, spires, boulders and geysers
  are pooled. Deeps: the nine gliders are one instanced `gliderset` (54 draws to 2). Starfall: hoops, haulers, astronauts,
  convoy, sats and dishes instanced by kind. (From the round-15 notes; only `_lazyCull`, `_caveCull` and `gliderset` were
  looked up in the code.)

### How to measure (and the traps)
- ON HIS CARD, IN ONE LOADED PAGE. `../05-working-method.md` says how a build reaches his Chrome and how `window.__review`
  (`src/game/Remote.js`) is driven; always `&nodr&pump=1`.
- `await __review.prof(n)` (`game/Prof.js`): n frames by hand; script and card ms, draws and triangles BY PASS (update, each
  shadow cascade, the picture, post). The method that held: median of five `prof(60)`, the tab alone.
  - ITS WAIT FOR THE CARD failed until 19 December on the five circuits that meter by day (Frostbite, Cinder, Rapids, Wake,
    Deeps): a light-meter read on its way left three's pixel buffer bound and the wait was refused, so the WALL time there
    was the script's alone. Fixed (`device.finish()`); with the wait, the wall on those five follows the card's time, the
    longer of the two at high. Figures from before for them: tools/baseline/README.md, "The profiler's wait".
- `__review.feature(name, on)`: one thing off and on in the same page. Names: `views`, `plainMat`, `squareLod`, `shadowFar`,
  `shadowDepth`, `landMerge`, `moverInst`, `crowd`, `crowdBatch`, `glowBake`, `farGlow`, `fleet`, `roadRuns`, `roadNear`,
  `roadFix`, `dashSkip`, `dashSoft`, `decals`, `zrev`, `a2c`. It returns the state of every switch.
- `__review.abFeature(s, name)`: the same switch compared pixel by pixel in one frozen moment (proof that nothing drawn
  changed). `__review.drawsBy(n)`: a frame's draws sorted by pass and kind. `__review.time(n)`: plain ms a frame.
- `render/CardProf.js`: `__gpuBy(n)` (card time by family and object), `__abPerf(key)`, `__cardTable(s)` for the `__perf` keys.
- TRAPS:
  - Two LOADS of the same build differ by ±0.3 ms (±0.1 in round 16): only A against B in one page can be trusted.
  - `time(n)` or `prof(n)` with other tabs live is worthless. So is any timing while his PC is doing something else.
  - `__gpuBy` puts a lump of 0.1 to 0.3 ms on WHICHEVER TRANSPARENT DRAW COMES FIRST. The 0.21 ms of Deeps' crack fire was
    that; the mesh itself was 0.001 ms.
  - The 'card' figure is not pixels (see the top of this file). Test by drawing fewer pixels before believing it is.
  - `__review.flicker` moves the camera along the road, so a curving road inflates it, and it varied five-fold from run to
    run: `rendering-and-shaders.md`, 'Why far things flicker'.
  - The cloud renderer is software: its frame times mean nothing, and between two builds only a ratio does (clouds on and
    off, looking across Deeps: 865 against 1083 ms; straight up over Solstice 275 against 515). Its script times swing too
    (Rapids read 2.62 then 0.72 ms in two runs of one build): compare back to back only.
- IN THE CLOUD (counts and script, not frame time): `tools/prop-cost.mjs <id> <s> [q]` (which props a frame draws at a place,
  triangles, squares, and which go into the shadow maps: the tool that found Deeps' costs); `tri-audit.mjs <track> <s,...>`
  (every visible mesh by name); `frame-cost.mjs [q] [circuit...]`; `where-cost.mjs` (its per-kind totals are sound, its
  per-prop column is noise); `lap-test.mjs <id> boost` (script ms a frame, and that geometries, textures and heap are level
  from start to end of a race); `script-series.mjs <track>` (does a frame get dearer through a race); `profile-lap.mjs <track>
  <from sample> [frames]` (the browser's profiler, by file and line); `sky-cost.mjs`; `warm-cost.mjs` (`alloc`, `survive`),
  `warm-steady.mjs`, `prepare-cost.mjs`, `gc-trace.mjs`, `cup-shot.mjs` for preparation; `jobs-test.mjs` and `props-test.mjs`
  for the workers. `tools/prof.mjs` is NOT a profiler (it prints a road's height).
- A first-time hitch: read `renderer.info` (programs, geometries, textures) before and after the action.

### Not verified
- ANY FRAME TIME IN FIREFOX, which is where he plays. Every card timing here is from his Chrome. Whether the timer queries,
  the multi-draw finding or the draw cost are the same in his Firefox is not known.
- ANY FRAME TIME AT 200 % RENDER SCALE. That pixels barely matter was measured at 100 % and below; at 200 % there are four
  times the pixels and nobody has timed it.
- Frame time on Medium and Low on his card (only that they load without errors).
- Round 17 on a quiet machine; draws a frame per circuit since round 15; the cost of fire's per-pixel depth; the cost of
  Rapids' spouts while one stands. Cinder's start read 0.12 ms longer in round 16 than in 15, and again in 17 than in 16
  (the soft flames by the gate, or noise): never separated.
- The skipped far cascade watched while driving through a bend. The crowd's 6 m step watched from the chase camera.
- The far-pixel resolve with interceptors close and in the serpent show. Far shadows from 300 to 1100 m after round 15.
- The cockpit fix on a real card (the cloud's frames are over a second each), and how much of the load-time warm-up
  completes before a race in Firefox (`firefox.md`).
- Firefox in the cloud: the checks ran once in a Firefox 162 installed on 9 December (`tools/firefox-test.mjs`: starts
  clean, workers start, nothing prepared behind its menu). The workspace of 14 December had no Firefox.
- `cablestation`'s far version on his card.
- As of the notes of 13 December he had seen nothing rebuilt in rounds 14 and 15 (the decal conversions and cheaper
  models). What he has judged since is in each circuit's file; no note says he has gone through them.
- The air pass during a whiteout, and the meter in Firefox: not timed.

### Open, from the owner's words
- "anything below high is a blurry mess": the two size causes are gone. What else Medium and Low switch off that softens
  the picture (anti-aliasing, relief, post steps, texture filtering) has NOT been looked at. Comparing High and Medium stills
  at 100 % is the assistant's proposed next step, not something he asked for by name.
- The cockpit hitch is fixed by measurement in the cloud and waits on him (`../NEXT.md`, its list of things not verified on his
  card).

### The assistant's list, NOT his tasks
- A quiet re-measure of every circuit, start and heavy place, with the heavy places written down.
- Draws still to be had: near and far prop glows are not baked (Deeps: 131 glow draws); movers are drawn in their near shape
  at any distance; the road's near chunks, pads, rail lights and headlamp beams.
- Read from the code, not tested: with dynamic resolution on, the picture climbs back only under 12.5 ms a frame, which a
  60 Hz screen never shows (16.7 ms), so there a picture once lowered stays lowered until the level changes or dynamic
  resolution is switched off; and super sampling needs under 6.5 ms, which a 144 Hz screen never shows.
- `Settings.js`: remove the dead `scale` and `maxPixels`. `CarModel.js`: correct the `dashSoft()` comment.
- The garbage collector is the long pause left in a build that slicing cannot cure; `AUDIT.md`'s figures predate the workers.

- THE SKATERS (Frostbite) are one InstancedMesh holding all nine kinds' figures, each copy folding the other eight to a point
  (`SceneryBase._gliders`): 1 draw, 21 k triangles drawn of 185 k submitted; +0.00-0.07 ms picture card time over the lake.
  A BatchedMesh was not used: no multi-draw on ANGLE D3D11.
- THE DEEPS' MAINS: one prop per run (`_bakeMains`), compact vertex types, CPU copies freed after upload (`#keepgeo` keeps
  them for the audits): 1-6 draws at the seats where separate parts drew 16-35; heap unchanged.
