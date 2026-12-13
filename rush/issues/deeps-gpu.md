# The Deeps (deeps): GPU driver's-seat review

Lap 12531 m, q=high, nightfall (default). up(): ready, errs [] (none). Start frame 3.76 M tris / 867 calls on the first load (1.79 M / 359 on a later reload).
Done: A (209 driver's-seat stills, every 60 m, 0-12520), B (51 drone stills, every 250 m), C (about 20 closer looks plus prop sheets of 36 props through `__review.props`). Ranked most noticeable at speed first.
Scope: The Deeps only (the coordinator moved Wake and Solstice to other reviewers).

## Ranked list

- DEEPS-G1. s 6360-6960, the town street. Buildings stand right at the road edge. In the driver's-seat look at 6420 the car runs centimetres from a flat orange plank wall that fills the left half of the view. Speed drops to 207-290 here. The facades are big flat colour panels (yellow, orange) with a few round windows; up close they show no relief. Prop: town kit fronts (`front_arch`, `front_shutter`, `front_round`, `upwin`, `shade`, `cornice`) in Deeps.js ~3650-3760. KIND: PLACE. SIZE: L.
- DEEPS-G2. s 3120, 4920, 8820-8880, at the forks and flyovers. A flat black slab lies across the road just ahead of the car, with no detail and no lit edge. It reads as a block on the road. The drone at 4935 shows it is the thick end face of a raised road deck where the two routes split or cross. Prop: road/flyover deck geometry (unknown file). KIND: MODEL. SIZE: M.
- DEEPS-G3. s 240-420, the dive into the chasm. The houses on the shaft walls hang in pure black: the shaft walls get no light, so from the road the houses read as floating and tilted in a void. The same black is under the overhangs of the slot canyon at 2940-3120: rocks overhead are pure black shapes with no form. Prop: `cliffhouse`/`clifftower`/`cliffhall` (Deeps.js ~7727), `overhang` (Deeps.js:3168), `hangrock` (Deeps.js:1024). KIND: LIGHT. SIZE: M.
- DEEPS-G4. s 4750-6000, 8750-10250, the lava lakes. The lava surface is a regular grid of hexagon tiles, each with a small ring. The pattern repeats plainly, both from the drone and from the road (4850, 8870). Glowing discs with geysers sit on it (4935). The lava does not look thick or gloppy. Shader: unknown (lake material, probably Deeps.js). KIND: ANIM. SIZE: M.
- DEEPS-G5. s 5640-5880, the big lava fall right of the road. It is a wall-sized bright sheet of vertical streaky columns with a hard top edge. A hard-edged bright yellow band lies along the road's right edge beside it. The smaller falls down the cliffs (3300, 3960, 4320-4440, 7440-7560, 9840-9900) are flat glowing strips. Prop: `chute` (Deeps.js:522, a flat slab with two ears on the prop sheet) and `lavamouth` (Deeps.js:468), plus the five flows (Deeps.js ~6541). KIND: ANIM. SIZE: M.
- DEEPS-G6. s 1440-1620 and 11400-11640. The rib arches over the road are one bent pale tube with blob ends and a box cross on top. They are bare cylinders in one flat colour, the joints are boxes, and there are no fixings. They are the most-seen prop on the circuit (54 m wide, x27). Prop: `ribpair` (Deeps.js:3207). KIND: MODEL. SIZE: L.
- DEEPS-G7. s 60 and 152, just past the gate. Two tall dark towers with one long flat glowing orange strip each. From the road they are plain dark boxes with a "glowing rectangle". Prop: `spantower` (Narrows.js:1123). KIND: MODEL. SIZE: M.
- DEEPS-G8. s 3120 and walls of the canyon run (912-3128). A glowing "Y" on the rock wall is a flat yellow panel stuck on a box, a prototype "glowing rectangle". Prop: `fissure` (Deeps.js:3227). KIND: MODEL. SIZE: S.
- DEEPS-G9. s 1260-2640 and 11460-12300. The crystals are plain prisms in one flat colour (lilac or cyan). The big ones jutting from the wall over the road (2160) are flat-shaded slabs. On `geodegiant` the crystals are flat white spikes in a lumpy rock. Prop: `crystal_0`/`crystal_1` (Deeps.js:930), `geodegiant` (Deeps.js:2739). KIND: MODEL. SIZE: M.
- DEEPS-G10. s 8640-8700, the lava gate. The pillars either side carry thin vertical glowing yellow bars, which read as flat glowing strips. Prop: unknown (gate near `firebowl`, s 8761-8809). KIND: MODEL. SIZE: S.
- DEEPS-G11. s 4980-5580. A long canyon with nothing near the road: plain smooth dark walls and no props for about 600 m. KIND: EMPTY. SIZE: M.
- DEEPS-G12. s 2940-3120, the slot canyon. The red walls are smeared with long vertical streaks (a stretched texture). KIND: MODEL. SIZE: M.
- DEEPS-G13. s 3840-3960 (drone 3880). A long straight plain black bar spans from the glowing spire by the volcano to the canyon wall, over the road. It is one box with no structure and no fixings at either end. Prop: unknown. KIND: MODEL. SIZE: M.
- DEEPS-G14. s 540-600, 780, 1920, 2220, 5160, 5340, 5760, 9420, 11940-12000. Bright yellow-white streaks lie on the road surface and smear into long white-hot shapes at speed. I am not sure whether they are boost pads or lava glow on the road. KIND: LIGHT. SIZE: S.
- DEEPS-G15. s 8820-9120. Yellow lightning zigzags hang in the air over the lava canyon, with nothing that makes them. KIND: LIGHT. SIZE: S.
- DEEPS-G16. s 11520-11820, the surface run in. The hoodoos are stacks of low-poly blobs. Prop: `hoodoo` (Deeps.js:2708). KIND: MODEL. SIZE: M.
- DEEPS-G17. Prop sheet; seen in the town. The hanging vines are flat pink diamond cards on sticks under flat pink slabs. Prop: `vine` (Deeps.js:3755). KIND: MODEL. SIZE: M.
- DEEPS-G18. Prop sheet. `hornito` (Deeps.js:484) is a plain cone with two flat glowing yellow bars on it. In `front_round` (Deeps.js:3680) the round window sits on top of a plank block, joined only at one corner. I did not confirm either in the world. KIND: MODEL. SIZE: S.
- DEEPS-G19. s 10000-10270, the lava island. A huge spiky mass of cracked-lava spikes with glowing eyes stands beside the road. From the road it reads as a glowing golden mesh blob, not a creature or a rock. Next to it, `titanegg` (Deeps.js:3112) is an egg made of flat orange triangles. I am not sure what the spiky mass is. KIND: MODEL. SIZE: M.
- DEEPS-G20. s 1080 and 8100. White-hot blobs: a blown-out glow beside the road at 1080, and a white blob on the road ahead at 8100. Not checked closer. KIND: LIGHT. SIZE: S.
- DEEPS-G21. s 11160-11280, in the air after the big ramp. Orange flat squares drift in the sky as embers or debris. KIND: ANIM. SIZE: S.
- DEEPS-G22. s 0 and 12240-12520. The grandstand crowd reads as coloured noise from the car. KIND: MODEL. SIZE: M.
- DEEPS-G23. s 120. A flat stretch with nothing near the road; there are only low buildings far off. KIND: EMPTY. SIZE: S.

## Not reproduced (probably the tool)
- s 3780: one sheet still was washed flat grey. A later `at(3780)` gave a reset to the grid, and 3800 looked normal. The drone at 11250 was also grey-washed. The grey is probably the reset fade, but I am not sure.
- s 10740: one sheet still showed the start gate and grandstands at 306 km/h. A later `at(10740)` showed the normal canyon, so this is probably a reset frame.
- s 3060: the "cone" flame jet was not there on the second look.
- Cliff houses "hovering with sky behind" (7140, 7740): at(7740) shows them set into the cliff. That was wide-angle distortion on the sheet. The real problem is the darkness, in G3.

LOOKED FINE: 4250 and 9250 (raised road stands on pillars), 4560-4740 and 8400-8580 (boost ring tunnels), 10860-11100 (rise into the ramp), 7620-8340 (cliff town from the road), 3800 (volcano and smoke column), `hoist` (Deeps.js; well built, with rope and load), `hangrock` model (in the world it is too dark, see G3).
NOT LOOKED AT: closer looks at 1080 and 8100 (G20) and 2340-2640 (the orange blob particles looked soft on the sheets); `whirligig`/`windsock` (did not notice them from the road); props beyond the top 24 of the `props()` list, apart from the named suspects.
