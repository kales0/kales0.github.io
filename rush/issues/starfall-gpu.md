# Starfall: GPU review (driver's seat, High, owner's Chrome)

Circuit loaded: length 10761 m, errs [] (none), props 1879, draws 468, tris 2.12 M.
STATUS: A, B and C done. The FINAL RANKED LIST is at the bottom (keeps the same ids). Parts A/B were shot before the pump=1 fix: see the corrections in part C.

## Part A findings (seat lap), roughly ranked

| id | where | what I saw | prop / file | KIND | SIZE |
|---|---|---|---|---|---|
| STAR-G1 | s 1380-1920, Zero-G Tube | Teal striped chevron panels still cut across the tube's rings in front of the driver: seen at 1380, 1560, 1680, 1740, 1860, 1920. STA-V8 calls this fixed (dark plate behind the pads); from the seat the panels still read as bright teal sheets slicing through the tube. | unknown (tube pads) | PLACE | M |
| STAR-G2 | s 4200-5220, Gravity Lattice | The lattice reads as bare wireframe cubes and open scaffold frames hanging in the sky, many with nothing holding them; very busy from the road (4740-4980 the skyline is a tangle of thin lines). Reads as a prototype / debug wireframe. | `_lattice` Starfall.js (from STA-V1) | MODEL | L |
| STAR-G3 | s 5400-5880 beside the road | A long row of plain coloured boxes (red, blue, green, yellow) with light stripes, blocky, passing at both sides; reads as plain boxes. | unknown | MODEL | M |
| STAR-G4 | s 1860-1920, Zero-G Tube exit | A big black sphere sits inside the tube ahead, near its far end. Not sure what it is. | unknown | PLACE | S |
| STAR-G5 | s 2280 | The whole frame is washed out flat grey-white (only the sun, the car and a few lines show). One frame only. Not sure if a fog volume, a flash or the camera inside something. | unknown | LIGHT | S |
| STAR-G6 | s 8640-9120 (and 9720-9840) | Long empty stretch: road with only far asteroids and the nebula; nothing near the road for ~500 m. (Known note says 8340-8640 "a little bare"; it runs on well past that.) | - | EMPTY | M |
| STAR-G7 | s 9240-9660 | Floating cargo pods: yellow, green and purple boxes with a circle decal, turning in the air beside the road; read as plain boxes. | unknown | MODEL | M |
| STAR-G8 | every frame (the car) | The player car's nose shows flat blocky rectangles cut into the body (black, or brown in some light). Reads as untextured blocky inset. | unknown (car model) | MODEL | M |
| STAR-G9 | s 120, 1020, 1200, 1800-2220, 4140 | White-hot blobs of light: a sun/lamp disc top-right on many frames, and at 4140 a white-hot oval on the road's left edge. (Not the s 1500-1860 headlamp glare, STA-3.) | unknown | LIGHT | S |
| STAR-G10 | s 6840 | Flat bright cyan rectangles laid both sides of the road, one flat colour. | unknown | MODEL | S |
| STAR-G11 | s 10140 | A flat glowing pink ring on the road surface right of the line; no cause visible. (Speed 188 at this frame.) | unknown | OTHER | S |
| STAR-G12 | s 2700-3720, 6600-6960 | Boost hoops are plain glowing yellow tori with nothing else (no frame, no mounts). | unknown | MODEL | M |
| STAR-G13 | s 0-120, 10680-10740, pit hangar | Pit walls are plain dark slabs with teal light strips; little detail. | unknown | MODEL | M |
| STAR-G14 | s 1080, 1620 | Road surface shows a noisy sparkle/glitter at the edge of the lamp pool. | unknown (surface shader) | LIGHT | S |
| STAR-G15 | s 7620 | A thin bright bar runs across the top of the frame just above the camera. Not sure what. | unknown | PLACE | S |

LOOKED FINE (part A): s 180-1020 (tube/halfpipe climb), 2040-2220, 3000-3600 (Sunfields arrays dark but readable), 6000-6540, 7020-7560, 9840-10620.

## Part B findings (drone, every 250 m, s 0-10750)

- Confirms STAR-G2: drone 4500-5250 the Gravity Lattice is dozens of open wire-edge cubes with thin rungs, some with a flat panel inside, floating above and beside the road; from above it reads as a debug grid.
- Confirms STAR-G3/G7: drone 5500-5750 and 9000-9500 the road is lined by floating flat-coloured boxes (purple, yellow, green, pink) with a circle/logo decal on one face, some tumbling; plus a striped orange/white pole standing at 5500-5750. They read as signs/cargo made of single boxes.
- STAR-G16 (new): drone 1500-2000 and seat 1140-1260: flat glowing green discs/rings floating in the sky round the Zero-G Tube and under the domes (look like flat bright decals with no body). KIND LIGHT/MODEL, SIZE S. Prop unknown.
- STAR-G17 (new): drone 7750 and seat 7560-7860: clusters of plain orange-yellow spheres floating near the road (3-5 balls stuck together), no surface detail. KIND MODEL, SIZE M. Prop unknown.
- Drone 500, 750, 1000, 6000 frames are inside geometry (Ring drum / road) - drone clipping, not a fault.
- Drone LOOKED FINE: 0-250 pit, 2250-3750 (Sunfields arrays and boost hoops read), 6500-7250 (dishes, asteroids), 8500-8750, 9750-10750.

## Part C: closer looks and props (after reloading with pump=1, settled stills)

All 34 props of the circuit were looked at on the props sheets. Corrections and names found:

- STAR-G4 CORRECTED: the "black sphere" at s 1920 is a faceted grey asteroid near the road at the tube's exit (seen settled and zoomed). Near rocks show big flat facets and read as low-poly. Prop `asteroid` src/world/scenery/Starfall.js:2465 (clouds l.4019, l.4081). KIND MODEL, SIZE M.
- STAR-G5 WITHDRAWN: s 2280 re-shot settled is normal (it was an unsettled frame).
- STAR-G11 WITHDRAWN: the s 10140 pink ring is not there when settled.
- STAR-G9: the s 4140 white blob on the road's left is not there when settled. The rest stands: a hard white-hot disc top right in most frames (probably the sun).
- STAR-G13 DOWNGRADED: a close settled look at the pit (s 30) shows lit windows, panels and strips. Acceptable, low priority.
- STAR-G7 NAMED: the floating signs are `holo` Starfall.js:1569 (placed in clouds l.3972, l.4090, tints a060ff/30f0d0/ffc040/ff5fa8): flat boxes with a logo face, hanging with no support.
- STAR-G3 NAMED (not sure): the coloured box convoy at s 5400-5880 matches the `freighter` container load (Starfall.js:2208, placed l.4063/l.4287). `find` only listed the nearest freighters (s 8072, 8144), so not proven.
- STAR-G15 EXPLAINED: at s 7590-7640 (The Twin fork) the thin bar is the sign gantry `x_gantry` (src/world/Extras.js:285, with `x_boardpost` l.289/299). From a free camera: one thin beam over the road, its only leg drops past the road edge into empty space (prop size 1278 m), the other end is unsupported, and the two chevron signs sit on thin posts on top. KIND PLACE, SIZE S. Upgraded in rank.
- STAR-G8 CLOSER: zoomed, the car's nose shows dark angular blocks and a green 3-light strip in front of the dash. They look like cockpit parts poking through the bodywork, or flat inset boxes. Not sure which.
- STAR-G14 CONFIRMED settled: hard white sparkle on the road and the tube walls round the lamp pool (s 1860 strongest).
- STAR-G1 CONFIRMED settled at s 1680, 1860, 1920.
- STAR-G6 CONFIRMED settled at s 8700-9060: empty.
- STAR-G17: possibly `tank` (Starfall.js:727 filler) or `tankd` (l.728). Not proven.
- STAR-G18 (new, props sheet): prototype-grade props: `deeprock` (80 t, a faceted lump, x220, kept 1 km off, l.2475), `debris` (288 t, plain slabs, beside the road at s 10327-10559, l.3332), `x_boardpost` (88 t, bare tripod and disc, Extras.js), `spoke` (a flat disc with blocks, l.2024), and `ringend` (on its own a plain column). KIND MODEL, SIZE M.
- Props with no fault seen: deckrib, ringpanel, portal, deck, capital, gallery, keel, gantry, crane, x_crate, module, beacon, shuttle, saucer, x_shuttle, tankd, x_head, moonlet, hub, freighter, sat, spacer, x_ahead, x_fork, x_spout, astronaut. `plasma` has size 0 on the sheet and could not be judged.

## FINAL RANKED LIST (most noticeable at speed first)
1. STAR-G1: Zero-G Tube teal chevron panels across the tube, s 1380-1920 (PLACE M)
2. STAR-G2: Gravity Lattice of bare wireframe cubes, s 4140-5220, `_lattice` Starfall.js:3891 (MODEL L)
3. STAR-G7: floating `holo` signs as flat boxes, s 9240-9660 / 5400-5880 (MODEL M)
4. STAR-G3: convoy of plain coloured boxes, s 5400-5880, probably `freighter` (MODEL M)
5. STAR-G15: `x_gantry` leg hanging into space, one end unsupported, s 7590-7640, Extras.js:285 (PLACE S)
6. STAR-G8: car nose blocks, every frame (MODEL M)
7. STAR-G4: faceted low-poly `asteroid` next to the road, s 1920-2100 (MODEL M)
8. STAR-G17: floating clusters of plain orange balls, s 7560-7860 (MODEL M)
9. STAR-G6: empty, s 8640-9120 and 9720-9840 (EMPTY M)
10. STAR-G14: road and tube-wall glitter, s 1080/1620/1860 (LIGHT S)
11. STAR-G16: flat green glowing discs round the tube and domes, s 1140-1260 (LIGHT S)
12. STAR-G10: flat cyan rectangles beside the road, s 6840 (MODEL S)
13. STAR-G12: plain glowing boost hoops, s 2700-3720, 6600-6960 (MODEL M)
14. STAR-G9: hard white-hot sun disc in many frames (LIGHT S)
15. STAR-G18: prototype-grade props deeprock / debris / x_boardpost / spoke / ringend (MODEL M)
16. STAR-G13: pit walls, low priority (MODEL M)
Withdrawn: STAR-G5, STAR-G11.

LOOKED FINE: s 180-1020, 2040-2220, 3000-3600, 6000-6540, 7020-7500, 9840-10620. Drone 0-250, 2250-3750, 6500-7250, 9750-10750.
NOT LOOKED AT: side routes (The Girder, the other branch of The Twin) from the seat; Medium quality; The Spindle close up (not picked out on the lap stills).

ALREADY LISTED AND SEEN AGAIN: STA-1, STA-2, STA-3
