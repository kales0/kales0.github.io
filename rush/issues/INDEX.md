# Solstice Rush — open faults, all circuits

From the four round-11 helpers' PROGRESS.md (sr-d, sr-g, sr-e, sr-h), NEXT.md "WHAT REMAINS" to the end, HANDOFF 4bb-4be. One file per circuit in this folder.
KIND: MODEL, PLACE, LIGHT, ANIM, EMPTY, PERF, OTHER. SIZE: S minutes, M an hour, L a new model or redesign.

## Counts of OPEN items

| circuit | open | MODEL | PLACE | LIGHT | ANIM | EMPTY | PERF | OTHER | S | M | L | lap read from the seat |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| solstice | 7 | 2 | 0 | 1 | 1 | 0 | 0 | 3 | 2 | 4 | 1 | whole lap, dusk only |
| deeps | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 4 | 0 | 0 | NONE (zfight + foundry only) |
| cinder | 15 | 4 | 2 | 3 | 0 | 3 | 1 | 2 | 6 | 8 | 1 | whole lap, before main's crater work |
| frostbite | 6 | 1 | 0 | 1 | 0 | 3 | 0 | 1 | 2 | 3 | 1 | whole lap |
| rapids | 17 | 7 | 4 | 0 | 0 | 4 | 0 | 2 | 7 | 7 | 3 | whole lap |
| wake | 11 | 1 | 1 | 0 | 0 | 7 | 0 | 2 | 4 | 6 | 1 | s 0-7140 only (not the end of the lap) |
| starfall | 6 | 3 | 0 | 2 | 0 | 0 | 0 | 1 | 2 | 4 | 0 | whole lap + both routes + drone |
| dreadnought | 4 | 1 | 0 | 1 | 0 | 0 | 0 | 2 | 2 | 1 | 1 | whole lap + both routes + drone |
| **total** | **70** | **19** | **7** | **8** | **1** | **17** | **1** | **17** | **29** | **33** | **8** | |

No circuit has had its Medium pass read. No side route was read except Starfall's and Dreadnought's.

**Merge warning:** main's src/world/kits/frostbite.js does NOT hold sr-g's mammoth rebuild (main 219 lines with the old `x_mammoth`, sr-g 365; main's file stamped 08:43, the other merged files 08:38). Every other merged helper file is byte-identical to main, except Cinder.js, where main moved on and sr-g's three changes are present by grep.

## The twenty worst open items (rank order: what a player driving fast would notice most)

| rank | id | where | fault | KIND | SIZE |
|---|---|---|---|---|---|
| 1 | RAP-1 | Rapids s 6300-6540, the Leap's slot | two huge flat grey faces like concrete boxes ("worst") | MODEL | L |
| 2 | RAP-2 | Rapids s 5520-6060, the gorge | 500 m of bare walls in big flat triangles | MODEL | L |
| 3 | FRO-1 | Frostbite s 7200-7500, Mirror Lake | `x_mammoth` hazards head-on read as balls on posts; the rebuild is only in sr-g, not in main | MODEL | L (M to bring in sr-g's) |
| 4 | CIN-1 | Cinder s 5760-6240, Glowstone Deep cave | dark plain box pillars with one lit slit at the road side; not identified | MODEL | M |
| 5 | DRE-2 | Dreadnought s 1680-2040, 4800-6180 | flat grey saw-tooth slab beside/over the road; mine rock in big flat facets (terrain tiles, 11 m) | MODEL | L |
| 6 | FRO-2 | Frostbite s 5760/5820, Mirror Lake | a plain blue box across the road ahead; not identified | OTHER | S |
| 7 | WAK-1 | Wake s 1140 | a plain flat red slab across the road; not identified | OTHER | S |
| 8 | CIN-2 | Cinder s 4500-4740, Eruption field | white-hot glare discs beside/over the road ("probably show lava bombs") | LIGHT | M |
| 9 | SOL-1 | Solstice s 7740 | whole frame grey-white; never re-shot | OTHER | M |
| 10 | DRE-1 | Dreadnought s 6480/6510, 7860, drone 1000 | whole-frame grey veil; source not found (teleport fade or post effect suspected) | OTHER | M |
| 11 | RAP-3 | Rapids s 6540-6600 | a tilted slab hangs in the sky | PLACE | S |
| 12 | RAP-4 | Rapids s 1920-2220, beside the Veil | green round lumps stand in the falling water sheet | PLACE | S |
| 13 | WAK-2 | Wake, the sky | whole sky full of small cloud puffs (Clouds.js, main's) | OTHER | M |
| 14 | CIN-3 | Cinder cave (also Cinder Wall, Lava Hop) | firefalls still the old `lavafall` prop of lit cylinders | MODEL | L |
| 15 | CIN-4 | Cinder s 7080-7920, s 9540 | ruins read as stacked boxes from the road; not identified | MODEL | M |
| 16 | SOL-2 | Solstice, whole lap | the fighters (`jetfly`) are not flying | ANIM | L |
| 17 | RAP-5 | Rapids s 3480-3840, behind Skyfall | cliff of big flat faceted triangles | MODEL | L |
| 18 | STA-1 | Starfall s 10380-10440 | `x_crate` containers at x5.8 read as big dark plain blocks | MODEL | M |
| 19 | WAK-3 | Wake s 3720-4260 | nothing beside the road at all (longest empty stretch) | EMPTY | M |
| 20 | CIN-5 | Cinder s 540-720, 5340, 7740 | geodes very big and close to the road | PLACE | M |
