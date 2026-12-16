# d6: the Deeps' steam mains (report, written as the work goes)

## 1. Cause / state found
- d4's code (wallworks.js ten parts, Deeps.js `_mains`) merged and builds. MEASURED what it lays (headless, `stats.mains`):
  `1 runs, 121 m; 10 bents, 0 loops, 2 valve stations, 0 branches` - ONE run in the whole canyon, at 3672-3792 m, right wall.
  NOTHING at 7168 m (his still), nor in 5000-5660, 6120-6300, 7140-7380, 10380-10740.
  Spans refused: hoist 32, a house 25, too short a row 22, no rock for a bent 19, no wall at its height 11, fall 1, end 1, house seat 1.
- Wall profile (tools/mains-probe.mjs, /tmp/probe1.js): the "walls" are the land heightfield at ~50-60 deg, 40-130 m beyond
  the road's half width; at 15 m over the road the rock is 50-60 m out beyond hw. Houses stand 12-18 m up nearly everywhere,
  so one fixed height (LIFT 15) collides with them; hoists (placed before the mains) refuse a third of the spans.

## 2. Changes so far (session restarted once at this point; work resumed from the copy)
- Deeps.js `_mains`: tried at five heights per wall (LIFTS 15, 11, 19, 8, 24), candidates sorted by length and laid in
  order (fallback when a house or end cannot be seated), a second run on the other wall when it has >= 6 spans of its own;
  runs may go 48 m past a stretch's ends (EXT); a run needs 3 spans (ROW) not 4; per-place refusal tally `mains.byPlace`.
- Deeps.js `_works`: the hoists are still chosen as before (same rng draws) but put up AFTER the mains, and only clear of
  the mains' kept boxes (`_mainsBoxes`).
- wallworks.js: MAINS.K = 1.35, every part laid at K times its built size (live main 3.1 m). Per-length red/blue bands
  removed and the three heat-tint rings at each joint made one (they read as stripes from the road).
- Bents: the posts stand (R+0.6)K behind the axis; arms shorter than that put the posts INSIDE the rock (walls lean back
  ~55 deg). Now refused, and the soundings + clearOfRock test the posts' foot (-4.4K). Effect: arms often > 11 m reach
  (histogram: 959 at 12 m, 429 at 15, 213 at 18): the spans stand off the leaning rock.
- Also (coordinator's request, awning helper's find): awning check `HOUSE = /^cliff(house|hall|tower)(_b)?$/`.
- The coordinator's awning regex alone CRASHES the Deeps (page never ready: "Cannot read properties of undefined (reading
  'some')"): `AWNING_BAYS` has no `_b` keys. The awnings of a `_b` house are hung from the base kind's bays (Narrows.js
  ~2155 `AWNING_BAYS[prop]`), so the host lookup is now `AWNING_BAYS[q.b.prop.replace(/_b$/, '')]`. NOTE for the merge:
  w-awn changes AWNING_BAYS in Narrows.js; this lookup must go with the regex whichever copy wins.
- Sounding window narrowed (a span corner takes the least distance of +-2 soundings, not +-5; up to 24 half-metre move-outs
  instead of 10): the line follows the wall instead of standing off its bulges ('no rock for a bent' 302 -> 72).
- A run whose first span will not seat a boiler house now COMES OUT OF THE ROCK (new prop `pipestart` = `pipeend`'s bends
  the other way, with the same stubs and collars), instead of being dropped. `rockEnd(g, s)` serves both ends.
- Boiler house: a battered basalt PLINTH (10 units down, leaning back 0.62 per unit) so it never stands in the air on the
  slope; the seat now also requires the plinth's foot in the rock, its front walkway in the open (one house had its walkway
  1.1 m in the rock) and its stack clear of the leaning rock (one had it 0.6 m in). The mirrored lettering on the drum
  (stencil decal) replaced by a red band.
- Bends of the ends and the loops: near 16 x 12 segments (were 10 x 6; at K they showed facets on his card).

## 3. Result (his card, build r=604)
`14 runs, 2401 m; 200 bents, 10 loops, 19 valve stations, 1 branch` (was 1 run, 121 m). Runs (side, lift, spans, from s/off,
to s/off, H = boiler house, S = out of the rock): 3576-4080 L (21 spans), 3456-3576 R, 3624-4008 R (16), 5416-5704 L (12) H,
5296-5368 L H, 5128-5224 L, 5360-5672 R (13) H, 6248-6320 L, 6168-6312 R H, 7164-7236 R H, 7260-7380 R (loop), 7328-7400 L,
7136-7208 L H, 10425-10497 L. They stand 50-130 m off the road (the walls are that far).
CLIP CHECK on his card (every solid vertex vs `_hAt`, 0.1 m): wallpipe 282, pipeclamp 200, pipevalve 19, pipeloop 10,
pipeend 14, pipestart 8, branchtee 1: NONE in the rock. pipehouse (above its floor, in front of its back wall): 0 of 6.
COST: all mains instances at near detail 445k triangles, at far 107k (only those within reach are drawn). Draws of the mains
from the driver's seat (`drawsBy`): 3700 m 19 of 478, 5500 m 35 of 337, 6200 m 19 of 505, 7168 m 17 of 331, 7300 m 16 of
294, 10450 m 7 of 362. (Instanced: eleven kinds, near/far/glow per square.) Hoists: 83 stand (the ones where a main runs
are not put up).

## 4. Awnings (coordinator's requests, folded in)
- First request (regex only) crashed the Deeps with the OLD Narrows (no `_b` bays); I bridged it with a base-kind lookup.
- Second request supersedes it: my lookup reverted, `d6-deeps-awnings.patch` applied (HOUSE regex with `_b`, AWNING_SWEEP
  import and clearance box), `src/world/scenery/Narrows.js` copied from w-awn unedited. Awnings: `328 hung, 3 taken down`
  (213 with the bridge). Mains unchanged by it (14 runs, 2401 m).

## 5. Checks (final build, = w-mains.html r=605 on his card)
- `check.mjs quick deeps`: all clear. `lap-test deeps boost`: PASS, 277.1 s, script 0.59 ms a frame (worst 1.16), nothing threw.
- `bury-audit deeps`: pipecorbel x2 at 51-56% (by design: a corbel is a block let 2.2 m into the rock, 0.5 m proud).
  Others listed (cord x17, viapier x2, basaltpier, kiln) are not mains. `float-audit deeps`: no mains part touches nothing
  (only gliderset, movers:sled, movers:x_hoop, pre-existing). `pole-audit deeps`: identical to d4's checked after (14
  pole-like: pilasters/terrace posts 0.5-0.7 m off the walls of the 160 m-wide floor at 6384-7182; none mid-road): the
  poles fix survived the merge.
- My own clip check on his card (section 3): no mains part in the rock.
- NOT verified: Firefox; motion at speed; his eyes. The window of his Chrome is 5048 x 1319, so stills are crops of the
  middle (fov 60), not his 1545 x 784 framing. Old pipes' (base-0615) draws/triangles NOT measured; d4's start state was
  1 run of 121 m (same parts, 1/20 of the length).
- Firefox closing "looking at some pipes along the wall" in the market: nothing in this work bears on it (no crash, no
  errors, the mains are ordinary instanced batches); not investigated.

## 6. Stills (his card), /home/claude/solstice-rush/issues/stills/d6/
before (d4's, old pipes): ../d4/A-before-card-seat-7168.jpg, A-before-card-run-7312-close.jpg, -7312-from-road, -7368-from-road.
after: after-card-seat-7168-final.png (his view: mains with a loop along the right wall ahead, a run on the left),
after-card-bents-7300-close.png (tie beams and raking struts let into the rock), after-card-start-into-rock-7260.png (a run
coming out of the rock through its collars), after-card-boiler-house.png (house on its plinth), after-card-sheet-*.jpg
(chase views at 3640, 3760, 5440, 5600, 6160, 7290). Audit outputs beside them.

## 7. Below the bar, not mine
- 10380-10740: only one short run (3 spans): the right wall there is houses all the way up, the left has short gaps between them.
- The mains stand 50-130 m off the road because the walls do; bigger K or lower lifts would not bring them nearer.
- `_pipes` (Deeps.js) is written but read by nothing.

## 8. For the documentation (ready to paste, place-deeps)
The steam mains (`_mains`, props/wallworks.js) run along the canyon walls in 24 m straight spans, sounded at five heights on
both walls of each stretch (and 48 m past it); 14 runs, 2401 m. Parts laid at MAINS.K = 1.35 (live main 3.1 m). A run begins
at a boiler house (on a battered plinth into the rock) or comes out of the rock through collars (`pipestart`), and ends into
the rock (`pipeend`). Every part is tested against `_hAt`; none is in the rock. Hoists in the mains' stretches go up after
the mains, clear of `_mainsBoxes`. tools/mains-probe.mjs <file.js> evaluates an expression in a loaded Deeps (e.g. 
`__game.world.scenery.mains.byPlace`: why spans were refused, by stretch, wall and height).

## 9. Draws cut (coordinator's request after acceptance)
CAUSE: eleven part kinds, each its near, far and glow shape per square (and the clamp lamps' `flicker` kept their glow out of
the world's light bake): 16-35 draws a frame from the seats.
CHANGE (Deeps.js only): `_mains` no longer places parts; `put` records each (same arguments and handedness rule as
`addBasis`) into `_mainsParts` and the run's list. When a run is laid, `_bakeMains` merges every part's near shape, far shape
and glow, moved into the run's own frame (aDecal filled with 0,0,0,1 where a part has none), into ONE prop
`mainsline_<run>_<k>` placed once (a run over ~500 m would be cut into pieces of ~330 m; none is today: 14 props, one a run).
No far glow and no animation, so the glow joins Scatter's `bakeGlow` (glowBake count unchanged at 17: no extra light draws).
The clamp lamps no longer flicker (steady). `line` in the name: Declash.js skips it (no mains part was in any clash before;
`sc.clash.removed` identical before and after). The awning check reads `_mainsParts` part by part, as before (328 hung,
3 down: identical). Hoists 83, unburied 16, unclumped 44, offRoad 0: identical. Props count 23612 -> 21751 (parts now 14).
DRAWS, his card, `drawsBy(6)` in ONE page (r=606), mains / frame total, before -> after:
  3700 m 19/478 -> 3/462; 5500 m 35/337 -> 4/306; 6200 m 19/505 -> 6/492; 7168 m 17/331 -> 4/321; 7300 m 16/294 -> 2/276;
  10450 m 7/362 -> 1/351. (Frame totals fall by about what the mains saved: the glow bake gained nothing.)
TRIANGLES: a run is near within ~900 m of its middle (Scatter `lodAtOf` for one big copy), so near detail is drawn further
than before: at 7168 the four near runs are ~80k triangles (about ten draws' worth by the 8000 rule, against 13 draws saved).
Per run near/far/glow triangles are in the probe (largest: 78k / 20k / 1.6k).
STILLS (same cameras as before): merged-card-seat-7168.png vs after-card-seat-7168-final.png; merged-card-bents-7300-close.png
vs after-card-bents-7300-close.png: same look. No ms timings (other tabs live).
CHECKS on the merged build: `check.mjs quick deeps` all clear; `lap-test deeps boost` PASS (277.1 s, nothing threw; script
ms not comparable, other helpers were running); bury-audit lists no mains (the two corbels are now inside a whole-run shape,
which is not buried by fraction); pole-audit identical to before; float-audit: no mains part floats (same three pre-existing).
PRICE: the baked shapes are 725k vertices, 41 MB of arrays (near + far + glow), held in the page and on the card, where the
instanced parts were a few hundred kB. Lap-test heap at the end 254 -> 322 MB (on load, used JS heap 257 -> 273 MB; the
rest is in array buffers). A quarter of it is the decal attribute filled in for parts with no decals. If memory matters
more than these draws (the Firefox crash note), the CPU copies could be freed after upload, but the audits read them; NOT done.
Stills of the merged build: merged-card-seat-7168.png, merged-card-bents-7300-close.png. Audit outputs: merged-*.txt.

### 9b. Memory brought down (coordinator: +68 MB not accepted)
CHANGE (Deeps.js `_mainsPiece`, `_mainsRelease`):
- Pieces are written straight into their own typed arrays part by part (no clones, no `mergeGeometries`, no JS-array
  indices): loading leaves no heap of garbage.
- Near and far shapes small: normals Int16 normalized, colours Uint16 normalized (8 bits would band the dark steels:
  colours run 0.011-0.69 linear), aSurf Uint8 (values 0, 1, 5; falls back to float if ever not a byte), aDecal as half
  floats (u, v to 4.3, cell to 30, flag 0/1). Position Float32, index Uint32. 56 -> 33 bytes a vertex. The decal attribute
  stays (one attribute for the whole piece; halved instead of dropped: dropping it for some parts means two shapes, two draws).
  Glow stays plain float (the world's light bake reads it; ~0.7 MB).
- CPU copies freed after upload (`onUpload`: array = null) for near and far, unless `#keepgeo` is in the address. Tools that
  read prop shapes now pass `&keepgeo`: awning, bury, clip, decal, fingerprint, float, float-band, full, motion, pole,
  prop-census, prop-cost, prop-sheet, ray, see-through, tri-audit, tri-budget, under-props, where-cost, mover-shot,
  mains-probe. Context loss: a capture listener on `webglcontextrestored` rebuilds every piece's arrays from its parts
  before three uploads again (they are freed again after). Verified on his card: arrays back right after restore, freed
  again once drawn, no errors.
MEASURED (headless Chrome, precise memory, after forced GC, every stretch looked at; tools/_heap-d6.mjs):
  pre-merge (instanced parts) 229 MB; merged, compact, freed 230 MB; same with `#keepgeo` 258 MB (29 MB of arrays kept).
  So the baked mains now cost about 1 MB of heap over the instanced parts.
  `lap-test deeps boost` heap is Chrome's coarse bucketed `performance.memory` (no precise flag): pre-merge build re-run
  today 286 -> 286, compact build 286 -> 286 (the 254 and 322 earlier were other buckets; not a usable measure).
  His card, `renderer.info.memory` at 7168 after the six seats: 1102 geometries, 42 textures; 102 of the near/far
  attributes freed, 7.2 MB still held for pieces not yet drawn (freed when first drawn).
DRAWS unchanged (his card r=607): 3700 3/461, 5500 4/307, 6200 6/494, 7168 4/320, 7300 2/276, 10450 1/352.
LOOK unchanged: compact-card-seat-7168.png and compact-card-bents-7300-close.png against merged-card-* ; tiers low and ultra
render the mains right (compact-card-close-q-low.png, -q-ultra.png; medium not looked at).
CHECKS: check quick all clear; lap-test PASS, nothing threw; bury (no mains), pole (identical), float (same 3 pre-existing)
all run with `&keepgeo`. Outputs: compact-*.txt.
NOT MINE, FOUND: after a forced context loss on his card the picture stays dark (speed lines only) with the PRE-MERGE build
too (tested with `WEBGL_lose_context` in my tab, review camera, game running): the game's restore on the Deeps does not
bring the picture back there. tools/context-loss.mjs (headless, start line) says "picture changing" after restore.
