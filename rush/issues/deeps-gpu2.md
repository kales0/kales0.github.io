# The Deeps (deeps): GPU review 2 (after round 12)

Owner's Chrome, RTX 3080 Ti, q=high, default light (nightfall). up(): ready, length 12531 m, 3.97 M tris / 879 calls at the start, errs [] (none).
Items already listed by the fixers in deeps-r13.md (fissure lips R1, G11 sparse R2, G23 s 120 R3, town street every-30 m check R4, G20/G21 R5) and the lava/Firefall tiling and shaft walls left for the owner are NOT listed again below.

## V. Do round 12's fixes hold?

- DEE-1 trike (tailboard, tail lamps): HOLDS. Prop sheet front and below: no fighting faces seen, lamps sit on the bed.
- DEE-2 stall (Narrows.js): HOLDS. Front, behind and below clean; planks and side boards meet.
- DEE-3 floodrig (hand-rails vs kick plates): HOLDS. Rails clear of the plates on the sheet; the platform reads as a working rig.
- DEE-4 chute (wall loft, drips): HOLDS as a fault fix (no floating drip beads seen), but the model is still a flat slab with two upright "ears" and a few sticks (686 tris): it reads as a prototype on the sheet (see the ranked list).
- G9 ribpair rebuilt (props/ribpair.js), s 1440-1620: HOLDS. From the seat at 1500 the arches read as bone ribs with a vertebra row; alone it is one thin even rib per side with blob feet, plainer than its 4128 tris suggest, but acceptable at speed.
- G16 hoodoo rebuilt (props/hoodoo.js), s 11760: HOLDS. Banded column with cap and talus, reads as natural rock from the seat and alone from front, behind.
- G3 rockarch rebuilt (props/rockarch.js), s 2130 / 3040: HOLDS for colour (red basalt now, matches the walls; not black). From the seat at 3040 it reads as rock. Alone it is still a smooth even sausage with a few lumps at the feet; the "ragged bedded sweep" does not show at sheet size.
- G9 crystals (`sparGeo`, crystal_0/1), s 840, 2160: DOES NOT HOLD fully. Alone and from the seat they are still clean six-sided prisms in one flat lilac or cyan per face band (lower half dark, upper half glowing). No chips, inclusions or growth steps; reads as a primitive at 15 m size.
- geodecrown (x637, the town roof crystals): DOES NOT HOLD. Alone: plain flat WHITE prisms, no tint, no shading variation, on a lumpy rock base. In the town drone (6500) they read as clusters of bright magenta/white blocks on every roof.
- G3 overhang / hangrock basalt colours, s 2850-3120: HOLDS for colour (red rock, not black). But the overhang's "cracks set into the underside" DO NOT HOLD: from the drone at 1980 they are two straight flat bright-yellow bars under the rock (glowing rectangles). Both models are still coarse low-poly lumps (hangrock 304 tris: a faceted ball with cone spikes).
- G3 slot canyon s 2940-3060 (black overhead): DOES NOT HOLD. From the seat the things over the slot are still pure black flat silhouettes; the drone at 2960-3000 shows they are the flat undersides of cliff buildings / plank platforms spanning the slot.
- G8 fissure rebuilt: lips left to R1 (not repeated).
- G17 vine rebuilt (sway): sway HOLDS (motion not checked by me; the static model looks whole), but the leaves are still flat diamond cards on thin stems under a slab: DOES NOT HOLD as a model.
- G18 hornito: HOLDS. Lumpy cone with glowing vents and a lit crater; no longer a bare cone with glow bars.
- G18 front_round: HOLDS from the front (the round window now sits in the wall). From behind it is an open frame with the window on a post (back not seen from the road).
- G1 THE TOWN STREET (props/fronts.js), s 6345, 6420, 6600, 6725, drone 6500: HOLDS on the right side (stone-framed doors, shop counters, shutters, balconies, lamps read well). The car still runs a hand's width from the LEFT-side house fronts at 6345, 6420 and 6725 (the whole left half of the view is a blurred wall); that is placement, see ranked list.
- G19 titanegg rebuilt, s 10250 (cam beside it): HOLDS. Cracked glassy eggs with glowing cracks on a lit nest of rock.
- G13 long wall-fall chutes refused, drone 3880: HOLDS. No bar over the road.
- G10 Great Wheel tower seams (basaltpier): COULD NOT FIND the columns close up (my camera at 2747,-8,-629 was inside dark rock; at 385,15,-1005 I got a stacked-block tower face). From the drone at 560/656 no cliff-tall glow bars are seen: no fault seen.
- G15 wall seams of fire as cracks, s 8880-8900, 10120: HOLDS. No zigzags in the air; short cracks on the walls.
- G7 spantower / start gate seams, s 60, 152: HOLDS. Alone: jagged thin seams on a stacked basalt column; at s 60 the gate columns no longer show a long glow strip.
- G20 floodrig pool s 8100: HOLDS. The road ahead is a soft grey sheen, not a white blob.
- G11 emberboulders / hoist s 5300: still sparse (that is R2, not repeated).
- Terrain heatGlow far 250, shaft s 330: HOLDS in part. The cliff houses in the shaft are now lit and read as set into the walls; the walls are visible dark red, not a void.
- SHARED landing ends / flyover ends (TrackMesh), s 3040, 3090, 3120, 8880: HOLDS IN PART. The deck end now has a lit cyan nosing, but from the seat it is still a dark flat slab hanging across the canyon right ahead, with a dark block under it in the middle of the view at 3040-3120; the ribbed underside and lamps do not read from the seat.
- SHARED flyover undersides: COULD NOT confirm girders/lamps from the seat (dark); 8860 drone shows the deck end sitting on a big plain dark block over the lava.
- SHARED boost pads, launch gates, road in the dark, exhaust: no fault seen at 540, 1500 (pad chevrons), 10950 (hoop run), 8100 (night road reads grey, not white). Exhaust not judged (behind the camera from the seat).
- SHARED creatures / shows: the Cinderback (owner-approved shader) at 10120-10270 unchanged; G21 orange objects after the ramp still there at 11200 (left to R5).

## A. Driver's-seat lap, a still every 60 m (0-12525, 210 stills) — notes

- s 0-120 (start/gate): the gate reads well. At s 60 two large plain dark box masses stand right at both edges of the view (grandstand backs or the gate's side blocks): no detail at all, pure dark slabs.
- s 240-480 (the Drop): houses on the shaft walls lit; fine from the seat. Drone 250: the shaft around the houses is still a black void (left to the owner per r13).
- s 720, 960, 1980, 2130-2160, 2460: a large blown-out white-yellow glow on the right side of the canyon run (behind crystals / at the arch), no visible source from the seat; it smears into a white-hot band.
- s 1800, 9420-9480: lava on a steep wall/bank shows a regular honeycomb (hex) pattern, flat glowing; repeats plainly.
- s 2400: a single thin, perfectly straight bright orange line runs from the sky down to the road edge ahead-right (a lava pour or seam seen as a hairline).
- s 2940-3060 (slot canyon): the overhangs/rim above the slot are pure black flat silhouettes against the sky (no form, no light). The canyon walls have long vertical streaks (stretched texture).
- s 3040-3120: the flyover/landing deck end hangs across the slot right ahead: dark slab with a cyan lit edge, with a dark block under it in the middle of the view.
- s 3480-4060 (towards the volcano / Trident): nothing near the road for about 600 m: bare dark ground, plain dark walls, houses only high on the walls. Grey flat searchlight wedges (3540-3660) are the only feature.
- s 4320-4440, 4620, 8700: lava falls from wall mouths (`chute`) read as even-brightness flat glowing ribbons / neon tubes, no thickness or turbulence.
- s 4980-5340: sparse (R2, not repeated). s 5640-5880 Firefall (left to owner).
- s 6000-6120, 7140-7380, 9540-9660, 10440-10740: searchlight beams are hard-edged pale grey translucent wedges across the sky and walls.
- s 6120-6300 and 7140-7380 and 10380-10740: nothing within ~100 m of the road for 200-350 m; bare dark ground both sides, houses far up the walls.
- s 6345-6960 THE TOWN STREET: at nearly every still the car runs a hand's width from a house front on one side (6345, 6420, 6480, 6540, 6600, 6720, 6780, 6840): half the view is a motion-blurred wall of colour. The far fronts read well.
- s 7800: one still showed lumpy orange puffs right of the road; at(7800) again showed nothing there (a show moment; not sure what).
- s 8940-9000: the wall seams read as short straight thin orange lines at distance (acceptable; no bolts in the air).
- s 9000-9060, 9600: flyover undersides with lamp lines: read well.
- s 9840-10260: the Cinderback (owner-approved) reads from the road as a glittering golden mesh mass (not repeated as a fault).
- s 11160-11280: the jump: orange blocks in the sky (G21, R5; not repeated).
- s 11400-11820: ribs, spine and hoodoos read well.
- s 12240-12525: grandstands: dark slanted roofs, crowd reads as coloured noise at speed (G22 from round 11, unchanged).

## B. Drone pass, every 250 m (0-12500, plus 560, 656, 1080, 3880, 4935, 6500, 8860, 10950, 11200) — notes

- 250: the Drop's shaft around the cliff houses is a black void (owner's eye, r13).
- 2960-3000: over the slot canyon hang large plain flat box undersides (cliff building floors / plank platforms) — these are the pure black silhouettes seen from the seat at 2940-3060. One is a dead-flat dark rectangle tens of metres across with no beams or detail underneath.
- 3500, 6250, 7250, 7750, 9750, 10500, 10750: searchlight beams are hard-edged grey wedges.
- 3880: no bar over the road (G13 holds).
- 4750-6000, 8750-10250: lava lakes: hex/crack tiling (owner's eye, not repeated). Boulders sit in the lava channels at 5250.
- 8860, 9000: the flyover deck end over the lava sits on a large plain dark block / wedge with a flat top: reads as a bare slab beside the road.
- 10000: white-cored glowing discs on the lava (geyser pools) — bright but read as pools.
- 11000: a bright orange glowing rhombus/spike stands in a lava crack right of the ramp (not sure what it is).
- 11500-12250 (the surface): dozens of black posts with white rings (some topped with crystals) and black lumps with white streaks stand around the road; from the drone they read as plain cylinders and blobs.
- 12250-0: grandstands, crystals and gate read well from above.

## C. Every prop alone (props(null,'',0..96) front; behind and below for the built, hanging and bridging ones) — notes

101 props listed (+ fronts, ribpair, floodrig shown separately). Reads as prototype / wrong:
- `geodecrown` (x637, town roofs), `geodeeye` (x305, set in walls), `geodegiant` (x19): the crystals are flat WHITE untinted prisms/cones with no shading change; `geodeeye` is a ring with flat white teeth. (Deeps.js 1164, 1210; geodegiant Deeps.js)
- `crystal_0` / `crystal_1` (x176): clean six-sided prisms, two flat colours (dark lower half, glowing upper half). (Deeps.js `sparGeo` / `crystal()`)
- `vine` (x187): leaves are flat diamond cards. 
- `chute` (x21): a flat slab with two upright ears and sticks, 686 tris. (Deeps.js:606, placed by `_wallFall` Deeps.js:5897-5930)
- `overhang` (x5), `hangrock` (x27), `rockarch` (x8): coarse faceted lumps / a smooth even sausage; overhang carries straight glow bars underneath.
- `apse` (x15): alone, from front and behind, the windows, door and rail hang in the air with no wall joining them (not sure how it reads in the world: it should sit on a drum end of the terrace).
- `whirligig` (x87): the crystals at the head look detached, floating beside the top of the column (sheet crops the top: not sure).
- `wallwear_0/_1` (x480): a pale pink oval card with hexagon bumps; not seen in the world close enough to judge.
- `monolith` (x42, Deeps.js:2968): reads as a black post with a white band; from the drone the surface (11500-12250) is dotted with them like bollards.
- `cliffhall` (x6) / `clifftower` (x15) from behind: plain windowless boxes (backs normally against rock); `cliffhall` from below: a flat floor on stilts (this is the black slab over the slot canyon, see H2). (Narrows.js:795-879)
- Plain but small/acceptable at speed: `roofdome` (170 t), `awning` (flat sheet, 132 t), `banner` (flat strip), `blindarch`, `cord` (bare cylinder, a cable), `viahead` (slab on struts).
- Fine: trike, stall/stall_0-2, floodrig, floodyoke, hoist, ropebridge, gantry, king, foundry, kiln, tanker, hauler, skiff, mast, lampmast, lampstick, lantern, dish, brazier, firebowl, jars, planter, all 24 shopsigns, x_gantry/foot/leg, x_boardpost, x_fork/x_ahead, wheelguide, hornito, titanegg, emberboulder/emberrock/lavamouth/hangember, spantower, hoodoo, front_arch/shutter/round, shade, cornice, pilaster, windsock, pennants, ribbons, spikeplant, volcano, basaltpier, fissure (R1).
No face the wrong way or see-through part seen on any prop sheet, apart from the open backs noted (apse, front_round, cliffhall/clifftower rear blank).

Closer looks done: 3090 / 3040 (deck end in the slot), 2120 (white glow), 840, 6345, 6725, 2990, 7800, 11560, 40, titanegg cam, drone 1980 (overhang bars), 2960/3000 (slab over the slot), 8860, 11200, 12000.

## D. Ranked list (most noticeable at speed first)

- DEEPS-H1. s 6345-6960, the town street. At nearly every seat still (6345, 6420, 6480, 6540, 6600, 6720, 6780, 6840) the car runs a hand's width from a house front on one side, so half the view is a motion-blurred wall of colour; the rebuilt fronts can only be read on the far side. Prop/method: town street layout (Deeps.js town terrace placement, fronts in props/fronts.js). KIND: PLACE. SIZE: L. WHOSE: circuit (Deeps.js).
- DEEPS-H2. s 2940-3060, the slot canyon. Overhead, the things spanning the slot are pure black flat silhouettes from the seat; from the drone (2960-3000) they are the flat, featureless undersides of cliff buildings and plank platforms, one a dead-flat dark rectangle tens of metres across. Prop: `cliffhall` / `cliffhouse` floors (Narrows.js:795-879) and the platforms over the slot (unknown). KIND: LIGHT. SIZE: M. WHOSE: circuit (Narrows.js / Deeps.js).
- DEEPS-H3. s 720, 960, 1980, 2130-2160, 2460, the canyon run. A large blown-out white-yellow glow fills the right side of the view, with no source seen from the seat; it smears into a white-hot band at speed. Not sure of the source: at 1980 the drone shows the `overhang` with its glow bars right there; elsewhere it may be lava-fall glow. KIND: LIGHT. SIZE: M. WHOSE: circuit (Deeps.js), unknown which object.
- DEEPS-H4. s 1980 (and the other four overhangs), the canyon run. The `overhang` "cracks set into the underside" are two straight, flat, bright-yellow bars under a coarse faceted red lump: glowing rectangles. Prop: `overhang` (Deeps.js). KIND: MODEL. SIZE: M. WHOSE: circuit.
- DEEPS-H5. s 3480-4060, towards the volcano and the Trident. About 600 m with nothing near the road: bare dark ground, plain dark walls, houses only high on the walls; only hard grey light wedges. KIND: EMPTY. SIZE: M. WHOSE: circuit (Deeps.js).
- DEEPS-H6. s 840-2640 and 11640-12180. The crystals jutting over the road are still clean six-sided prisms in two flat colours (dark lower half, glowing upper half), no chips, steps or inclusions. Prop: `crystal_0`/`crystal_1`, `crystal()` / `sparGeo` (Deeps.js). KIND: MODEL. SIZE: M. WHOSE: circuit.
- DEEPS-H7. Town roofs (6360-7000), walls, the canyon run. The geode crystals are flat WHITE untinted prisms and cones: `geodecrown` on every roof (x637) reads as bright white/magenta blocks from the drone; `geodeeye` (x305) is a ring of flat white teeth; `geodegiant` has white spikes. Prop: `geodecrown`, `geodeeye` (Deeps.js:1164, 1210), `geodegiant`. KIND: MODEL. SIZE: S. WHOSE: circuit.
- DEEPS-H8. s 3540-3660, 6000-6120, 7140-7380, 9540-9660, 10440-10740 (drone 3500, 6250, 7250, 7750, 9750, 10500). The organisers' light beams are hard-edged pale grey translucent wedges, not soft shafts; they read as grey sheets across walls and sky. Method: "the beams of the organisers' lights" (Deeps.js ~9845, beamMat). KIND: LIGHT. SIZE: S. WHOSE: circuit.
- DEEPS-H9. s 4320-4440, 4620, 8700 (and the 21 wall falls). Lava pouring from the wall mouths is an even-brightness flat ribbon / neon-tube shape with no thickness, break-up or splash; the `chute` prop itself is a slab with two ears. Prop: `chute` (Deeps.js:606), `_wallFall` (Deeps.js:5897-5930), 'falling fire' (Deeps.js ~5879). KIND: ANIM. SIZE: M. WHOSE: circuit.
- DEEPS-H10. s 3040-3120 and 8860-9000. A road deck end crosses ahead as a dark slab with only a cyan edge lit, with a dark block under it in the middle of the view at 3040-3120; over the lava (8860, 9000 drone) the deck end sits on a large plain dark block / wedge. Not sure whether the block is TrackMesh's landing end or the circuit's terrain. KIND: MODEL. SIZE: M. WHOSE: shared src/render/TrackMesh.js (landing ends) or circuit — not sure.
- DEEPS-H11. s 6120-6300, 7140-7380, 10380-10740. Nothing within about 100 m of the road for 200-350 m each; bare dark ground both sides, houses far up the walls. KIND: EMPTY. SIZE: M. WHOSE: circuit (Deeps.js).
- DEEPS-H12. s 2400. A single thin perfectly straight bright orange line runs from the sky down to the road edge ahead-right. Not sure what it is (a lava pour or seam seen edge-on). KIND: LIGHT. SIZE: S. WHOSE: unknown.
- DEEPS-H13. s 1800, 9420-9480. Lava on a steep wall / banked slope shows a regular honeycomb of hexagons, flat glowing, repeating plainly (may be the same lava shader the owner was left to judge; listed because it is on walls, not the lakes). KIND: ANIM. SIZE: M. WHOSE: Lava.js (shared) or circuit — not sure.
- DEEPS-H14. Town (6744, 6824 and 185 more). The `vine` leaves are flat diamond cards on thin stems (sway is fine). Prop: `vine` (Deeps.js). KIND: MODEL. SIZE: M. WHOSE: circuit.
- DEEPS-H15. s 40-60, just past the gate. Two tall plain dark blocks stand right at both edges of the view with no detail. Not sure what they are (grandstand ends or gate side blocks). KIND: MODEL. SIZE: S. WHOSE: unknown.
- DEEPS-H16. s 2130, 3040 (and 1980). `rockarch` reads as a smooth even sausage with a few lumps at the feet; `hangrock` is a faceted ball with cones. Colour is right; form is low-poly. Prop: props/rockarch.js, `hangrock` (Deeps.js). KIND: MODEL. SIZE: M. WHOSE: circuit.
- DEEPS-H17. s 11500-12250, the surface. Dozens of `monolith` posts read from the drone as black bollards with a white band, and black lumps with white streaks lie between them (not sure what the lumps are). Small from the seat. Prop: `monolith` (Deeps.js:2968), strewn by Narrows.js:1305-1310. KIND: MODEL. SIZE: S. WHOSE: circuit.
- DEEPS-H18. Prop sheet: `apse` (x15) windows, door and rail float with no wall joining them, from front and behind; `whirligig` (x87) crystals look detached from the column head. Not confirmed in the world. KIND: MODEL. SIZE: S. WHOSE: circuit (Deeps.js:4341/7398; Narrows.js).
- DEEPS-H19. s 11000 (drone). A bright orange glowing rhombus/spike stands in a lava crack right of the ramp. Not sure what it is. KIND: OTHER. SIZE: S. WHOSE: unknown.
- DEEPS-H20. Prop sheet: `wallwear_0/_1` (x480) are pale pink oval cards with hexagon bumps; `cliffhall`/`clifftower` backs are blank boxes. Not seen in the world close enough to judge. KIND: MODEL. SIZE: S. WHOSE: circuit (props/fronts.js; Narrows.js).

KINDS: PLACE 1, LIGHT 4 (H2, H3, H8, H12), EMPTY 2 (H5, H11), ANIM 2 (H9, H13), MODEL 10 (H4, H6, H7, H10, H14, H15, H16, H17, H18, H20), OTHER 1 (H19). Total 20.

LOOKED FINE: 240-480 from the seat (houses lit), 1440-1620 and 11400-11820 (ribs, spine, hoodoos), 4500-4740 and 8400-8580 (boost ring tunnels), 5160/5340 boost pads, 6500 town from the drone, 7560-8100 cliff town, 8100 road (G20 pool), 8880-9120 (no zigzags; flyover undersides with lamp lines at 9000-9060, 9600), 9250 raised road on piers, 10250 titanegg, 10800-11100 hoop run and ramp, 12240-0 grandstands/gate from the drone; props: trike, stall, floodrig, hoist, gantry, king, foundry, tanker, hauler, shopsigns, hornito, spantower, fronts.

NOT LOOKED AT: Medium quality; noon or other light (`tod`); shows in motion (`run(true)` not used); vine sway and creature animation; exhaust (behind the seat camera); the black lumps on the surface (H17) and the white streak source at 960/2130 (H3) up close; basaltpier columns close up (camera landed inside rock); props from below other than the twelve hanging/bridging ones.
