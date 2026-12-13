# Dreadnought — GPU review (driver's seat, High)

up(): ready, length 10099 m, props 1463 (22 kinds), tris ~1.11M (1.51M after the pump=1 reload), errs: none.
Done: A (s 0-10080 every 60 m, 19 sheets; taken BEFORE the pump=1 fix, so frames could be half-settled), re-check of the
dark/veiled frames after pump=1 (s 900, 1200, 1380, 3120, 3900, 4080, 5880, 6120, 9600), B (drone every 250 m, 0-10000;
0-2000 before pump, the rest after, 500/750/1000/1250 retaken after), C partly: all 22 props seen once on props sheets
(0 and 12) + grep. The closer looks (step 4) were NOT done: my tab (535456584) dropped out of the tab group (tabs_context
said the group no longer existed; a new group holds only one new tab), so I stopped using the browser.

## Ranked list (most noticeable at speed first)

| id | where | what I saw | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| DRE-G1 | s 3600-4200 (rock tube, I think The Borehole); also s 840-1080, 1140-1560 and other space stretches | Road surface almost black. In the tube the whole lower half of the frame is black: only the upper walls and rings show, and the road itself cannot be seen. Elsewhere only the centre dashes and a thin red edge line show. Seen again after pump=1 (s 900, 3900, 4080), so this is not the frame-settling problem. | tube: `_mine` src/world/scenery/Broadside.js:1980 (not sure the tube is this; it is the Borehole by name/place); road lighting unknown | LIGHT | M |
| DRE-G2 | s 1140-1440 (Gun Deck), both sides of the road | From the seat the deck buildings read as plain grey boxes with flat panelled walls and a few lit windows, with little small detail (seen again after pump=1 at s 1200). From the drone (1200/1400, after pump=1) the turrets look detailed, so the boxes are the low blocks beside the road. Not sure which prop they are. | unknown (deck structures; not one of the 22 props by name, maybe `casemate`/`ports` in Broadside.js) | MODEL | L |
| DRE-G3 | bridge at s 2456, d 30; seen from s 2340-2400, left (Conning Loop) | The bridge tower is stacked plain boxes with a dome/mast on top. On its props sheet it is 5 stacked boxes with window dots. Reads as a prototype at speed. | `bridge`, Broadside.js:694 (model), placed :1586 | MODEL | M |
| DRE-G4 | s 9540-9660 over the road; s 9720 left | A white-hot round blob hangs in the air just over/beside the road and no lamp body is seen. Still there after pump=1 (s 9600). | unknown | LIGHT | S |
| DRE-G5 | s 5500-6250 beside and over the road (drone), and from the seat at s 5520-6120 (yellow rings) | A big bare black cylinder with glowing yellow ring ends lies beside/over the road. Plain tube with no surface detail. Not sure what it is meant to be (a pipe/feeder, or the side route's tube). | unknown | MODEL | M |
| DRE-G6 | s 6300-7500 | For 1.2 km every frame shows the same picture: an asteroid cloud ahead, one white point light right, low beige rock left. Nothing near the road. | unknown | EMPTY | M |
| DRE-G7 | s 9180-9500 (seat and drone 9250/9500) | Belt stragglers (DRE-F3) are not seen near the road. The road runs through empty space with only far rocks. | Broadside `_belt` (~l.2066) | EMPTY | S |
| DRE-G8 | s 16, d 22 (deckstand x10, start straight); drone 0/120/250, also after pump=1 | The deck stands' roofs are one flat plain slab with no structure (props sheet: a bare plate on posts over the seat rows). | `deckstand`, Broadside.js:1133 | MODEL | M |
| DRE-G9 | engine at s 1120, d 32 and 50 (flagship stern); drone 1000, seat s 840-900 | Engine drum: the face is a flat plain disc with no nozzle detail (props sheet). From the road its plumes read as bright white lumps. | `engine`, Broadside.js:714, placed :1526 | MODEL | M |
| DRE-G10 | s 3780-4140 inside the tube | Red-and-white striped flat panels float inside the tube, some tilted across the view. Not sure whether they are signs or a texture. | unknown | PLACE | S |
| DRE-G12 | s 1500-1680, right, on the rock beside the road (drone 1400, 1500, 1650 after pump=1) | Thin red hollow rings stand on or float over the rock's side next to the road. From the seat they look like rings hanging in the air. They are not the `x_turret` rings: those are at s 1168-1216. | unknown | PLACE | S |
| DRE-G13 | s 4568, d 16 and d 31 | x_boardpost: a blank octagon board on a stick with a tripod foot. Prototype look. | `x_boardpost`, src/world/Extras.js:132, placed :289/:299 | MODEL | S |
| DRE-G14 | drone 1250 (Gun Deck) | Orange fireballs over the deck look lumpy. Not sure whether they are particles or polygon lumps; not looked at close. | Broadside `_fire` :2257 (not sure) | ANIM | S |
| DRE-G15 | s 120 | A flat yellow/black chequered pad beside the road reads as one flat decal. Not sure. | unknown | MODEL | S |

Note on DRE-1 (grey veil): it was on sheets taken before pump=1 (seat s 3120, 5880, 6120, 7620; drone 500, 750). After the
pump=1 reload, s 3120, 5880, 6120 and drone 500/750 have NO veil. So it looks like a frame caught before it had settled (tool), not
a game fault.

LOOKED FINE: start/finish stands and gantry (s 0-120, 9780-10080), the blue beam rings s 240-420 and 2820-3060, the vertical loop
s 2460-2700, the green coil s 8100-9060, frigate stern-on s 4320-4740 apart from DRE-4, spacerock, radar, rig, turret, x_head,
launch, x_ahead/x_fork signs, gantry, roadpod, carrier, frigate on their props sheets (no wrong faces or floating parts seen).

UPDATE: the coordinator allowed one new tab (535456592). In it: pump=1 reload, `up()` (no errs), `find()` positions, and a drone sheet at 1500/1750/2000/1200/1400/9960/9600/120/1650 (this finishes part B after pump=1). Then the extension disconnected and that tab's group was lost too, so the closer looks still were not done. Dropped DRE-G11: the orange bars at s 9960 are the lit edges of a building, seen from the drone. Positions: x_turret s 1168-1216 d 30; beamring s 8591-8695 d 1; roadpod s 9071-9215 d 0; ports: find() returned none.

NOT LOOKED AT: closer looks (step 4) at any suspect; `find()` positions for x_boardpost, engine, bridge; `beamring` (its props
cell was empty, size 0); the Sump and Furrow side routes from the seat; flagship stern (DRE-F1/F2) close up. Reason: my tab dropped
out of the tab group mid-way through part C.

ALREADY LISTED AND SEEN AGAIN: DRE-1 (pre-pump frames only; see note), DRE-2 (s 1680-2100, 4800-5160, drone 4500-7500), DRE-3 (s 1320-1380), DRE-4 (s 4200-4740).
