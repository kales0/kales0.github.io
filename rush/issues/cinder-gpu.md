# Cinder (cinder) - GPU review from the driver's seat, High, 13 December

Build on load: up() errs [] ; 6554 props, 420 draws (stats); lap 10015 m. Falls built: 13 ("river 0.35" ... "river 5.90"); fallsDropped: river 3.56 (road), river 4.5 / 4.62 / 4.38 (no wall).
Crater (found in the page): centre x 449, z -921, R 193, lake y 46, lake radius 113.

STATUS: A done (seat, every 60 m, s 0-9960). B done (drone every 250 m, s 20-9750). C partly done: the crater, a far pyramid, and the Caldera Ring stretch again after the coordinator's `pump=1` fix. Then the tab group disappeared (the extension said "This session's tab group no longer exists" on every try), and my rules don't let me create a tab. So the prop-by-prop sweep (`props(null,'',0)`) and the other closer looks were NOT done.
NOTE ON PART A: the first lap was shot before the `pump=1` fix, when the coordinator says stills came "before the picture had settled". Re-shot with pump=1: s 900-1380 only. Items marked (A) come from unsettled sheet-size stills and need one more look.

## OWNER'S CRATER ASK (Caldera Ring): what is there and how it reads

- FROM THE ROAD: none of it can be seen. In the settled seat stills at s 900-1380 the car is on the 62-degree banked wall. The view is road, sky and the rim's edge. No fall, no lake, no mist, no smoke and no eruption is in any frame. Whatever the crater holds, a player driving the Caldera Ring does not see it. (see CIN-G1)
- FROM A DRONE / ABOVE (cam at 449,480,-541 looking at the lake): there is a deep round pit with the road on its rim. Wide lava falls run down the far wall: several wide "river" bands and narrower streaks, with streaky flowing texture and no glowing rectangles. They read as spectacular from above, and they are the best thing in the crater.
- From over the lake (cam 449,260,-771): the falls fan out from the walls into a round glowing lake. The lake has hexagonal crust cracks and small bubble rings.
  - MIST: there are faint grey wisps on the lake, thin. It reads as a light haze, not a smoky mist.
  - EMBERS: there are small orange dots in the air, but they are tiny and sparse at this distance.
  - RISING SMOKE: I could not make any column out in these stills.
  - ERUPTIONS ("jumping lava"): none was caught in the stills. They are timed (a bomb every 0.5-2.1 s, 60 % from the crater), so a still can miss them. Not judged.
  - The lake's edge is a hard bright circle against the dark wall foot.
  - Black obsidian spikes and two crystal geodes (magenta, green) stand in or at the lake's edge.
  - Boulders sit on the falls (known as CIN-6).
- A winged show creature flies over the crater (fine).

## FAR "LAVA PYRAMIDS" (`farcone`, Cinder.js:964)

They are on the horizon most of the lap (s 1440-1500, 1750 drone (two close by the Hellmouth), 2500, 3500-4000, 5160, 8880-9480). Up close (cam from 3 km): a stepped dark pyramid in a lava sea, with corner ribs, a lit capstone frame, and lava running down one face's stairs.
- What is wrong: each tier face is flat plain dark with one thin flat yellow glowing strip across it (the "glowing rectangle" look). All of them are the same model, and from the drone they stand in rows like copies.
- From the road they read as clean dark four-faced shapes with a lit stripe and tip. They work as a skyline, but they look low-detail at s 5160 where they are close.
- The lava sea under them is a flat plane with a visible repeating hex-crack pattern.

## RANKED LIST (most noticeable at speed first)

| id | where | what I saw | prop / file | KIND | SIZE |
|---|---|---|---|---|---|
| CIN-G1 | s 900-1380 Caldera Ring | From the seat (settled stills) the crater and everything in it (falls, lake, mist, smoke, eruptions) is never in view: only banked road, rim and sky. The owner's centrepiece is invisible from the road. | road 'Caldera Ring' layouts/cinder.js:46 (bank 62); crater `_caldera` Cinder.js:4086 | PLACE | L |
| CIN-G2 | s 4560-4740 Eruption field (both sides), also s 1560 R, s 2880 R, s 7020-7080 (arch tops, Dragon's Spine), s 7680 R | Fire drawn as solid hard-edged polygon cones and sheets. The geysers are tall orange spikes. Code confirms the geyser fire is `flameGeo` cones 26-40 m tall, not particles. | `geyser` Cinder.js:642-662 (`flameGeo`); others unknown | MODEL | M |
| CIN-G3 | horizon all lap; close at s 5160 | Far pyramids: flat plain tier faces, each with a single flat glowing strip; identical copies in rows; the lava sea has a repeating hex pattern. | `farcone` Cinder.js:964; `pyrestairs` ~l.4820 | MODEL | M |
| CIN-G4 | crater lake (seen from above only) | Hard bright circular lake edge. Mist thin. No rising smoke visible. Obsidian spikes and geodes standing in or at the lake. | mist `mistMaterial` Cinder.js:4416; smoke `_smoke` l.4432-4462; spikes/geodes unknown placer | ANIM | M |
| CIN-G5 | s 4320-4500 R and L, s 9600-9660 R (~100 m off) | Skyline of flat-topped dark block stacks still reads as boxes. CIN-F2 claimed these were made six-sided; drone s 500 R and s 750 R also show stacks of plain block or cylinder lumps. Not sure, because the stills were (A) at sheet size. | `columns` Cinder.js:375-428 (per cinder.md) | MODEL | S |
| CIN-G6 | s 5460-6300 Glowstone Deep | Big crystal clusters hang overhead with no roof visible behind them, so they look like they float. The cave is so full of bright crystals that the road is hard to read at s 5640-5880. Code: these are `chandelier_a/b`, hung from the roof (Cinder.js:3806); the roof is just unlit. (A) | `chandelier_a` / `chandelier_b` Cinder.js:861, hung l.3806+ | LIGHT | M |
| CIN-G7 | s 960-1320, s 2580 | A dark brown T-shaped thing sits on the car's nose in front of the dashboard in several frames (settled stills too). Not identified: maybe a bird or show creature passing, maybe part of the car. Not sure. | unknown | OTHER | S |
| CIN-G8 | s 600 L, over the horizon | A flat orange lens-shaped disc hangs in the sky. Not identified (maybe a `_hover` prop, SceneryBase.js:798, placed by `_caldera` l.4126). (A) | unknown | OTHER | S |
| CIN-G9 | s 1500 L | A tiered block ruin/temple beside the road reads as plain big boxes. (A) | unknown (`ziggurat` Cinder.js:1143?) | MODEL | M |
| CIN-G10 | s 7740-8580 Ash Slalom | From the seat, nothing within ~50 m of the road for ~800 m: dark plain, far spires. From the drone: lava squiggles and scattered small lumps only. | - | EMPTY | M |
| CIN-G11 | s 7000 (drone) Dragon's Spine arches | The arch lamps are big white-hot glow balls. From the seat at s 6840-6960 they read as bright blobs. | unknown | LIGHT | S |
| CIN-G12 | s 9000-9120, far ahead and right | Glowing orange balls float over the field near the pyramids, like CIN-2 but not in the Eruption field. Maybe the eruption "bombs" (`Sparks`, Cinder.js:5114). (A) | unknown | LIGHT | S |
| CIN-G13 | s 8750 (drone), right of the road | A round flat red-orange lava disc with a hard circular edge and a bright spot. | maybe `lavapool` Cinder.js:926 | MODEL | S |

Not faults: s 0 black still and s 60 at 0 km/h (tool; s 20 retaken fine). s 4980-5100 car in the air (Eruption gap). Drone stills at s 6000/6250 (inside the cave rock) and s 7750 (under the loop's road) are camera placement.

LOOKED FINE: s 60-480 grid and Brimstone Reach (apart from known geodes); s 720-840; s 1620-2340 Hellmouth pipe; s 3240-3840 fire hoops and half-pipe; s 6480-6960 Cinder Wall; s 7140-7500 Firefall Loop; s 9180-9420 Lava Hop hoops; s 9720-9960. The crater's falls themselves, seen from above.

NOT LOOKED AT: the full prop sweep (`props(null,'',0)` over every prop) and the closer looks at G2/G5-G9/G11-G13 (the tab group disappeared). A settled (pump=1) re-shoot of part A outside s 900-1380. Side routes (The Cutback, Leap of Faith). Eruptions caught in the act. 'high' camera.

ALREADY LISTED AND SEEN AGAIN: CIN-1, CIN-2, CIN-3 (not judged), CIN-4, CIN-5, CIN-6, CIN-7, CIN-9, CIN-12, CIN-13, CIN-15. CIN-F2 is seen as possibly NOT effective (see G5).
