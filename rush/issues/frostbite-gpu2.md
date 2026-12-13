# Frostbite — GPU review 2 (after round 12; driver's seat, High, default light)

Page: index.html (published build), High. `up()`: ready, length 10695 m, 6594 props, 359 draws, 2.32M tris, 452 calls, errs: none.
Tab rested on idle.html between bouts. Seat stills by `sheet`/`at`; clear-chute stills by a hand-placed camera at seat height on
the road frame (`cam`, 1.3-1.4 m over the floor, after the car had been moved out of the chute so the show was not running).

## V. Do round 12's fixes hold?

| fix (HANDOFF 4bf / r12 log) | where looked | verdict |
|---|---|---|
| Mammoth rebuilt (props/mammoth.js) | cam at Mirror Lake (645.6,12,2864), seat s 7320 | HOLDS: brown woolly mammoths with tusks, curled trunk, ice crystals on the back, irregular skirt hem; they stand on the ice. Note: the hair reads as long flat faceted panels (a shingled skirt of planes) rather than hair, close and at 100 m. Not seen alone (`props` does not list it: "missing"). |
| Chute arches (ice arches in `_chute`) | seat s 3950, 4250 | HOLDS: icicle-hung ice arches span the chute. |
| `chutemast` floodlight gantries | seat s 2700, 2950, 3200, 3450, 3700, 3950; cam s 3440, 3905, 3935; alone front/behind/below | HOLDS: lattice masts on footings, cross-cable with lamps, pennant line and a red banner, seen over the lips from the floor. The banner is a plain flat panel. |
| `snowshed` avalanche galleries | seat s 2450; cam s 2470; alone front/behind/below | HOLDS in place (a timbered roof with lamp row closes over the chute, reads well). Alone: the bent's diagonal braces and cross-stubs end in mid-air beside the posts (do not reach the roof beam or the ground) — not visible from the floor. `props` reports count 0 for it although it is in place (counter only). |
| `chutedeck` spectator decks | seat s 2950, 3700; alone | HOLDS: deck on braced legs over the lip, red-white stand roof seen from the floor at s 3905. Alone it is legs, railings and a platform: plain but sound. |
| `lipfence` snow fence + lamps | cam s 2470, 2840 | HOLDS: fence and lamps run along both lips. |
| Wall bands, wall lamps, distance boards (`_chuteWalls`) | cam s 2470, 2840, 3905 | PARTLY HOLDS: small lamp boxes every ~20 m and the blue/white lip bands read; the strata bands are faint; a distance board was seen only as a tiny dark plate (figures not readable at seat height at 80 m). The wall between remains a big plain grey surface. |
| Avalanche show over the chute (FRO-R1 already listed by the fixers; described here only) | seat sheet s 2200-4250 and three live stills with `run(true)` from s 2000 | AS THE FIXERS SAID: with the show running the driver sees a white roof of snow closing over the chute, a whiteout ahead (the floor readable only ~30-40 m), and none of the dressing above the lips. On the sheet (each still teleports), most stills were clear and only s 2200 was under the roof. A hand camera placed after the show had started (s 2800, 3440) showed the snow layer as a translucent pale sheet with a hard curved edge cutting across the chute below the lips, with the gantry visible through it — a hard-edged membrane, not snow. |
| Chairlift Climb lattice towers + haul rope (props/climb.js) | seat s 8660-9060; cam s 8800 side-up | HOLDS: lattice portals over the road with trusses and the haul rope; the deck no longer floats. |
| Wyrm darker, real wings (FRO-R4 haze already listed) | seat s 800, 1160, 10350; alone front/behind/below | PARTLY HOLDS: at s 800-1160 a grey dragon shape with wings; at s 10350 still pale white cut-outs against the sky (as FRO-R4). Alone: the wing from below is a small membrane with long bare finger-bones sticking out past it like spokes. |
| Iceberg rebuilt | seat s 5950, alone | DOES NOT HOLD for the bar: alone it is a stack of faceted pale-blue slabs with flat white stripes (cartoon look) and a small chunk floating free off its left side. From the road they are far pale blocks. |
| Dressing s 1140 (spikes under the summit descent) | seat s 1160 | COULD NOT FIND from the seat: s 1160 still shows bare snow both sides (the spikes are below the road, out of view). |
| Dressing s 4920 (Slot) | seat s 4960 | HOLDS weakly: one berg and a few far shapes; still sparse. |
| Dressing s 5880 (shore spikes, bergs) | seat s 5770, 5950 | HOLDS at s 5770 (crowded ice-spike clusters both sides); s 5950 still near-empty open ice. |
| Dressing s 9290-9550 (chalets, pines, lanterns) | seat s 9300-9540 | HOLDS: chalets, pines and lamps line the road. |
| Boost pads with frames (TrackMesh) | cam s 3905-3935 (pad in the chute) | HOLDS: green chevron pad with a grey frame. At speed on sheets it still reads as a large green glowing sheet on the wall (s 2450, 3950). |
| Launch gates as trussed arches (TrackMesh) | seat s 5230, 5530; cam s 5180 | HOLDS: trussed hoops; magenta glow bands on the road edges under them remain (s 5530). |
| Landing end with lit nosing, ribbed underside (TrackMesh) | seat s 5770, cam s 5720 (in the Crevasse hoop) | DOES NOT HOLD as a look: from the jump the landing end reads as a flat grey slab standing on a single thin lattice pylon in the middle of the ice. |
| Lake ice without the grid (Ground.js) | seat s 6480-7500 (part A), cam at the lake | HOLDS for the grid (gone; fine white crack lines now). The road on the lake: the centre line and lane marks read, but at seat height (s 6480-6960) the road's edges merge with the lake, which draws as the same streaked blue as the road (see FROST2-H4). |
| Flyover undersides | not met on the main line (none seen) | COULD NOT FIND |
| Road in the dark / roadSpill | default light only (twilight + aurora); road reads dark blue-grey, lit | HOLDS at this light; night not loaded. |
| Exhaust (Plume.js) | not seen on any still (no smoke behind AI cars at s 5180) | COULD NOT FIND |
| Garlands (no change; framing) | seat s 7320, cam lake | HOLDS: garland strings with lamp posts at both ends seen at the lake. |
| Ice spikes `icespike_ns` | alone, seat s 5770 | HOLDS (glassy clusters, textured). |


## A. Whole lap from the driver's seat (every 60 m, s 0-10680; 20 sheets) — notes as read

- s 0-180 and 10620-10680, start grandstands: the crowd in the stands reads as a field of multicolour pixel noise (no figures), on both sides, very visible at the start and finish.
- s 360-480: a tall pale ice obelisk with a translucent pale beam rising from it into the sky (light shaft); reads as a glow with no visible source. Not sure what it is meant to be.
- s 540-1380 and in most open stretches (1200-1380, 1740-1980, 4320-4800, 5640-5880, 6060-6420, 9900-10440): the aurora still draws as closed loops/ellipses and a heart shape low over the horizon, not curtains (s 1380: a heart-shaped closed loop framing the hoops; s 4960, 5770 big closed green ellipses). This was FROST-G6 last round; not in the fixers' left-over list.
- s 720, 960, 6900-6960: whole-frame green wash on a boost pad — the game's boost flash, not a fault.
- s 1140-1380, descent off the summit: bare snow fields both sides, nothing near the road (the round-12 spikes are below the road and are not seen).
- s 2160-4080, Avalanche Chute: with the show running (sheets go down the lap in order) every still is the white snow roof and whiteout; only the green boost pads on the walls (s 2460, 2760, 3360, 3660, 3960) show through, as big glowing green sheets. Clears at s 4140-4320. (FRO-R1, not listed again.)
- s 4020-4080, 4380-4620, 5940-6060: the low sun is a white-hot disc with bloom right over the road ahead (FROST-G10 last round; still).
- s 4380-4620, after the chute: slalom/gate flags at both road edges are plain flat red and blue panels on poles; a plain flat grey slab block stands beside the road (s 4400 cam).
- s 4920-4980 (the Slot): still near empty; a long smooth dark tube shape lies across the horizon.
- s 5640-5770 (Crevasse Leap): the landing end reads as a flat slab on one thin lattice pylon (see V).
- s 5880-6120, Mirror Lake west shore: open flat ice, a few far bergs; ~250 m with nothing near the road (FROST-G4 still).
- s 6180-6420: large pale-blue translucent ice cubes beside the road (s 6360 left: a plain textured box with a white stripe) — read as boxes.
- s 6480-6960, Mirror Lake: the lake and the road on it draw as the same streaked blue (rippled like water at speed); the road edges cannot be read, only the centre line; nothing near the road for ~500 m; far mountains are flat white silhouettes with no rock or shading (FROST-G14 still).
- s 7020-7500, mammoth crossing: mammoths and garland strings read; garlands hang from lamp posts. Fine.
- s 7560-8040, ice palace and Glacier Loop: fine.
- s 8100-8400: open snow fields with low mounds and a few far spikes; sparse but not empty.
- s 8460: `x_gantry` sign gantry with chevron boards over the road: reads.
- s 8520-9060, Chairlift Climb: lattice portals and lift towers read.
- s 9120-10560, village: chalets, pines, lamps; fine. White flying shapes over the village (s 9180-10560) are pale cut-outs (FRO-R4, not listed again).

## B. Drone pass (every 250 m, s 0-10500) — notes

- s 750, Summit: radio mast with a yellow solid cone of flame at its foot (the `bonfire`, FRO-R2: not listed again).
- s 2250-2750: the chute from the drone is a white-out (show running); s 3000-4250 clear.
- s 3250: the avalanche gallery (`snowshed`) seen from above is one flat blue-grey slab with faint seams lying over the chute — no roof structure, snow load or edge detail. Only seen from the drone.
- s 3000-4250: chute gantries, galleries, sleigh/spectator stands, flags and boulders outside the pipe read well from above.
- s 5000-5500: the launch runway on trestles and the gate hoops read.
- s 6500-7500, Mirror Lake: the road on the lake is drawn as dark rippled water-blue with white cracks (not a road surface) between white barriers; the lake beside it is grey-mauve with small coloured dots (camps/fires). Backdrop mountains are flat white silhouettes (FROST-G14 still).
- s 7750-8750: ice palace, Glacier Loop, Powder Rollers, Chairlift Climb read.
- s 9000-10500, village: fine.

LOOKED FINE (B): start, summit spiral, Aurora Tube, ice arches, chute outside, Crevasse approach, ice palace, Glacier Loop, climb, village.

## C. Every prop alone (`props(null,'',0/12/24/36)`, front and 180), plus closer looks

45 props listed by `props` (kit/mover props such as the mammoth and climb towers are not listed). Front and behind; the flying/bridging new
ones (chutemast, snowshed, chutedeck, lipfence, wyrm, wyrmwing) also from below.
- No face the wrong way and no see-through part seen on any prop from front, behind or below.
- `icearch`: alone the sheet shows only two small blobs (its feet?) and no arch, front and behind; IN PLACE (cam s 4340) the arch is whole, translucent ice with icicles and reads well. A sheet artefact of the translucent material, not a fault in the world (not sure why).
- `iceberg` (x30): a small chunk floats free off the main mass (front view); the mass is stacked faceted slabs with flat white bands. From the road at s 6180-6420 (cam s 6300) it reads as stacked translucent boxes.
- `icepalace` (x2): towers are plain prisms and cylinders with cone tops and thin pink glow strips; no windows, buttresses, crenellation or ice texture variation. From the road (cam s 7680) the palace and its towers read as cones and cylinders.
- `garland` / `garland_w`: alone, the bulbs are flat discs (a pale yellow flat ellipse; from behind a flat cyan disc) and the flags flat square cards on sticks. In place at speed they read as coloured dots; fine from the road.
- `snowshed`: braces and cross-stubs end in the air beside the posts (not tied to beam or foot); from above (drone s 3250) the roof is one flat blue-grey slab.
- `wyrmwing`: from below, a small membrane with long bare bones sticking out past it like spokes.
- `x_gantry` (alone: a cage of bars on stilts), `x_gantryleg` (a plain box), `x_pier`, `x_pierhead`, `x_pierfoot`, `x_serac`: plain blocks (x_serac, x_pier* already listed elsewhere; x_gantry reads correctly in place at s 8460).
- `icepier`: a flat octagonal ice slab (plain; minor).
- `lodge`, `lodgestand`, `lodgestair` backs are plain walls (FRO-R2 lists lodge/chalet backs); `bonfire` flame faceted (FRO-R2).
- Looked fine alone: drift, icespike/2/3/4/_ns, boulder, lodgebase (a base slab), chutedeck, chutemast, lipfence, trestle, sledlift, sledhead, sledfoot, sledstand, gantry (start), garlandpost, mast, liftframe, liftstation, liftsheave, liftwheel, liftcable, wreck, observatory, penguin, x_ahead, x_fork, x_boardpost, x_gantryfoot.

Closer looks (cam at seat height unless said): s 60 start (fine; the "pixel-noise crowd" on sheets is the speed blur, not the crowd: dropped);
s 420 (the "light beam" on the sheet is the underside of the spiral road above: dropped); s 1370, 5950 (the aurora reads as ribbons
when the camera is still; the closed loops seen on several sheet stills (s 780, 1160, 4960, 5770) are not reproduced at rest: kept
as "not sure"); s 2470, 2840, 3440, 3905, 3935 (chute, clear); s 4340 (ice arch); s 5720 (landing end); s 6300 (iceberg); s 6700 (lake
road); s 7680 (ice palace); mammoth at the lake.

Note for FRO-R1 (not a new item): a camera placed in the chute after the show had started (s 2800, 3440) saw the snow layer as a
translucent pale sheet with a hard curved edge across the chute below the lips, the gantry visible through it; and the show's
roof is a white ceiling from inside (s 2160-4080 on the in-order sheet). Clear (show not running) the chute reads as a dressed
venue: gallery roofs, gantries, decks, fences, lamps, ice arches.

## D. Ranked list (most noticeable at speed first)

| id | where | what I saw | prop / method, file | KIND | SIZE | WHOSE |
|---|---|---|---|---|---|---|
| FROST2-H1 | s 6480-6960, Mirror Lake | The road on the lake is cracked blue ice of the same colour and texture as the lake beside it; from the seat only the centre line reads, the road edges cannot be seen, and at speed it streaks like water. Nothing stands near the road for ~500 m. | road surface on the ice: unknown (render/TrackMesh.js or render/Ground.js; not sure which draws it) | PLACE | M | shared (TrackMesh/Ground) + circuit dressing |
| FROST2-H2 | s 6480-7500 (big from the lake), 9250-10500 | The backdrop mountains are flat, even white-grey silhouettes with no rock, snow line, shading or haze gradient: paper cut-outs filling the horizon. (FROST-G14 last round; still.) | unknown (backdrop peaks) | MODEL | M | unknown |
| FROST2-H3 | s 5640-5770, Crevasse Leap | From the jump the landing end is a flat grey slab on ONE thin lattice pylon in the middle of the ice: no visible nosing, lamps or ribbed soffit at that range; it looks like it should fall over. | landing end, src/render/TrackMesh.js (~1595-1690) + its trestle | MODEL | M | shared: src/render/TrackMesh.js |
| FROST2-H4 | s 2460, 2760, 3360, 3660, 3960 (chute walls), 6300, 9960, 10200 (banks) | Boost pads laid on the steep chute walls and banks read at speed as huge glowing green sheets sweeping past the side of the screen (the frame is only visible at rest, cam s 3935). | boost pads, src/render/TrackMesh.js | LIGHT | S | shared: src/render/TrackMesh.js |
| FROST2-H5 | s 2100-4380, Avalanche Chute when clear (laps after the show) | Between the dressing, the chute walls are big plain grey surfaces; the strata bands are faint, the wall lamps are small boxes, and the distance boards are tiny dark plates whose figures cannot be read from the floor at 80 m. | `_chuteWalls`, src/world/scenery/Frostbite.js | MODEL | M | circuit's own scenery |
| FROST2-H6 | s 6060-6420 and the lake (`iceberg`, x30) | The icebergs read from the road as stacked translucent boxes (cam s 6300); alone, faceted slabs with flat white bands and a small chunk floating free off the main mass. | `def('iceberg')` src/world/scenery/Frostbite.js:726 (iceberg()) | MODEL | M | circuit's own scenery |
| FROST2-H7 | s 7560-7740 (and 8121, 7913), ice palace | The ice palace's towers are plain prisms and cylinders with cone tops and thin pink glow strips; no windows, buttresses, battlements or carved detail. Prominent from the road. | `icepalace` src/world/scenery/Frostbite.js:1787 | MODEL | L | circuit's own scenery |
| FROST2-H8 | s 4020-4080, 4380-4620, 5940-6060 | The low sun sits right over the road as a white-hot disc with a wide bloom (FROST-G10 last round; still). | sky sun / bloom: src/render/Sky.js or PostFX (not sure) | LIGHT | S | shared |
| FROST2-H9 | s 1140-1380 (summit descent), 4920-4980 (Slot), 5880-6120 (lake west shore) | Empty: bare snow or open ice both sides, nothing near the road for 150-250 m. The round-12 dressing at s 1140 is below the road and not seen from it; s 5880-6120 still near empty. | `_dress` src/world/scenery/Frostbite.js | EMPTY | M | circuit's own scenery |
| FROST2-H10 | s 7020-7500, mammoth crossing | The rebuilt mammoths read as mammoths, but their hair is long flat faceted panels (a shingled skirt of planes), not hair, both close and at 100 m. | src/world/props/mammoth.js (`drape`) | MODEL | M | circuit's own props |
| FROST2-H11 | sky s 540-1200, 9180-10560 (wyrm) | From below, each wing is a small membrane with long bare finger-bones sticking out past it like spokes. (The paleness at range is FRO-R4.) | `wyrmwing` src/world/scenery/Frostbite.js (~3115) | MODEL | S | circuit's own scenery |
| FROST2-H12 | sky, s 780, 1160, 4960, 5770 (sheet stills) | On several seat stills the aurora draws as closed green ellipses with a violet centre low over the horizon. Not sure: with the camera at rest (s 1370, 5950) it reads as open ribbons. | `aurora()` src/render/Sky.js:32 | LIGHT | S | shared: src/render/Sky.js |
| FROST2-H13 | s 2400-3600, chute galleries | `snowshed`: braces and cross-stubs end in mid-air beside the posts; from above (drone s 3250) the gallery roof is one flat slab with no structure or snow load. Not seen from the floor. | `snowshed` src/world/props/chute.js | MODEL | S | circuit's own props |
| FROST2-H14 | s 4380-4620, after the chute | Gate flags at both road edges read at speed as plain flat red and blue panels on poles; a plain flat grey slab block stands at the left road edge (cam s 4400). | `gateflag` Frostbite.js:1575; slab unknown | MODEL | S | circuit's own scenery |
| FROST2-H15 | chute gantries; start; Mirror Lake | Smaller plain parts: the `chutemast` banner is a blank flat panel; `icepier` is a flat octagonal slab; `x_gantryleg` a plain box. | props/chute.js; Frostbite.js; src/world/Extras.js | MODEL | S | circuit props / shared Extras.js |

LOOKED FINE: start and grandstands (s 0-180, 10560-10680); Summit Spiral (s 360-1080) apart from the sky; Aurora Tube (s 1320-1680);
ice arches (s 1620-1980, 3950-4320); the chute dressing when clear (gallery, gantries, decks, fences, arches); launch runway and gate
hoops (s 5100-5580); Crevasse hoop and ice-spike fields (s 5640-5770); mammoth crossing and garlands (s 7020-7500); Glacier Loop
(s 7740-8040); x_gantry s 8460; Chairlift Climb towers (s 8520-9060); village (s 9120-10560). No face the wrong way, see-through or
floating part on any prop alone except the iceberg chunk (H6) and the snowshed braces (H13).

NOT LOOKED AT: night light (`tod=night`) and noon; side routes (Under the Ice, The Low Road, The Slot's alternative); 'high' camera;
props not listed by `props` (mammoth, climb towers) from behind/below (mammoth seen in place only); exhaust (none seen on any still);
the far/near swap of the new chute props (FRO-R3); frame time.
