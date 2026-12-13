# Wake (Leviathan's Wake) — GPU review, driver's seat + drone

Circuit `wake`, length 10325 m, q=high. up() (after the `pump=1` reload): props 1778, draws 229, tris 1.79 M, calls 536, errs: none.
Done: A (driver's seat every 60 m, s 0-10320, whole lap), B (drone every 250 m, s 0-10250), C partly (props sheet of all 19 kit props, closer looks at s 630, 2320, 3380, re-check sheet of 18 suspects after the pump reload). The browser tab group was then closed from outside (tabs_context: "tab group no longer exists"), so the rest of C could not be done: see NOT LOOKED AT.
Part A was taken before the coordinator's `pump=1` fix. Every suspect below that could have been a half-drawn frame was looked at again after the fix. Items dropped after that check: s 0 black still (tool), s 3000 "red slab" (jump frame), s 7860-8040 "red disc on the road" (the drone shows it is the vertical loop seen end-on: fine).

## Ranked list

| id | where | what I saw | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| WAKE-G1 | s 600-660, 1020-1080, 2880-2940, 7740-7800 (hoops over Breach Bay and the Berg Ramp approach), big in frame from the road | Each bone hoop carries eight plain cubes as its "bindings": bare brown/grey boxes, no lashing or detail, the most obvious prototype shapes on the lap. | `x_hoop` in src/world/kits/wake.js (~l.86-97: `new BoxGeometry(0.2,0.2,0.2)` x8) | MODEL | S |
| WAKE-G2 | s 9960-10080, The Icebreaker (The Stalwart) and just after | Inside the ship the walls either side are flat white with rows of glowing rectangles and flat yellow panels above (9960). At 10080 two big plain grey slab walls stand either side of the road. Both read as untextured boxes at speed. Not sure which parts of the ship the grey slabs are (stern slipway walls?). | buildStalwartSteps, src/world/Stalwart.js; placed by `_stalwart` in src/world/scenery/Wake.js ~l.1167 | MODEL | M |
| WAKE-G3 | s 8580-9120, The Blue Room | The tube is one flat blue with thin pale rings and nothing else. Big yellow/black chevron boards hang inside the tube up in the air (8700-9000). I could not see anything holding them up. Not confirmed close up (browser lost). | tube: `_blue` in src/world/scenery/Leviathan.js ~l.1376; boards: unknown | MODEL | M |
| WAKE-G4 | s 3300-3840 and 5220-5640 (The Pack, Thin Ice) | The road turns almost white, the same as the snow around it. Only the yellow dashes show where it is, and the edges can't be read at 300 km/h. (Closer look at s 3380 confirmed it.) | road surface for those features, unknown | OTHER | M |
| WAKE-G5 | s 5640, 6120-6180, 7080-7560, 8400, 9480 | The low sun sits right on the road ahead as a white-hot disc, with a white streak along the road. At 8400 the glare hides what is ahead. The sun itself is real, so this is about how strong the glare and its reflection are. | sun / road specular, unknown | LIGHT | S |
| WAKE-G6 | sea and ice edges, drone s 1000-5750 (seen in every drone frame with open water) | The edges of the open-water leads and holes are in hard stairsteps (blocky zig-zag outlines), with a bright rim. Plainly a grid. Barely seen from the driver's seat, but very clear from any raised view. | sea/land mask in `_land`, src/world/scenery/Wake.js ~l.1240 (seaChart 13 m cells) | OTHER | M |
| WAKE-G7 | s 540-600, 1080, 2320 (Breach Bay, beside and above the road) | The leaping leviathans are flat blue-grey, faceted bodies with spikes and rows of white dots. Up close (1080) they read low-poly. At 2320 one hangs in the sky to the left like a dark rod. | beasts, src/world/Beasts.js | MODEL | L |
| WAKE-G8 | s 3420-3660, The Pack | Flat dark triangular fins stick out of the ice beside the road, one lying flat (3540). One flat colour, no detail. | `fin` (finParts), src/world/Creatures.js ~l.507 | MODEL | M |
| WAKE-G9 | sky, s 4860-5160, 5640, 6300, 7140-7680 | A huge, faint, thin circle or arc across the sky with no cause. Not sure whether it is a moon halo meant to be there. | unknown (sky) | OTHER | S |
| WAKE-G10 | props sheet; `pier` x28 and `pierhead` x27 under the raised road | `pier` is a plain octagonal slab with a smaller slab stuck to its side: no detail. `pierhead` is a bare beam on two discs and two struts. | `pier`, `pierhead`, src/world/kits/wake.js / scenery/Leviathan.js (not grepped to the line) | MODEL | M |
| WAKE-G11 | props sheet; `farberg` x26 (far bergs, 1159 m) | A rounded blob with a band of studs and a cone on top. Reads as a prototype (seen only far off). | `farberg`, src/world/scenery/Wake.js (unknown line) | MODEL | S |
| WAKE-G12 | props sheet; `x_boardpost` x2 | A plain disc on one post with a box foot and two struts: one colour, no detail. | `x_boardpost`, src/world/kits/wake.js | MODEL | S |
| WAKE-G13 | s 4380-4390, sign gantry (`x_gantry` with `x_ahead`/`x_fork`) | In part A the right-hand arrow sign looked turned 45 degrees, sticking up above the gantry beam. In the re-check after the reload the gantry was not in the frame at 4380, so this is not sure. | `x_gantry`, `x_fork`, src/world/kits/wake.js | PLACE | S |

## LOOKED FINE
s 0-480 start (whale-rib arches, quay stands, lamps); s 1200-2100 The Great Wave and its half-pipe; s 2640-2760 the leviathan beside the road; s 3900-4320; s 5700-6360; s 6420-7020 corkscrew; s 7860-8340 Jawbone loop inside the skeleton ribs; s 9180-9660 run to the Icebreaker; s 10140-10320 back to the line. Kit props that looked fine alone: ribarch, quaystand, rib, gantry, whaleback, x_ridge, tusk, bergstand, bonepile, floeberg, floestand, skull, x_ahead, x_fork.

## NOT LOOKED AT
- C was not finished. I had no closer looks at G2, G3, G6, G9, G13, and no look from behind or underneath at any prop, because the browser tab group was closed from outside part way through. I also never confirmed which code the Blue Room boards (G3) and the 10080 grey slabs (G2) come from.
- WAK-F1 (rollers) and WAK-11 (146,10,-1475) were not looked at. Side routes (The Brink, Black Ice) were not looked at either.

ALREADY LISTED AND SEEN AGAIN: WAK-1 (s 630-720 and 1140: the flat dark-red slab on one white column in the line of the road over the sea, at both Breach jumps), WAK-2 (cloud puffs all over the sky, the whole lap), WAK-3, WAK-4, WAK-5, WAK-6, WAK-7, WAK-9 (empty stretches, as listed).
