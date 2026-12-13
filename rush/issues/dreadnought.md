# Dreadnought — fault list

Sources: /home/claude/sr-h/PROGRESS.md (lines 4, 9, 18, 21-34), NEXT.md items 3, 4, 6.
How much was read: the whole main lap from the driver's seat, High, first person, every 60 m, s 0-10080 (dn-0 .. dn-9840, to the finish stands); both side routes (The Sump s 4530-5010, The Furrow s 6810-7290); drone sheets dnd-0, 2250, 4500, 6500, 8750 (every 250 m). The Medium pass was run (tools/h-rest.sh) but its sheets are never said to be read.
Merge state: sr-h's Broadside.js is byte-identical to main (cmp, checked for this list).

## OPEN

| id | where | what is wrong | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| DRE-1 | s 6480 / 6510, s 7860, drone at s 1000 | "whole frame washed grey" — "a screen-wide flash". First blamed on far guns' flash sprites (capped, DRE-F4), but re-shot "DN s 6510 still a whole-frame grey veil (not the gun flash; Game._boom does no screen effect) -> not found in my files; suspect the tour's teleport (near the 7898 jump for s 7860) or a post effect: REPORT." Drone 1000: "grey veil again ... a post effect or teleport fade, not in my files." May be a tool artifact; not settled. (Solstice s 7740 showed the same, SOL-1.) | unknown (not in Broadside.js / Starfall.js / kits per the helper) | OTHER | M |
| DRE-2 | s 1680-2040 (and 1740-1860) right beside/over the road; s 4800-5160, 5400-5640, 5820-6180 (mine rock, beige); the rock flanks (drone) | "a huge flat grey slab with saw-tooth edges right beside/over the road ... reads cheap"; "the mine rock beside/over the road is big flat low-poly facets (beige)". "The mine rock's flat facets/saw-tooth edge are terrain tiles at 11 m cells (shared _tilesSteps): not fixed (cost)." | terrain tiles: `_tilesSteps` src/world/SceneryBase.js:556, called from src/world/scenery/Broadside.js:1827 (`this.land`) | MODEL | L |
| DRE-3 | s 1380, far left | "a white-hot blob far left (gun flash or plume, transient?)". Not identified (the gun-flash cap, DRE-F4, may cover it). | unknown | OTHER | S |
| DRE-4 | s 4140-4740 over the road ahead (frigate ~970 m off) | The frigate is legit (see below), but "her four drive plumes are very bright white (main's Plume.js)". | src/render/Plume.js (main's) | LIGHT | S |

Not faults (in the log): the craft over the road at s 4140-4740 "is a frigate (scale 2.26, ~770 m long) 970 m off, stern-on, four drives lit ... Legit, left" (drone: "~875 m long" — the two log lines give different lengths, 770 m and 875 m); start stands, flagship stern drives, casemates/turrets, bridge tower, beam rings, tube s 3600-4100, green coil tunnel, finish stands: fine.

## FIXED IN CODE, NOT YET VERIFIED

| id | fix (as logged) | where to look | what it should look like now |
|---|---|---|---|
| DRE-F1 | Lower outer drives -52 -> -48 (Broadside `_ship`, l.1371; drive table l.1515-1516, also l.888-889): "shrouds were 1.5-2 m under the keel" (NEXT item 4: "the two lower outer drives poke 1.5 m below the keel"). | the flagship's stern (seen from the road at s 780-900) | No drive shroud below the keel line. Never seen after the change. |
| DRE-F2 | `sternwork` (Broadside.js l.812, placed l.1506): "armour plates (two shades, 0.33 proud), louvred vents and amber work lamps on every clear 4 m square of the stern plate between the drives" (NEXT item 4: "parts of the stern plate are flat"). | the flagship's stern, s 780-900 | Plated, vented stern with amber lamps, no flat squares. zfight clean ("sternwork/ringend/solar/asteroidL clean"), but never seen on a sheet or from the seat. |
| DRE-F3 | Belt stragglers: "a cloud of 46 belt stragglers (spacerock 0.6-3x, 50-220 m off) over s 8950-9650 (Broadside _belt)" (l.2066, the `_cloud` call l.2102), for "s 9000-9600 half a km of empty road in empty space". | s 8950-9650 | Rocks drifting 50-220 m off both sides. "Built; to verify on Medium/seat." Frame cost not measured after it (last: 452 / 1117-1118k; limit 1139k). |
| DRE-F4 | Gun flashes: "far guns' flash sprites (44 m x scale) capped to ~4 degrees of view by distance (Broadside _fire)" (l.2257, comment l.2262). | s 6480, s 7860, s 1380 | The re-shoot showed the grey veil at s 6510 was NOT this; whether far flashes now read small was not checked. |

## FIXED AND VERIFIED (in sr-h's copy, before the merge)

| id | fix | how verified |
|---|---|---|
| DRE-V1 | Frigates (`_fleet` l.2157): "tried until hull + plume line are >= 350 m + 60 m x scale from any road" (one "held station ~200 m off the road at s 4100-4700 with her plumes across it"). | eval: "every frigate now >= 519 m from the road"; drone: "stern ~500 m off, plume end >= 486 m from road after the fix". (The frigate still in view at s 4440-4620 is at 970 m and was judged legit.) |
| DRE-V2 | Frame cost with DRE-F1/F2 in the build. | "dreadnought 452 / 1117-1118k (unchanged)" (limit +2 % = 1139k). Measured before DRE-F3 and DRE-F4. |

## NOT YET LOOKED AT

- Medium pass sheets (run, not read); NEXT item 3: "Medium on Starfall/Dreadnought flying craft".
- The flagship's stern after DRE-F1 / DRE-F2, from the seat or a sheet.
- s 8950-9650 after DRE-F3.
- Waiting for the owner's verdict (NEXT item 6): "the closed Dreadnought stern", the interceptors.
