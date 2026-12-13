# Solstice — GPU review (driver's seat, live Chrome)

Status: PART A (nightfall) DONE, first pass. Noon pass, drone pass and close looks to follow; items will be refined.
Caution: this first nightfall pass was shot before the coordinator's `&pump=1` fix (the tab got 2-3 frames a second), so some stills may not have settled. Items marked (RECHECK) will be shot again.
up(): ready, length 15017 m, props 9461, draws 693, tris 1.91 M, calls 467, errs [] (none).

## Part A, nightfall (default light): items, ranked by what a fast driver sees

| id | where | what I saw | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| SOL-G1 | nightfall; whole lap, worst at s 360-480, 660, 1440, 2160-2460 (corkscrew), 3900-4080, 5460-5880, 8340-8760, 9060-9300 | Motion blur plus radial speed lines smear everything beside the road into rainbow streaks at a steady 290-300 km/h. Crowds and city windows turn into green, orange and pink smears, and through the corkscrew nothing at all can be read. This is the biggest thing a driver sees on this lap. | post effect (fx.blur / fx.speed, src/render/Graphics.js) | LIGHT | M |
| SOL-G2 | nightfall; s 3120-3300 and 6120-6420 (pink ring tunnels) | Each side of the road has a broad flat slab of hot magenta, one flat colour with no detail, much brighter than anything else in the frame ("glowing rectangles"). | unknown (road-edge strip at the neon ring sections) | LIGHT | S |
| SOL-G3 | nightfall; s 4920-4980, 6720-7140, 11880-12180, 12420-12720, 13140-13320 (seen across the sea) | Many plain grey cylinders/drums stand in the sea and on the horizon: bare cylinders with flat tops, the same shape again and again. From the road they read as prototypes. | unknown (possibly `seastack` / tanks; to name in part C) | MODEL | M |
| SOL-G4 | nightfall; s 8100-8160, 8460-8520, 8820 (the loops) | The loop structures are one flat orange band with no small detail (no ribs, bolts or panel lines). | unknown (loop track mesh) | MODEL | M |
| SOL-G5 | nightfall; s 10680-11700 (canyon trench, about 1 km) | The trench walls are pitch black. The road is shown only by its thin cyan edge lines and the headlamp disc, so at night the driver cannot see the walls or what is coming. Nothing is lit near the road for about 1 km (EMPTY at night). The old log called this "plausible at dusk"; at nightfall it is unreadable. | unknown (canyon walls, src/world/scenery/Solstice.js) | LIGHT | M |
| SOL-G6 | nightfall; s 7500-7560 (Lantern Parade) | A long "dragon" or caterpillar made of a chain of plain coloured spheres (red, orange, yellow) that reads as balls on a string. | unknown (parade dragon) | MODEL | M |
| SOL-G7 | nightfall; s 3240-4800 (the city) | The city towers read as boxes with a uniform grid of lit windows that repeats; from the road and blurred they look the same tower after tower. (NEXT says the towers now have podium, piers and crown; those were not visible at night at speed.) | `block` / towers, src/world/Props.js | MODEL | M |
| SOL-G8 | nightfall; s 5220-7860 and 14460, 14820 (sky) | Large white crescents with a ring round them (Saturn-like) hang low in the sky over the sea. Their scale and what they are cannot be read; one sits just above the horizon at s 5280. Not sure whether these are airships, whales or a planet. | unknown (sky: airship / whale?) | OTHER | S |
| SOL-G9 | nightfall; s 4380-4560, 1440-1500, 13020-13080, 13380, 14160 | A white-hot blob of glare sits at the end of the road or on the water, with no source that can be seen. | unknown | LIGHT | S |
| SOL-G10 | nightfall; s 2040, 2940, 4680, 5400, 7740, 14400 | The whole frame washes out to flat grey-white for a moment. Every one of these frames shows the speed jumping (296-342 km/h) with a boost pad underfoot, so this looks like the boost pad's white flash (src/Game.js:422-435 `flashFx`, uniform uFlash in src/render/Graphics.js:343). This explains SOL-1 (s 7740). The flash flattens the whole picture; consider a lighter flash. | `flashFx`, src/Game.js:422-435; Graphics.js:343 | LIGHT | S |
| SOL-G11 | nightfall; s 0 (RECHECK) | The first still was entirely black. Probably the tool's first frame, not settled. | tool? | OTHER | S |
| SOL-G12 | nightfall; s 900-960 | A thin flat panel with an orange outline floats in the sky next to the airship. Not sure what it is (a billboard on the airship?). | unknown | PLACE | S |
| SOL-G13 | nightfall; s 13680-13920 | Behind the blue rings stands a tall vertical sheet of orange streaks, like a wall of light. Not sure if it is a waterfall, a light curtain or blur. | unknown | OTHER | S |
| SOL-G14 | nightfall; s 720-1380 and 14580-14700 | The half-pipe and wall stretches have nothing beside the road for well over 150 m: only sky and black. | unknown | EMPTY | M |

### Re-check after `&pump=1` (nightfall, settled stills of s 0, 360, 420, 1440, 2040, 4440, 7740, 13080, 13740)
- SOL-G11 WITHDRAWN: s 0 now draws properly (start straight). The black frame came from the tool.
- SOL-G1 STAYS, but is milder: once the stills settled, the side crowds at s 360 are less smeared. Radial speed lines still cover most of the frame at 380-420 km/h.
- SOL-G9 STAYS at s 4440 (white glare at the end of the street between the towers). Not seen again at s 1440 or 13080, so those two may have been stills taken before the picture settled.
- SOL-G10 not seen again at s 2040 or 7740, where no boost was in progress. It only happens while a pad's flash is running, so it is a passing effect and ranks low.

## Part A, noon (`&tod=noon`, pump=1): s 0-1560 only (the tab was lost after that, see below)

| id | where | what I saw | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| SOL-G15 | noon; s 300-600 and 1140-1380 (the bay beside the ramp up and under the half-pipe) | The sea is strewn with hundreds of small boats, planks and wreck pieces pointing every which way, like confetti. It is too crowded to read and looks like random debris rather than a harbour. | `boat`, `junk` scattered by `ring(170, 40, 620, …)` and similar, src/world/scenery/Solstice.js:712-736, 2003 | PLACE | M |
| SOL-G16 | noon; s 360-540 (left of the climb) | Big white cylinders lie tilted in the water like toppled bottles. They are plain shapes with no detail, and it is not clear what they are meant to be. Not sure whether this is `lamppile` or `seastack`. | maybe `lamppile` / `seastack`, src/world/scenery/Solstice.js:746-773 | MODEL | M |
| SOL-G17 | noon; s 1140 (looking down from the half-pipe) | Large brown wooden slabs and a post hang tilted above the water and read as floating or disconnected. Not sure: they may be piers seen from above. | maybe `junk` (tilted, Solstice.js:1082) or `pier` | PLACE | S |
| SOL-G18 | noon; s 300-1560 (left bank) | A long strip of saturated purple (crowd or flower beds) reads as one flat purple carpet from the road. | unknown | MODEL | S |
| SOL-G12 (seen again at noon) | noon; s 900 | Seen in daylight: the flat panel by the airship is a brown deck or platform with an orange edge, hanging in the air off the airship's flank. It reads as floating. | unknown | PLACE | S |
| SOL-G3 (seen again at noon) | noon; s 1380-1560 | The plain white or grey cylinders on the far shore are there at noon too. | unknown | MODEL | M |

Noon LOOKED FINE: s 0-240 start straight (stands, crowd, bunting with pennants, checker line); s 480-1080 ring arches and the climb onto the half-pipe; sky and clouds at noon.

Not counted as faults: s 6480-6600 airborne over water (jump gap); s 60 at 0 km/h (tool reset; s 20 was retaken and looked fine); s 7320 `x_fountain` white blob (by design per solstice.md).

LOOKED FINE (nightfall): s 20-300 start straight (stands, lights, bunting at a distance); s 6840-7440 lantern sky over the sea; s 7800-8040 mushroom/coral garden (apart from blur); s 9720-10560 barrel tube rings; s 11760-11820 Ferris wheel and arch; s 14880-14980 the run into the grid.

## WORK STOPPED: the tab was lost
After the first noon sheets, `tabs_context_mcp` reported that this session's tab group no longer existed. When it came back, the group held one tab only (535456588, another helper's deeps tab), and my tab 535456579 was no longer in it. The brief forbids using other tabs and creating new ones, so I stopped there.

NOT LOOKED AT: noon pass for s 1620-14980; Part B (drone pass) at either light; Part C (closer looks, the full props sheet run, naming by find()); a settled (pump=1) nightfall re-shoot of s 60-14940 apart from the nine re-checked above. The SOL-F1/F2/F3 checks were only seen in passing: at noon s 0-240 the bunting showed pennants with swallow-tails and uneven lengths (SOL-F1 looks done from the road, not close up); at nightfall s 10020-10500 the tube pads still showed as bright cyan chevron panels across the rings (SOL-F2: not sure whether a dark plate is there; at night it cannot be seen).

ALREADY LISTED AND SEEN AGAIN: SOL-1 (cause: boost-pad flash, see SOL-G10), SOL-3 (headlamp disc, s 8640-8940 and the whole lap), SOL-4 (s 6720-6780 lit deck after the jump), SOL-6 (floating islands seen at s 8100-8520, not judged close up)
