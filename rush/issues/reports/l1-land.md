# l1-land: THE LAND READS AS TRIANGLES, every circuit (helper report, written as it goes)

Working copy /home/claude/w-land. Base /home/claude/base-1216d/src.

## Causes found (code read, 16 Dec)
1. GRAIN PER FACE (SurfaceTex.js applySurface, land branch). The land's grain is laid in each FACE's own frame (ud/vd from the
   face normal) and the layer is chosen per face (`abs(fn.y) > 0.8` → ground else rock). So on smooth-lit gentle land the
   texture still breaks at every triangle edge (each face has its own projection), and on slopes near 37 degrees faces flip
   between ground and rock one triangle at a time: triangles drawn by the texture even where the light is smooth.
2. COLOUR PER VERTEX (Terrain.js makeIsland). Rock is blended in by the slope worked out at each 11-13 m corner, so a steep
   corner paints a diamond of rock over the six triangles round it; the strata (sin(h*0.22), a band every 28 m of height) are
   sampled once a corner, which on a steep face is far too coarse: the bands come out as zigzags along the grid.
3. OUTLINES (Terrain.js). Measured on his card (Rapids, live build): half-way along an edge of the grid the true land is more
   than 0.3 m off the drawn triangle in 45% of cells, more than 1 m in 12%, more than 3 m in 3% (max 219 m where the road's
   cut meets a hill). heightAt costs 0.9 us a call there.
4. FLAT SURFACE: one 7 m repeat of the generic 'ground' grain; nothing larger, so from 50 m on the land is one tone per
   triangle-sized patch of vertex colour.

## What was changed (working copy /home/claude/w-land; build on his PC: agents/builds/w-land.html)

### 1. Outlines and creases: the land is cut finer only where it bends (src/world/Terrain.js `makeIsland`)
- Every cell of a land grid is tested half-way along each edge and in its middle against the land's own height function
  (a half-cell lattice of heights, cached per island). Where the true land is more than a threshold off the two triangles,
  the cell is drawn as four cells of half the size (8 triangles); a cell next to a cut one becomes a fan round its middle
  through the shared mid-edge points, so no crack (T-junction) can open. Gentle land keeps its two triangles.
- Threshold rises with distance from the nearest road (new `roadDistance(occ)`: a distance field over the occupancy grid,
  two sweeps, kept on the grid): 0.6 m by the road, 1 m at 200 m, 5 m at 1 km (about a third of a degree seen from the road).
- Cells whose 4x4 block of corners reaches within 0.5 m of the water/sea level are never cut (fitShore and the surf work
  there); the rule uses heights only, so neighbouring tiles agree on their shared edges (no cracks between tiles).
- The grid's corners stay the first (N+1)^2 vertices in the same order (rockface.js `landColour` and anything else that reads
  the colour by grid index still works); new points are appended.
- `meshGround` (SceneryBase) now asks the island (`isl.drawnAt`): the height of the land as drawn, refined cells and fans
  included; before an island is filled it uses the same deterministic rule.
- `_mergeLand` counts a merged land mesh by its grid triangles (`userData.gridTris`), so the land is merged into exactly the
  same meshes as before: NO DRAW ADDED (measured: picture/shadow draws identical with and without, Rapids 3355 drone).
- Switches: `#landrefine=0` in the address (every island), `landRefine` on a world (undefined default; false: never),
  `refine` / `refineK` on an island or `_tilesSteps`.
- Deeps: `this.landRefine = false` (Deeps.js, one line after `this.landSurf = null`): the canyon's walls would gain 282k
  triangles (733k vs 451k land) and looked the same on his card (drone 7288 before/after).
- Triangle cost (whole land, headless counts, grid -> drawn): Rapids 177.7k -> 241.9k; Solstice 95.1k -> 153.9k; Frostbite
  191.6k -> ~245k; Cinder 225.0k -> ~260k; Wake 165.7k -> ~185k; Dreadnought 43.9k -> 43.9k (its land is clipped, none cut);
  Starfall has no land. In one busy view (Rapids drone 3355) the land drawn went 86k -> ~150k in the picture and 102k/112k ->
  159k/182k in the two shadow cascades at the first (0.4 m) threshold; the final threshold (0.6 m, k 0.005) cuts a third
  fewer cells (5719 vs 8545 on Rapids).
- Load: heightAt costs 0.9 us on his card; about 4 more calls per land cell: ~0.3-0.4 s more land building on Rapids,
  time-sliced (not measured as a load time).

### 2. Colour that does not follow the grid (Terrain.js + SurfaceTex.js)
- Each land vertex now also carries its parts (`aLandA` = soil colour and its noise, `aLandB` = rock colour, flag), for land
  whose world uses the land grain (`landSurf`, i.e. Solstice, Frostbite, Rapids, Dreadnought; not Cinder, Deeps, Wake, which
  have their own land shaders and keep the old vertex colour). The legacy `color` attribute is unchanged for everything else.
- In the shader rock is blended in at the PIXEL by the land's smooth normal plus the slow variation (rock from 37 to 54
  degrees; the per-corner colour had 29-46 degrees but measured over 24 m, so a short bank never got it); the strata
  (a band every 28 m of height) are drawn per pixel from the world height. Far ranges keep their own colouring (rangeColour).

### 3. Surface: grain laid without seams, grass, slow variation (src/render/SurfaceTex.js `applySurface`, land branch)
- The land no longer uses the props' per-FACE frame: ground/grass grain is projected from above (one projection, no seam at
  any triangle edge); rock is triplanar by the smooth normal (fourth-power weights, strata level). Which layer it is is a
  per-pixel weight, not a per-face switch (the old `abs(fn.y) > 0.8` choice flipped ground/rock a triangle at a time).
- New surface `grass` (SURF 15, world/Surface.js; SURF_COUNT 16; MAKE.grass): clumps, blades, pale dry blades, gaps; its 4th
  channel is the land's slow variation (smooth fbm). Grass is used where the land's colour is green (by colour, so Solstice's
  mesa/fort/city ground and beaches keep soil grain); bare patches turn the green toward soil; patches of yellower/bluer grass
  every few tens of metres. `landSurf[3]`: a world may name another surface for green land or null for none.
- Slow variation, 41 m a repeat, turned 37 degrees off the grid, strongest from 15 m to 120 m (where the near grain has gone
  to its mipmap average): +-20% tone; a third of that on snow (it read as dirt on Frostbite).
- Looks a pixel: open grass 1 + 3 = 4 (was 3), rock facing one way 4, where layers meet up to 10 (branches only where a layer
  has weight; textureGrad, legal in branches). Program count unchanged (same keys plus the grass index).

### 4. Per-circuit smooth/facet angle (SceneryBase `landShade(m, facet)`)
- `landFacet = [lo, hi]` on a world (cosines; default [0.70, 0.86] as before) becomes the defines LAND_FACET_LO/HI. No circuit
  sets one: nothing seen asked for it (Cinder's and the Deeps' land have their own shaders and are untouched by it). It is
  there for him to choose, e.g. Solstice's mesa more faceted.

## Stills judged from (his card, same camera in live and in w-land)
Saved in this session's tool-results folder (/tmp/claude-tool-results/587b4b8e-.../):
- Rapids seat-ish cam {pos:[-483.5,40,829.5], look:[-470,25,960]}: before ...1797442985410 (flat saturated green, no grain);
  after ...1797443428550 + zoom ...1797443435488 (grass clumps, blades, soil gaps, rock grain on the bank, no orange spots).
- Rapids cam {pos:[-560,95,700], look:[-470,20,960]}: before ...1797442993414, after ...1797443081034.
- Rapids sheet 'high' (9 places): before ...1797442259516, after ...1797443446369 (patchy natural grass at all distances).
- Rapids seat at(5000) after ...1797443552230 (+zoom ...1797443558795): the hill reads as grassy slope, no facets.
- Frostbite drone(9732,high): before ...1797443158727, after ...1797443371222 (+zoom ...1797443379734): snow faintly
  mottled; outlines unchanged (the ridge is far from the road, its threshold is high).
- Solstice drone(451,high): before ...1797443819529, after ...1797443788023: the canyon/mesa walls show finer strata instead of
  big terraced facets.
- Cinder drone(3905,high): before ...1797443192379, after ...1797444759874 (ash plain unchanged; the lighting differs between
  the two loads: Cinder's sky moves, not this work).
- Deeps drone(7288): before ...1797443262014, after ...1797443292416 (same; refinement off).
- Dreadnought drone(6767,high): before ...1797443754235, after ...1797443769358 (same, faint slow variation on the regolith).
- Wake sheet high: before ...1797443215724, after ...1797444810167 (same).

## Checks
- Shaders compile on every circuit (headless program diagnostics: none bad).
- Loads: all 8 circuits come up with no errors on THIS build (errs.mjs run against w-land/dist; only the known UniformsUtils
  warning). NOTE: `tools/check.mjs quick` FAILED deeps "did not come up" because `tools/errs.mjs` has the path
  `file:///home/claude/solstice-rush/dist/index.html` hard-coded: check.mjs in a helper's copy tests the COORDINATOR's dist,
  not the copy's. Worth fixing (errs.mjs should use resolve('dist/index.html') like float-audit.mjs).
- Draws: identical with refinement on and off in the same build (Rapids drone 3355: sh0 60/61, sh1 63/63, picture 305/305).
- Card time: `__gpuBy` totals were dominated by other helpers' tabs (5-7 ms swinging by more than the land's share); the
  land family's own card time stayed 0.2-0.4 ms; not a trustworthy A/B. NOT measured cleanly.
- Float audit (tools/float-audit.mjs, Rapids, this build vs the base src built the same way): the same 7 kinds float in
  both. Base: tuft x1682 (worst 3.8 m), fern x90, mossrock x5, fernnear x1; this build: tuft x1937 (worst 4.8 m), fern x96,
  mossrock x7, cliffvine x1 (7.6 m, -541,39,354), no fernnear. Things placed 15823 -> 15913: the strew test "only where the
  land as drawn is at the land's height" (meshGround vs heightAt) passes in more places now that the drawn land is closer to
  the true land, and some of what it adds lands where the base already floats tufts (high ground round -760,209,1646, under
  hillskin/cliffskin?). NOT TRACED further: pre-existing class, +15% here. Frostbite: only the kit's x_hoop movers (as
  before, not land). Solstice's audit run timed out under the shared lock (not a result).
- NOT verified: Firefox; motion (shimmer of the grass at a distance at speed); his eyes; load time.

## Below the bar, not mine
- Solstice s=451: flat grey triangles floating over the canyon (also in the live build).
- Deeps: the canyon walls along the road show big flat facets (left wall at 7288); they are not changed by this work.
- Rapids: the gorge walls at 6223 are built rock props (lumpy blocks), and `hillskin`/`cliffskin` (props/hillskin.js,
  rockface.js) are the land seen near the road there: they take the new grain but keep their own colours.
- Rapids' jungle palette is a very saturated green (BIOMES.jungle mid 0x2f9a4c): the grain and variation help; the hue is
  the world's choice.

## Text for the docs (ready to paste)
rendering-and-shaders.md (replace the `landShade` entry's last sentences and add):
- THE LAND'S GRAIN AND COLOUR ARE NOT TAKEN FROM THE TRIANGLE (SurfaceTex.js `landGrain`). The owner: "hills and area read as
  weirdly geometric with very visible triangles". The land's grain had been laid like a prop's, in each face's own frame, and
  ground or rock chosen per face: the texture broke at every edge of the 12 m grid. Now ground and grass grain lie flat seen
  from above, rock is laid on three planes by the smooth normal, and ground, grass and rock are weights worked out at every
  pixel from the smooth normal and a slow variation (41 m a repeat, turned off the grid). Where the land says what it is made
  of (`aLandA`/`aLandB`, Terrain.js `parts`) its soil and rock colours are blended by the same weight and the strata are drawn
  at the pixel. Grass (surface 15) where the land's colour is green, with bare patches; on snow the slow variation is a third.
  Cinder, the Deeps and Wake have land shaders of their own and are not changed by this.
- THE LAND IS CUT FINER WHERE IT BENDS (Terrain.js `makeIsland`, `refine`). A cell whose true land is more than 0.6 m off its
  two triangles by the road (more further off: `roadDistance`) is drawn as four, its neighbours as fans through the shared
  points (no cracks; tiles agree). `meshGround` follows (`isl.drawnAt`). Merged as before: no draw added. `#landrefine=0`;
  `landRefine` false on a world (the Deeps). `landFacet` [lo, hi] gives a circuit its own smooth/facet angle (none set).
circuits/rapids.md Open 1: steps "outlines", "colour", "surface" done on every circuit with land (not seen in Firefox or by
him); the angle per circuit is now a value a world may set (`landFacet`), none set.

## Round 2 (coordinator's follow-up): rebase, floaters, checks
- REBASED: fresh copy of the main tree in /home/claude/w-land2 (tar of /home/claude/solstice-rush), my five files three-way
  merged against base-1216d (all clean: SurfaceTex.js, SceneryBase.js, Surface.js, Terrain.js, scenery/Deeps.js). errs.mjs
  is the fixed one (cwd). Build on his PC: agents/builds/w-land.html (rebased). Baseline for every comparison below: a clean
  copy of the main tree built the same way (/home/claude/w-main).
- PROPS ON THE LAND AS DRAWN (SceneryBase `_strewSteps`, new `_drawnNear`): a strewn thing is now put at
  min(land's own height, land as drawn) — on a crest, where the drawn triangles cut under the true height, it stands on the
  drawn land (it used to stand in the air there); in a hollow it is a little sunk as before. Only the HEIGHT follows from this;
  whether a thing is put, and where, is decided on the land's own heights exactly as before (a first try that made `groundAt`
  itself the drawn land reshuffled Rapids' whole layout through the strew's dice: thrown out). Only islands already built are
  asked (`isl.built`): Solstice strews its hills before they are filled, while later land claims can still change them, and an
  early `drawnAt` would have cached heights the land later loses. `isl.exact` is false for land slid onto its outline (`out`).
- THE RAPIDS "FLOATERS" ARE THE HILLSKIN SEEN WITHOUT ITS NEAR LEVEL. The tufts (and the fern/mossrock extras) stand on
  props/hillskin.js's skin, not on the land; the skin is an LOD and the float audit only samples a mesh that is visible, which
  for the skin's near level depends on where the audit's camera happens to be (probe: at -753,1715 the drawn land is 199.86,
  the skin 201.73, its near level `visible:false`). With a measuring copy of the audit that shows every LOD's near level
  (.tmp/fa-lod.mjs: one line added), Rapids gives: MAIN tuft x2 (3.8 m), fish x1; THIS BUILD tuft x3 (4.6 m), cliffvine x1
  (7.6 m), no fish. Official audit (camera-dependent): main tuft x1682/fern 90/mossrock 5; this build 1937/96/7, because the
  skin's spread (`M2`, the most the land stands over the smooth patch within two cells) rises further over its neighbours now
  that the drawn land keeps the crests it used to cut off. RECOMMEND: float-audit should sample every LOD's near level.
  Remaining real difference on Rapids: one more tuft (-760,208,1716) and the cliffvine at -541,39,354 (VeilMountain's vine on a
  ledge; not traced to the end: the cliff drape there differs with the finer land) against one fish fewer.
- Float audit, official, main vs this build: Frostbite identical (x_hoop x2); Cinder identical (x_hoop x5, slab x3); Wake
  identical; Dreadnought identical (boulder x18). Solstice: see the last run below (the earlier run had one more bush, from the
  early-drawnAt staleness now fixed).
- Stills (his card, same cameras, main build w-main.html vs w-land.html): Rapids cam {pos:[-560,95,700],look:[-470,20,960]}
  before ...1797457911703, after ...1797458381043 (same layout, grass grain and variation); Solstice drone(451,high) before
  ...1797457923146, after ...1797458394527 (finer strata on the canyon walls; that frame has motion streaks). Fault box checked
  on the final build (Rapids, after `up` and `cam`: none). Tab closed.
- FINAL RUNS (final source in /home/claude/w-land2, the build on his PC):
  - `node tools/check.mjs quick` (all 8, with the fixed errs.mjs, so it tests THIS build): all clear, 8 circuits.
  - Solstice official float audit: bush x15 (worst 22.3 m at -54,70,1347) against main's x14 (worst 20.1 m). These are
    the skyport's bushes, about 20 m up, and both builds have them. A probe of the same spot in both builds found the island
    under them at different heights in the two loads (groundAt 25.1 in main, 47.8 in this build, nearly the same x,z), and
    the bushes a couple of metres apart. My guess is that the skyport's land moves, so the audit catches it at a different
    moment in each load; I did not check that. Not traced further.
  - Rapids, measuring audit with every LOD's near level shown: tuft x3 (4.6 m) + cliffvine x1, against main tuft x2 + fish x1.
    Official audit (blind to the hillskin's near level): 1937 tufts / 96 ferns / 7 mossrocks against 1682 / 90 / 5.
