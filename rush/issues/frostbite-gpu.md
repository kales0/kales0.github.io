# Frostbite — GPU review (driver's seat, High, night/aurora light)

Page: index.html, High. `up()`: ready, length 10695 m, 6206 props, 311 draws, 2.42M tris, 711 calls, errs: none.
Part A done: driver's seat every 60 m, s 0-10690 (20 sheets). Part B done (drone every 250 m, after the coordinator's `&pump=1` reload; part-A suspects G3, G6, G7, G9, G10, G11 seen again settled and kept; G12 not seen again and dropped). Part C only partly done: see the end.

## Part A — ranked (most noticeable at speed first)

| id | where | what I saw | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| FROST-G1 | s 2100-4380, Avalanche Chute (~2.3 km) | From the car the chute is 2.3 km of bare half-pipe wall and sky: nothing but the two walls, the blue lip trim and some flat green chevron sheets. Only one sleigh stand is seen (s 3000-3060, 3840-3900, on the lip). The gate flags, boulders and drifts placed beside it are outside the pipe and cannot be seen from the floor. Longest monotonous stretch of the lap. | `_chute()` src/world/scenery/Frostbite.js:3659 (dressing is all outside the pipe) | EMPTY | M |
| FROST-G2 | s 540-1020 and 9300-10690 (sky, both ends of the lap) | Large white flying shapes ("wyrms") read as flat white cut-outs: one even white with no shading, no colour, no detail at any distance. Very large on screen at s 10260-10440 right over the road. Smaller white shapes of the same look fill the sky from s 9300 on. | `_flyer('wyrm','wyrmwing')` Frostbite.js:4340-4357 (model at ~:3027) | MODEL | M |
| FROST-G3 | s 6540-6960, Mirror Lake (ice road) | The road on the lake becomes the same white as the snow and ice around it, streaked; its edges and lines cannot be read; the centre line is a vertical white smear. Nothing near the road for ~400 m either side (far ice blocks and mountains only). | unknown (lake road surface) | PLACE | M |
| FROST-G4 | s 5880-6120, Mirror Lake west shore | EMPTY: flat open ice to both sides, only far ice-block shapes at the horizon, ~250 m with nothing near the road (not in FRO-3/4/5). | — | EMPTY | M |
| FROST-G5 | s 1140-1260, descent off Stormcrown Summit | EMPTY: bare snow fields both sides, nothing near the road for ~150 m. | — | EMPTY | M |
| FROST-G6 | s 1260-1380, 1680-1980, 4860-5040, 5400-5640 (sky, low over the horizon) | The aurora draws as flat closed green ellipses/rings lying just over the horizon behind the hoops and arches, not as curtains: a ring with no cause, repeated on many sheets. | sky 'aurora' (Frostbite.js:4560), unknown which method | LIGHT | M |
| FROST-G7 | s 2820, 3420, 3720, 4020 (chute walls); s 1140, 6180-6300, 10440 (road edges) | Big flat translucent green chevron sheets on the walls/edge: glowing flat parallelograms with no frame or post, read as "glowing rectangles". | unknown (boost/arrow decal?) | MODEL | S |
| FROST-G8 | s 6900-7620, Mirror Lake (mammoth crossing) | Strings of coloured bulbs cross the whole view high over the lake; at road scale no mast at either end is seen in the stills, so they read as floating. Not sure: masts may be just out of frame (check in C). | `garland`/`garland_w` + `garlandpost`, Frostbite.js:1475-1522, `_garland` :4249 | PLACE | S |
| FROST-G9 | s 5460-5640, after the observatory (magenta hoops) | Wide magenta glowing bands lie across the road surface for ~200 m, very bright; no visible source on the road (the magenta hoops are above). Reads as paint of light. Not sure if intended as hoop glow. | unknown | LIGHT | S |
| FROST-G10 | s 2280-2460, 2880-2940, 3480-3540, 4080-4140 (chute), 4440-4680 | A white-hot disc with a large bloom sits in the road ahead at the chute's far end, every ~600 m, whiting out the chute floor. The drone shots (s 2000-4750) show it is the low moon/sun in the sky, so it is not a floating lamp. It is still a blinding blob with the bloom spread across the road. | sky / bloom (PostFX), unknown which | LIGHT | S |
| FROST-G11 | s 120 (just past the start line) | A large blue-and-dark checker pattern lies on the road surface right after the start line, very saturated, reads as a flat texture sheet. | unknown | MODEL | S |

## Part B — drone pass (every 250 m), new items

| id | where | what I saw | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| FROST-G13 | s 5000-8500, Mirror Lake (the whole lake) | The lake ice around the road is a regular grid of bright cyan lines in even hexagon-like cells, the same size everywhere, like a game board. It is seen from the road as cyan lines to both sides. Between the cells are large flat grey-mauve patches with no detail. | frozen-sea ground shader `ICE_FRAG`, src/render/Ground.js:44-75 (`plates()` cracks lit +0.55 cyan, line 61-75) | OTHER | M |
| FROST-G14 | lake and village horizon (s 6500-7500, 9250-10500; also seen from the road at s 6480-7080) | The far mountains are flat white silhouettes with no shading, rock or snow line, like paper cut-outs on the sky. | unknown (backdrop peaks) | MODEL | M |
| FROST-G15 | s 5750-6600, Mirror Lake | The ice blocks out on the lake are plain translucent pale-blue boxes with soft edges. From the road they read as boxes. Not sure if this is `iceberg` (the comment says it was rebuilt as a tabular berg): at drone range they are plain boxes. | `iceberg`? Frostbite.js:617-708 | MODEL | M |
| FROST-G16 | s 750, Summit (right of the road) | Tall radio mast beside the observatory, with a yellow cone-shaped flame at its foot. Not sure: the flame may be a bonfire, but at drone range it reads as a solid yellow cone (polygon fire). | `mast` Frostbite.js:1854; flame unknown | ANIM | S |
| FROST-G17 | s 2250-2500, Avalanche Chute (drone) | Drone stills here are washed white: the chute and snow merge with no edge, and a snow surface seems to lie over the road's line at s 2250. Not sure: it may be the drone camera sitting in fog/snow. Not checked closer (see part C). | unknown | OTHER | S |
| FROST-G18 | s 8250-8500, Powder Rollers entry | The road climbs a near-vertical narrow ribbon straight up the snow slope, with a pale translucent column beside it. Not sure if this is an intended steep ramp or a bad track/land fit. | unknown | PLACE | S |

LOOKED FINE (part B): start and grandstands, summit spiral, Aurora Tube, ice arches, chute outside (gate flags, boulders, stand at s 4000), Serac Sweep, ice palace, Glacier Loop, village s 9000-10500.

## Part C — not finished

The browser session's tab group disappeared during part C (`tabs_context_mcp`: "This session's tab group no longer exists"). My rules forbid creating tabs, so no closer looks and no prop-by-prop pass (`props(null,'',0)`) were done. Names above come from grep only:
- G2 wyrm: `def('wyrm')` Frostbite.js:3030, `def('wyrmwing')` :3115, flown by `_flyer` :4340-4357 (two wyrms circling Stormcrown).
- G13: render/Ground.js `ICE_FRAG` (frozen sea).
- G1: `_chute()` Frostbite.js:3659-3697 places gate flags at hw+5, `_hover` stands every 170 m 34 m out, boulders and drifts, all outside the pipe walls.
- G8: `_garland` Frostbite.js:4249 puts a `garlandpost` at each end, so G8 may be a framing effect (not sure).

LOOKED FINE (part A): start/grandstands s 0-60 and 10620-10690; Summit Spiral wall s 360-1080 (apart from G2); Aurora Tube hoops s 1320-1680; ice arches s 1740-1920; ice palace s 7560-7740; Glacier Loop s 7800-8100; slalom/lift s 8400-8640; village s 9720-10560.

NOT LOOKED AT: part C closer looks and the full prop pass; side routes (Under the Ice, The Low Road, The Slot); 'high' camera.

ALREADY LISTED AND SEEN AGAIN: FRO-1 (mammoths still the old barrel-on-posts model, s 7200-7500), FRO-2 (blue box across road s 5760-5820), FRO-3 (s 8700-9000), FRO-4 (s 4920-5040), FRO-5 (s 9300-9660), FRO-6 (magenta ball, s 5280-5340). (FRO-1 mammoths are also seen as the old model in the drone at s 7250-7500.)
