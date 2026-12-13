# Cinder — fault list

Sources: /home/claude/sr-g/PROGRESS.md section 1 (lines 8-35, 41), NEXT.md (items 3, 4, 5 and "After Cinder's lava"), HANDOFF 4bd.
How much was read: the whole main lap from the driver's seat, High, first person, every 60 m, s 0-9900 (sheets review/drive-cinder-fp-NN.png in sr-g), plus stills (sr-g/tmpg/look1.png). No side route, no drone pass, no Medium pass. sr-g's copy was of `e437`; main's Cinder.js has since had HANDOFF 4bd's crater work (pyramids, falls, mist, eruptions, rock). The seat lap was read BEFORE those changes, so the crater (Caldera Ring) and anything they touched has not been seen from the seat in the current build.
Merge state: main's Cinder.js differs from sr-g's (expected: main moved on; HANDOFF 4bd warned a three-way merge would be needed). grep shows sr-g's three changes are in main: the faceted `shard` for geodes (Cinder.js ~l.781-818), the `FOOT` map (l.72) used by `_craneWays` (l.3348), and the six-sided far `columns` (comment l.424-428).

## OPEN

| id | where | what is wrong | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| CIN-1 | s 5400-6300 Glowstone Deep cave: s 5760 R, s 6060 R, s 6180 R, s 6240 L (lit gold) | "DARK PLAIN BOX PILLARS with one lit slit at road side". Later: "cave pillars with lit slits are not props (no prop within 25 m besides geodes/chandeliers) - check what they are." Not identified. | unknown. (A lead, not a finding: the cave's firefalls are `lavafall` props placed by `_cave` every 9 rings on alternating sides, Cinder.js ~l.3760-3775; the `lavafall` model is seven cylinders before a dark block face, l.742-780.) | MODEL | M |
| CIN-2 | s 4500, s 4560, s 4620, s 4740, beside/over the road (Eruption field) | "WHITE-HOT GLARE DISCS beside/over the road - identify source". Later: "geysers at s4620 fine. White glowing balls over the eruption field: not a prop (probably show lava bombs) - not mine." Not confirmed, not fixed. | unknown (helper: "probably show lava bombs"; a show, not a prop) | LIGHT | M |
| CIN-3 | s 5400-6300 cave (main's) | NEXT: "The cave's firefalls on Cinder still use the old `lavafall` prop (seven lit cylinders): the same treatment would suit" (the crater's `lavaCascade` treatment, HANDOFF 4bd). grep: the same `lavafall` prop is also placed along the Cinder Wall (`_wall`, l.4586) and at the Lava Hop (`_styx`, l.4719). | `lavafall` def src/world/scenery/Cinder.js:742; placed by `_cave` l.3772; the treatment to copy: `LavaRun.js lavaCascade` / `lavaFallMaterial` as used in `_caldera` (l.4086) | MODEL | L |
| CIN-4 | s 7200-7320 and s 9540 (beige/dark ruins); s 7080 left (blocks/cylinders); s 7920 left (column rings) | "beige/dark ruins beside road read as STACKED BOXES from the road (ruin prop?) - identify." Not identified. (The box stacks at s 4380-4500 / 9600-9660 WERE identified as `columns`, see CIN-F2; s 9540 is next to those.) | unknown (helper's guess: `ruin`, Cinder.js:1246-1343) | MODEL | M |
| CIN-5 | s 5340 R; s 720 L "very close"; s 540 L; s 660; s 7740 R (purple); s 120 L (magenta); s 9660 L (yellow); s 2820-3060 slopes | Geodes "very big and close to road" / "big and close". The code fix (CIN-F1) changed the crystals' shading and the base's colour only, not their size or distance from the road. | `geode` src/world/scenery/Cinder.js:823 (filler; FOOT 3, `_apart` 4.4) | PLACE | M |
| CIN-6 | Caldera Ring, the crater's falls (main's) | Rock-column props stand inside the crater's falls (from the brief for this list; no line in sr-g's log or HANDOFF 4bd names it). | unknown. The falls are meshes from `_caldera` (Cinder.js:4086, `lavaCascade`), not props; `_apart` (l.3283-3308) keeps props off props only. Which column prop is unknown. | PLACE | M |
| CIN-7 | s 6360-6420, beyond the cave exit | "tall plain dark towers beyond the cave exit - identify." | unknown | MODEL | S |
| CIN-8 | start line, High (main's) | Over its triangle budget. HANDOFF 4bd (latest, build `5420`): "474 draws / 1798k (+1 %)". NEXT "After Cinder's lava" says "over its frame budget by 1.6 % (1809k, 477 draws)" (that is the `f35f` figure): the two disagree; the later one is +1 %. Limit: 1780k / 463 draws ("no rise", sr-g baseline). sr-g's merged changes (six-sided far columns) were never measured. | whole scene | PERF | M |
| CIN-9 | s 660 right | "a white-hot glare disc on a spike (obelisk/flare?) - check what it is." Not resolved. | unknown | LIGHT | S |
| CIN-10 | s 9000-9060, road edge right | "brown lumps at the road edge right (boulders or rivals?) - check." | unknown | OTHER | S |
| CIN-11 | s 300 | "smelter tower with orange cone roof on its top (check: lantern roof, not a flame?)". | `smelter` src/world/scenery/Cinder.js:1795 (helper's name for it) | OTHER | S |
| CIN-12 | s 3120-3780, half-pipe trough | "white glare on the trough's road surface = shared road/lamp, not mine." Main's. | the car's headlamp, src/Game.js:281 / road material: unknown | LIGHT | M |
| CIN-13 | s 2400-2760, after the Hellmouth pipe | "open lava flats, nothing near". | — | EMPTY | M |
| CIN-14 | s 960-1320, Caldera wall ride | "nothing near road but sky (feature; acceptable)". | — | EMPTY | S |
| CIN-15 | s 9840-9900, start of the straight | "nothing within 70 m of road (start of straight; acceptable, ~120 m)". | — | EMPTY | S |

Not faults (in the log): s 3900-3960 "big beige beast lying beside road (show creature, not mine)"; s 7140 "big fire puff over road (show; not mine)"; slab stand at -709,237,-1683 "good"; s 1560-2340 Hellmouth pipe, s 3120-3780 fire hoops, s 4800-5100 Eruption jump, s 6480-6780 Cinder Wall, s 6840-7080 Dragon's Spine, s 9120-9420 Lava Hop: fine.
Owner's complaints answered by main in HANDOFF 4bd (not re-checked from the seat): "smooth field of yellow", lava lines by the Hellmouth, rock lines above each fall.

## FIXED IN CODE, NOT YET VERIFIED

| id | fix (as logged) | where to look | what it should look like now |
|---|---|---|---|
| CIN-F1 | "geode crystals rebuilt as faceted shards (per-face brightness, off-axis apex, same 15 tris), rock base gradient dbasalt->ash" (Cinder.js `shard` ~l.781, `geode` l.823). Built (2688 KB) in sr-g; never seen. | s 480-720 (s 540 L, 660, 720 L), s 5340 R, s 7740 R, s 9660 L, s 120 L | Each crystal shows faces of different brightness and an uneven point, not a "flat-faceted blob" / "flat yellow block"; base shades from dark basalt to ash, not "a black hexagonal plinth". |
| CIN-F2 | "columns far version 6-sided like near (was square = box stacks)" (Cinder.js `columns`, l.375-428). | s 4320-4500 right/left and s 9600-9780 right, ~100 m off | Six-sided basalt columns, not "big DARK PLAIN BLOCKS (stacked rectangular masses)". |
| CIN-F3 | "`_craneWays` clears by footprint (FOOT map) so the ruin by the slab stand goes" (Cinder.js l.72, l.3314-3348). | slab stand at -1212,132,136 (the still showed "ruin arches right against its slab's front-right"); probably the s 5040 left "slab stand edge" (not confirmed) | No ruin against the slab stand's front-right. |
| CIN-F4 | Main's crater work after the seat lap (HANDOFF 4bd): pyramids (`farcone`), thirteen falls (`lavaCascade`), mist, embers, eruptions, rock (`heatGlow`). | Caldera Ring and the horizon | As HANDOFF 4bd describes; WAITING FOR THE OWNER'S VERDICT. Main checked by stills and audits, not from the seat lap. |

## FIXED AND VERIFIED

None by the helper. (Main's own checks on its crater work, HANDOFF 4bd: `check quick` clear, `lap-test cinder boost` PASS 0.25 ms, pyramid clean in zfight and inside-out.)

## NOT YET LOOKED AT

- Side routes: The Cutback, Leap of Faith (layouts/cinder.js `routes()`).
- Drone pass; Medium pass.
- The Caldera Ring and the cave from the seat in the current build (after HANDOFF 4bd).
- NEXT item 3: "the two Cinder slab stands after the last changes": sr-g looked at both by still (one good, one with the ruin, CIN-F3) but before main's 4bd changes and before its own FOOT fix was built.
- Frame cost after the merge.
