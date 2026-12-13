# Rapids (Monsoon Rapids, id `rapids`) — GPU review 2 (after round 12)

Build: index.html (published 1797159666-4567), q=high, owner's RTX 3080 Ti. up(): ready, length 9033 m, 9104 props, 537 draws,
2.58 M tris, 541 calls, errs: [] (empty). Rapids always uses its own `monsoon` sky (Monsoon.js `sky: 'monsoon'`): `tod=night` has
no effect here, so there is no night or dark road on this circuit to judge.
Not listed again (the fixers' own verdicts, issues/rapids-r13.md): G5/RAP-8 terrain facets, plants, RAP-17 karst, aqarch/aqpier
detail, the thin dark needle at s 4110-4150, lagoon props small, trough-water seam at the road.

## V. Do round 12's fixes hold?

- Cliff skin, the gorge s 5600-6060 (RAP-2): HOLDS. Seat at s 5650/5850 and drone at s 5700: both walls are bedded rock in benches
  with moss lines, no flat facets. The beds are very even horizontal bands (reads a little like stacked slabs), but it is rock.
- Cliff skin, the slot s 6350-6550 (RAP-1 slot part): HOLDS. Seat s 6400/6420 and drone s 6350: both walls bedded.
- Cliff skin, the Leap ridge past the lip (RAP-1): DOES NOT HOLD on the right. 'high' and drone stills at s 6550, 6560, 6640:
  the left (south) side of the cut is bedded skin, but the right-hand ridge beyond the slot's end still shows several big
  smooth dark-grey flat triangles with no rock detail, in full view as the car comes out of the slot towards the jump.
- Cliff skin, Skyfall wall beside the climb (RAP-5): HOLDS. Drone s 3800/4000: bedded wall either side of the climb.
- Cliff skin, G4 right cliff s 2340-2460: HOLDS for the cliff itself (drone s 2380/2440: bedded benches). BUT on the LEFT of the
  road at s 2420-2460 (drone s 2440) there is a new-looking fault: long flat grey strips and jagged terrain triangles lying along
  the road, and two thin bent grey slabs rising into the sky like torn ribbons. Not sure what they are (see part A/C).
- Riverstand ends (RAP-F1 / RAPIDS-G2): HOLDS. Alone: stepped ends with stringers, posts and woven slat panels; drone s 20 shows the
  stands with stepped ends. Still below the bar on its BACK: alone from behind, the back is one flat plain olive panel, and the
  roof is one plain flat slab (front, behind, below).
- Millwheel (G16): HOLDS. Alone from front, behind and below: hub, flanges, two rims, spokes, floats. Looks like it works. The floats
  are thin flat single-colour boards.
- Aqueduct trough with water (RAP-6): HOLDS (cam over x -720..-560, z 1685: the trough carries water over the road). Its walls and
  the masonry under it are large smooth grey planes with almost no stone detail (cam from x -560, z 1560 and x -640, z 1640): one
  arch opening is filled by a flat beige textured panel, and a huge curved smooth grey wall has a brick pier stuck on its face.
- Flume trestles reach the channel (RAP-13 / G12): HOLDS. Drone s 4500/4664: the flume stands on trestles all along. Alone, `trestle`
  and `trestlestory` are still two thin beam strips with grey pads below them, apart (from below too).
- G8 slab beside the flume: HOLDS (drone s 4500-4960: no grey slab, the flume on trestles over grass).
- Lagoon fishnets, junks, markers (RAP-10, props/lagoon.js): HOLDS as models (alone, three sides: lift-net on a stilt hut, two-mast
  junk with rigging, a lighthouse marker on rocks; marker rocks are faceted lumps). Seen from the seat: part A.
- stilthouse_linen (G11): HOLDS (alone: two pleated halves with a slit). Still plain untextured white.
- lily (RAP-16), aqpier (RAP-15): HOLD for fighting faces (none seen alone). `aqpier` alone still has a fan of thin wire-like lines
  sticking out of both ends (front, behind, below).
- x_sampan wake rings removed (G6): HOLDS (alone, no rings).
- Banks dressed (RAP-9/10/11/12, `_dress`, `_carry`): HOLDS where seen (drone s 3776, 4960: stones, ferns, blooms by the water).
- RAP-4 rocks in the Veil sheet / cliffvine: COULD NOT FIND anything wrong at sheet scale (not looked at closely).
- SHARED, boost pads (TrackMesh): HOLDS. Drone s 4960: pad in the flume has a white frame with lamps and pink chevrons, lies in the
  surface. From the seat (s 230, 4790, 7030) it reads as a framed pad, not a slab.
- SHARED, launch runways under the hoops s 1380-1440 and 6180-6300 (RAPIDS-G3): HOLDS. No cream band any more; drone s 1390 and
  s 6230 show arches over normal water with faint pale cross-bars on the water at intervals (fine).
- SHARED, launch gates: HOLDS (trussed arches over the run, s 1360-1440, 6170-6280).
- SHARED, landing ends: the Weir/Leap landings seen only at sheet scale (s 6700 drone: landing deck meets the slope cleanly).
- SHARED, flyover undersides: none on the racing line except the aqueduct (above). Not judged.
- SHARED, road at night / in the dark: COULD NOT TEST (fixed monsoon sky, no night).
- SHARED, exhaust (Plume.js): not seen clearly at s 60 (cars too far ahead); not judged.
- SHARED, creatures: birds over the river only (s 7680, 7980), fine at that size.
- SHOW, spouts (shows/spouts.js), run(true) at s 7500-7980: HOLDS. White water columns beside the river, streaked and soft at the
  edges, no cone outline; they stand at the bank, not on the racing line.

## A. The lap from the seat, every 60 m (s 0-9000, 151 stills)

(Note: after `run(true)` the game's camera had flipped to the chase view; the lap was retaken from a fresh load in the cockpit.)
- s 0-180 start: stands, gantry, flags, crowd fine. Speed lines and blur are strong in every still at 300+ km/h.
- s 240-960 Floating Market: open water, the far banks are flat green facets (known, RAP-R1). Lagoon props barely read (known, R5).
  NEW: s 540 and s 660, a dark green shapeless low lump sits on the water right of the line (suspect, part C).
- s 300 and s 7920: flat white/grey blade-like shapes in the sky to the right (s 300) and top-left (s 7920). Not sure: may be birds.
- s 1080-1440 Heron Bend to the hoops: fine; the launch run is clean now.
- s 1560 after the Weir: a long dark flat bar lies across the river ahead at the far edge of the landing (suspect, part C).
- s 1620: the right-hand cliff close to the road is big smooth grey-green triangles (beds start only at s 1680).
- s 1740-1860: Veil approach: right cliff bedded, fine.
- s 1920-2220 Veil Wall: the falling sheet is a blurred white wash. At s 2160 and s 2220 it ends in a hard straight vertical edge with
  blue sky and a strip of green showing through a rectangular gap (a cut-out in the sheet).
- s 2340-2400: above the bedded band, the top of the right-hand cliff close to the road is still large flat triangles.
- s 2460-2760 Lotus Loop: fine. s 2820-3360 Mangrove Twist: fine (s 2880, the land seen upside down through the loop is flat facets).
- s 3480 Oxbow exit: two pale see-through green box-like panels stand either side of the road ahead (suspect, part C).
- s 3540-3960 Skyfall: bedded walls, waterfall, hoops: fine.
- s 4020-4200 top of Skyfall: both edges of the road are flat featureless tan strips at road height; the known dark needle (R4) is
  passed at s 4200 at close range: a tall dark-green plank with a horizontal dark plank sticking out from its foot (left).
- s 4260-4920 Log Flume: water halfpipe fine; pads lie on the walls.
- s 4980-5340 Cloud Tarn: the hillside on the right close to the road is big smooth green facets (a third place, not in RAP-R1).
- s 5040 fork gantry with signs: fine. s 5100-5340 pagodas: fine.
- s 5400-6060 gorge: bedded walls fine; s 5460-6000 the far end is a bright white haze over everything (RAPIDS-G9 still as before).
- s 6240-6300: over the right slot wall a sharp dark wedge of big flat faces stands against the sky (the Leap ridge, part V).
- s 6360-6540 slot and hoops: fine. s 6600-6780 the Leap and descent (known G5).
- s 6840-7080: strong glare, the scene washed out pale (same as G9).
- s 7140-7440: flat open plain, nothing within about 50 m of the road for about 300 m (G10 still).
- s 7500-7980 The Rapids with spouts: fine. s 8040-8700 totems: fine. s 8760-9000 back to the stands: fine.

## B. Drone pass every 250 m (s 0-8750) and extra drones

- s 500/750: a creature on the water in the racing line (green shell with an orange top): this is the dark lump seen from the seat at
  s 540/660; it moves (gone at the retake). A macaw flies over s 500. Fine.
- s 1750: right cliff top over the Veil approach: big flat triangles (as from the seat at s 1620).
- s 2440-2500 (drone and a closer drone at s 2490): long flat translucent green ribbons cross over the road at a slant left to right,
  and strips of hanging vine leaves fill the left side; from the seat at s 2420 they barely show. Not sure what they are (long
  vine/liana strips hung over the road?). Two dark mossy boulders on the right slope there look as if they float. Not sure.
- s 4250: the dark needle at the top of Skyfall (known R4): a tall dark spike, plainly visible from the drone.
- s 4750-5000: the hillsides along the flume are large flat dark facets. s 5500: right of the river, big pale-green pyramid-like
  terrain facets right beside the water (very geometric). s 7215: a pale green flat triangle of terrain on the grass (not a prop).
- s 5750-6500: gorge and slot walls bedded (fine); the slot's end ridge flat faces at s 6500 (part V).
- s 7000: a white flat-winged bird over the river (heron?), fine at speed. s 7750: spouts with soft puffs at their feet, fine.
- s 7215: a single `pier` plank lies on the water at the river edge, joined to nothing (old RAPIDS-G14, still so).
- s 7250-8750: wide flat bare lawns either side with sparse props (G10 still).

## C. Every prop alone (41, front and behind; flying/bridging ones from below)

- Fine or only low-poly (no wrong faces, nothing floating): prayerline, mossrock, kapok, linemast, gantry, cliffvine, reeds, palm,
  sampan, totem, x_sampan, log, logpile, weirstake, fishnet, junk, marker, karst, karsthz, millhouse, x_ahead, x_fork, millwheel,
  x_gantrypad, x_gantryleg, lily, stilthouse_linen. (fern, palm, bloom, bloom_petals, lily_petals: low-poly, known RAP-R2.)
- `riverstand`: back is one flat plain olive panel; roof one flat slab (front, behind, below).
- `trestle` (x46) / `trestlestory` (x39): two thin beam strips with grey pads lying apart under them (front, behind, below). In place
  under the flume (drone s 4500/4664) they read as trestles, so this matters only close up.
- `pier` (x16): one plank laid across a glassy grey box at an angle, not joined to it (front and behind). Seen in place at s 7215 as a
  lone plank on the water.
- `sampan_linen` (x10): a bare white half-cylinder of 20 triangles.
- `x_boardpost` (x2, fork s 5152): a plain disc on a post with two outer rods that stop in the air above the base plate; `x_gantry`:
  plain dark-grey slab sides with bars (reads fine from the road at s 5040).
- `x_gantryfoot`: an L of plates beside the leg, plain.
- `aqfoot` / `aqpier`: small plates float off the ends / thin wire-like lines stick out of both ends (known as RAP-R3; not ranked).
Closer looks: s 540/660 lump = a moving creature (dropped); s 1560 = inside the Weir's gap (tool, dropped); s 2100-2220 Veil;
s 2420/2490 ribbons; s 3480; s 7215; aqueduct from beside (x -720..-560, z 1685).

## D. Ranked list (most noticeable at speed first)

RAPIDS-H1 — s 6240-6300 from the seat (and drone/high s 6500-6640), the slot's end and The Leap.
  Over the right-hand slot wall, and beyond the lip on the right, the ridge is a few big smooth dark flat triangles, a sharp wedge
  against the sky. The left side and the slot walls are bedded; this part is not. Round 12's Leap-ridge fix (RAP-1) does not reach it.
  Method: Rapids.js `_cliffs`, the Leap line (`cliffSkin` seed 9, line from lip+15 m, band [-240, 80]), src/world/props/cliffskin.js.
  KIND: MODEL. SIZE: M. WHOSE: the circuit's own (scenery/Rapids.js, props/cliffskin.js).
RAPIDS-H2 — s 1920-2220, Veil Wall (the wall ride beside the falling water).
  The falling sheet is a flat white smeared wash with no structure. At s 2160-2220 it ends in a hard straight vertical edge, with a
  rectangle of blue sky and green showing past it. A round green lump stays visible at the foot of the sheet all along
  (s 2100, 2200, 2220). Not sure whether the lump is in the water or on the shore behind it.
  Method: Rapids.js `_veil` (the sheet); VeilMountain.js (what grows by it). KIND: MODEL. SIZE: M. WHOSE: own (Rapids.js, VeilMountain.js).
RAPIDS-H3 — s 1600-1660 (right, Veil approach; drone s 1750) and s 2340-2400 (right, above the bedded band).
  The right-hand cliff close to the road still shows big smooth grey-green triangles: at s 1620 before the beds start, and at
  s 2340-2400 on the cliff's upper part above the bedded band.
  Method: Rapids.js `_cliffs` (`cliffSkin` u 1160-1240, band [-20, 190]); no skin before the Veil. KIND: MODEL. SIZE: M. WHOSE: own.
RAPIDS-H4 — s 4020-4200, the top of Skyfall.
  Both edges of the road are flat featureless tan strips at road height for about 180 m, and the known dark needle (RAP-R4) stands
  right beside the road at s 4200: a tall dark-green plank with a horizontal dark plank sticking out from its foot.
  Method: Rapids.js `_carry` (the rock top beside the climb's water). KIND: MODEL. SIZE: M. WHOSE: own.
RAPIDS-H5 — s 4750-5340 (flume hillsides, Cloud Tarn right side) and s 5500 (right of the river).
  Close to the road the hills are big smooth green or dark facets. At s 5500 there are pale-green terrain bumps shaped like pyramids
  right beside the water. These places are not in RAP-R1 (which names s 660-900 and 6660-6800).
  Method: the terrain (ground mesh); unknown. KIND: MODEL. SIZE: L. WHOSE: own scenery / Ground.
RAPIDS-H6 — s 5460-6060 (gorge end) and s 6840-7080 (below the Leap).
  The whole frame washes out to pale white haze and glare, and the far road and walls fade out. Same as RAPIDS-G9; still so.
  Not sure whether this is meant for the monsoon sky. Method: unknown (render/Sky.js `monsoon` preset, or PostFX bloom).
  KIND: LIGHT. SIZE: S. WHOSE: shared (render/Sky.js / PostFX.js), not sure.
RAPIDS-H7 — s 7140-7440 from the seat; s 7250-8750 from the drone.
  A flat open plain: nothing within about 50 m of the road for about 300 m, then wide bare lawns with only sparse props. The round-12
  dressing (`_dress` u 3510-3750) does not show from the seat here. KIND: EMPTY. SIZE: M. WHOSE: own (Rapids.js `_dress`).
RAPIDS-H8 — s 0-180 and s 8880-20, the riverstands at the start and finish.
  The ends are fixed (stepped, woven panels). Behind, the back of each stand is one flat plain olive panel, and the roof is a flat
  single-colour slab from every side. This shows from the drone and from the road where the stands are seen at an angle.
  Method: `riverstand`, scenery/Monsoon.js. KIND: MODEL. SIZE: S. WHOSE: own (Monsoon.js).
RAPIDS-H9 — s 5040-5152, the fork.
  `x_boardpost` (x2) is a plain disc on a post, and its two outer rods stop in the air above the base plate. `x_gantry` has plain
  dark-grey slab sides; from the road it reads acceptably. Method: src/world/Extras.js (`x_boardpost` l.204/421, `x_gantry` l.85/392).
  KIND: MODEL. SIZE: S. WHOSE: shared (src/world/Extras.js).
RAPIDS-H10 — `pier` (x16; s 1872, 6872, 7215, 8209).
  One plank laid across a glassy grey box at an angle, not joined to it. At s 7215 it is a lone plank lying on the river edge.
  Method: Props.js l.2195 `pierNear`. KIND: MODEL. SIZE: S. WHOSE: shared (src/world/Props.js).
RAPIDS-H11 — `trestle` (x46) / `trestlestory` (x39), s 4352-5272.
  Alone (front, behind, below): two thin beam strips with grey pads lying apart under them. In place under the flume they read as
  trestles, so this matters only close up. Method: scenery/Monsoon.js `trestle`/`trestlestory`. KIND: MODEL. SIZE: S. WHOSE: own.
RAPIDS-H12 — `sampan_linen` (x10, the lagoon s 420-900).
  A bare white half-cylinder of 20 triangles, the sampan's awning cloth. Method: Monsoon.js l.1927 `defDyed('sampan', '_linen')`.
  KIND: MODEL. SIZE: S. WHOSE: own (Monsoon.js).
RAPIDS-H13 — s 2440-2500 (drone only).
  Long flat translucent green ribbons cross over the road at a slant, and two dark mossy boulders on the right slope seem to float.
  Barely visible from the seat at s 2420. Not sure what they are (hanging lianas or vine strips?). Method: unknown.
  KIND: OTHER. SIZE: S. WHOSE: unknown.
RAPIDS-H14 — s 3480, Oxbow exit where the asphalt meets the water channel.
  Pale see-through green box-like edges stand either side of the road where the water section starts. Not sure: they may be the water
  ribbon's raised edges drawn translucent. Method: unknown (TrackMesh water edge?). KIND: OTHER. SIZE: S. WHOSE: not sure (src/render/TrackMesh.js?).

Corrections to part V after the closer looks: RAP-4 (Veil): NOT SURE, a round green lump still shows at the foot of the sheet
(RAPIDS-H2). G4: HOLDS for the bedded band, but the cliff's upper part at s 2340-2400 is still flat facets (RAPIDS-H3).

LOOKED FINE: start and finish s 0-180 / 8760-9000 (apart from H8); hoops and launch runs s 1080-1440 and 6120-6420; Lotus Loop
s 2460-2760; Mangrove Twist s 2820-3360; Skyfall climb s 3540-3960; Log Flume s 4260-4920 (pads, trestles); pagodas s 5100-5340;
the gorge walls s 5400-6060; the slot s 6360-6540; The Rapids and spouts s 7500-7980; totems s 8040-8700; boost pads all round.
NOT LOOKED AT: night or dark (Rapids has a fixed `monsoon` sky, so `tod=` has no effect); side routes The Shallows and The Sluice;
exhaust (Plume.js) close up; props in 'motion' or 'far' mode; Medium quality; frame times (`time()`) not measured.
