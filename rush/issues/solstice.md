# Solstice — fault list

Sources: /home/claude/sr-d/PROGRESS.md (helper r11-d, lines 10-26), NEXT.md "WHAT REMAINS" items 1-6 and the notes after it, HANDOFF 4bb, 4bc.
How much was read: the whole main lap from the driver's seat, at dusk, High, first person, every 60 m (runs sola-b0..b5: s 0-7440 and 14760-14940; run sol-dusk-b: s 7500-14700). Frames s 14940-14980 not confirmed read. No side route, no drone pass, no Medium pass, no other hour of the sky.
Merge state: sr-d's Props.js is byte-identical to main (cmp, checked for this list).

## OPEN

| id | where | what is wrong | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| SOL-1 | s 7740 | "whole frame grey-white (flash? car in something?): CHECK." Never re-shot. (The same kind of whole-frame grey wash was seen on Dreadnought at s 6480/6510, 7860 and drone 1000, where helper h suspected the tour's teleport or a post effect: see DRE-1.) | unknown | OTHER | M |
| SOL-2 | whole lap (patrols from the carrier and the fort) | Solstice's fighters are not flying: `jetfly` is defined but never placed. NEXT: "fly `jetfly` round Solstice (patrols from the carrier and the fort: a mover like Broadside's `fighterfly`, paths walked clear of road, towers, islands and the other flyers as Solstice's balloons are), with the gear folding as it leaves the deck." HANDOFF 4bb: "Solstice's `jetfly` is still not placed." The interceptor's shape is still WAITING FOR THE OWNER'S VERDICT. | `jetfly` def src/world/Props.js:4473 (interceptor from src/world/Interceptor.js); the mover to copy is `fighterfly` in src/world/scenery/Broadside.js:920; placement would go in src/world/scenery/Solstice.js | ANIM | L |
| SOL-3 | s 8220-8940 (the loops) | "headlamp white disc on road ahead (shared, known)". Main's, not the helper's. | the car's headlamp: `this.headlight` SpotLight, src/Game.js:281 (beams: src/render/CarModel.js:487) | LIGHT | M |
| SOL-4 | s 6780 | "car airborne over a deck-like structure with a white headlamp band (to check from drone: which prop)". Never identified. | unknown | OTHER | S |
| SOL-5 | carrier (not located on the lap) | The carrier was not in the s 4320-5700 frames: "Carrier not in these frames: locate it." NEXT item 4: "the carrier stern's flat parts" are below the bar; item 3: "the carrier's stretched bays close up" not looked at. | `carrier` (carrierPair) src/world/Props.js:4251; decks laid by `_carrierDeck` src/world/scenery/Solstice.js:1103 | MODEL | M |
| SOL-6 | floating islands, s 11820-12540 and s 1440-2820 | NEXT item 4: the floating islands' "thrusters" are below the bar (the helper fixed the undersides only). | `floatrock` src/world/Props.js:1173 | MODEL | M |
| SOL-7 | prop-local | zfight: "tank lit/lit 0.00" left after the helper's fixes. | `tank` src/world/Props.js:3501 | OTHER | S |

Not faults (judged by design in the log): hoverbuoys' cyan light cones "read as tractor beams (by design: hover cue)"; s 7320 `x_fountain` in the Lantern Parade "a hazard by design"; s 13500 black-glass monolith "by design"; s 10680-10860 canyon walls dark with cranes on top "plausible at dusk"; the Maelstrom whirl (s 4560-4800, 5340-5700) and the floodlit lifters (s 5520, 6000-6120) "main's; reads".

## FIXED IN CODE, NOT YET VERIFIED

| id | fix (as logged) | where to look | what it should look like now |
|---|---|---|---|
| SOL-F1 | Bunting reworked (Props.js `bunting`, `buntingB` l.5104-5237): "16 pennants with printed border inset both faces, darker sleeve over the cord, every 3rd a swallow-tail, varied lengths, top edge follows the sag; cord 3-sided." | s 0-240 (start straight, overhead) and s 11640-11700 (bunting over the road, seen from below) | Pennants with a pale border, a darker sleeve at the cord, swallow-tails among them, uneven lengths, hanging on the sag; not "flat plain triangles". NOTE, conflicting evidence: sheet sola-b0 (s 0-240) still showed "bunting plain triangles overhead", but the log says the sola-b* batches "started before this build may use either build"; sola-b1 onward is marked "new build". So the rework has not been seen. The planned ONLY / MOTION / FAR sheets for bunting were never made. |
| SOL-F2 | Barrel tube boost pads (main's, HANDOFF 4bc): a pad on a pipe's glass gets a dark plate bent to the wall (`_buildPads` `addStrip`, `onGlass`, src/render/TrackMesh.js). | s 9960, 10080, 10140, 10200 (Over the Barrel tube) | Pads read as pads on a dark plate on the wall, not "teal chevron panels cut across the tube rings". Main checked this on Starfall's tube only; the helper's tour (copy of e437) predates it. |
| SOL-F3 | Lips and landings lean back under the road with a 12 cm line (main's, HANDOFF 4bc, `sp()` in src/render/TrackMesh.js). | s 3480 (airborne over a gap: "headlamp lights the landing as a white slab (shared lamp)") | A dark prow with a thin line, no white slab. Main checked it at Starfall s 3000/3010 only; the helper's frames are from before. |
| SOL-F4 | Frame cost after the bunting and floatrock changes (built after the baseline). | start line, High | Baseline was 335/336 draws, 1462k/1462k triangles with "limit: no rise". Not re-measured after the changes. (Main's sea mesh went 53k -> 28k triangles in `1576`, HANDOFF 4bc, after the helper's copy, so main's own figure should differ; NEXT item 5 still says "solstice 1437k (at its limit)", HANDOFF 4bb says 1462k after the sea: the two disagree because of the sea's mesh.) |

## FIXED AND VERIFIED

| id | fix | how verified |
|---|---|---|
| SOL-V1 | Floating islands' undersides: `pillarGeo` `band` darkens/cools the beds toward the point, crystal-cold light on the lowest beds (same numbers far/near) (Props.js:671, `floatrock`). | From the seat, sheet sola-b1 (s 1440-2820, "new build"): "floating islands' undersides now read darker, crystals carry". Not re-read at s 11820-12540 where the fault was found; no FAR sheet. Seen in the helper's copy before the merge. |
| SOL-V2 | `crane` A-frame: legs end a hand apart against a new apex block (Props.js `crane` l.3644, comment l.3603); was lit/lit 0.02 m2 at -0.87,46,1.03. | zfight: "clean on foundry + crane". No still of the crane. |

## NOT YET LOOKED AT

- Side routes: "Over the Barrel" and "Lantern Cut" (layouts/solstice.js `routes()`); the barrel tube was seen on the main lap only.
- Drone pass (whole lap); the s 6780 structure was meant to be checked from the drone.
- Medium quality pass (whole lap).
- Day (non-dusk) sky: every frame was at dusk.
- s 14940-14980 (the run "ended at 121"; sola-b5 reached 14940).
- ONLY / MOTION / FAR sheets for bunting, floatrock, crane (planned, not made).
- NEXT item 3: "the lifters' vapour from the road"; `towercapb` (Props.js:2552); "the carrier's stretched bays close up".
- Waiting for the owner's verdict (not faults): the sea, the whirlpool, the exhaust, the interceptor's shape, the lifter and its cradle, the fort, the carrier, nightfall by default (NEXT, HANDOFF 4bb).
