# wake (Leviathan Wake): GPU review 2, after round 12

Owner's PC, Chrome, RTX 3080 Ti, index.html q=high, pump=1. up(): ready, length 10325 m, tris 1.84 M, calls 534, props 2113, errs [] (none).
Live build checked: the page carries `midnightsun:{cover:.25,cell:18e3`, so the round-12 cloud change IS in the build I looked at.

## V. Do round 12's fixes hold?

- x_hoop rebuilt (lashed rib tube with bindings), kits/wake.js: HOLDS. Alone (front, behind, below): a smooth tube with eight rope-lashing bands, no boxes left. From the road it reads as a bone hoop. The bands are plain rings, but acceptable.
- Whalers' camps (`whalecamp`, props/floemarks.js) x7: HOLDS as a model (tent, try-works, sledges, rack, mast with lookout cask, guys, pennant lines, rib-bone lamps; no floating or inside-out parts front/behind/below). From the driver's seat they are tiny at 68 m out, past the bank: at s 4984 the camp hardly shows at all. Little gain for the player at speed (see WAK-R1/R5, already listed).
- Lookout towers (`lookout`) x13: HOLDS. Trestle, braced, guyed, with a hut. It is the one new prop that reads from the seat (s 5512, right).
- Crushed hulks (`hulk`) x3: HOLDS, mostly. Ribs, keel and a broken mast set in snow. No planking at all, so it reads as a bare rib cage, not a crushed hull. Each rib stands on its own snow pad (below view).
- Camp gate (`campgate`) x2: HOLDS but thin. A single bone arch with two lamps hanging from it; one foot plate sits visibly higher than the other when seen alone.
- Pennant/edge poles (`icemark`, `campflag`): HOLDS. Pole, pennant and foot plate; flutter set.
- Quay gear (`quaygear`, s 128): HOLDS (small; reads as gear at the grid).
- The Stalwart slipway / slot walls (Stalwart.js): HOLDS. Cam in the slot: plating in strakes, frames, pipe runs, yellow catwalk rail, caged lamps with light pools. House faces now have framed windows, rails, pilasters; under-bridge lamps show. The deck containers (s 9960) are still flat-coloured boxes with faint ribbing: minor.
- Pier ledges (`pier`, x28): DOES NOT HOLD as a fix of WAKE-G10. Alone it is still a stack of plain octagonal slabs with one smaller octagon stuck on the side; from below a flat blue slab. No detail. `pierhead` is unchanged: a bare beam on two discs and two struts.
- `farberg` summit (G11): DOES NOT HOLD. Alone it is still a rounded blob with a band of studs; the new top is a small rounded lump, not a broken dome. From the road the far bergs show as flat grey slab shapes in the haze just above the horizon that look like they hover (s 600-720 drone, s 1110 seat). Not sure they are the farbergs: they are the only props at that range.
- Blue Room ice with bubbles and fractures (Leviathan._blue): HOLDS only faintly. From the seat (s 8640, 8820, 9000) the tube is still one flat cyan with pale rings and a few white flecks; no fracture or bubble shape reads at speed. Already listed as WAK-R3, not listed again.
- Leviathan rebuilt (Beasts.js): HOLDS. At s 1100 (drone) the airborne leviathan is a smooth body with fins and a row of lights, no faceting. At s 1160 one passes very close above the hoop.
- Colossus smoother (Colossus.js): HOLDS. At s 2620 a big jaw with a row of teeth beside the road, readable.
- Fin calves (Creatures.js): HOLDS as far as seen. Dark fins out on the ice at s 3480; nothing clashes with the camps or towers (WAK-R4: no clash seen at s 560, 2480-2730, 3490).
- Flyover underside / landing underside (TrackMesh): HOLDS. At s 1125 the deck overhead shows plating and cross girders and a pink lamp strip; the pier under it is white with a cap.
- Landing ends (TrackMesh), s 690-720 and 1150: HOLDS from the seat. The landing deck ahead reads as a fitted deck with a lit edge; no red slab seen.
- Boost pads (TrackMesh): HOLDS. Yellow chevron pads with frames read cleanly at s 5000 and in the drone at 1500-1750, 4750-5000, 7000-7500.
- Launch gates (trussed arches, TrackMesh): HOLDS. Dark trussed arches at s 180-480, 2460-2760, 6600-6660, 7560-7620 read as structure.
- Exhaust (Plume.js): HOLDS. Two soft cyan tinted flames at the car's tail (chase view s 5000), no polygons.
- Road at night / in the dark: no night on this circuit. The only dark road is inside the Blue Room (see A, s 8520-9060).
- THE SKY'S CLOUDS (Clouds.js `midnightsun`, 0.25 cover, 18 km cells): DOES NOT HOLD for the owner's wish. The sky still reads as DOZENS of separate small puffy cumulus, horizon to horizon, in every frame of the lap. Overhead each puff is perhaps a hand wide, but toward the horizon they shrink into rows of many tiny puffs, and there are no wide banks anywhere. Cover looks about 40-50 % of the visible sky, so the half-sky limit is met, but the look is still "tons of tiny clouds". They also read as cartoon cotton-wool (hard white tops, flat lilac shading), not photo-real. Seen at s 560-3490, 4424-4984, 8640-10080, and looking up at the start (cam 0,20,0).

## A. Whole lap from the driver's seat, every 60 m (s 0-10320, 20 sheets)

Notes as the sheets came (things already in wake-r13.md are not repeated as items):
- Sky, whole lap: dozens of small cotton-wool puffs horizon to horizon (see V). The faint thin arc/ring in the sky (old WAKE-G9) is still there top right at s 4740-5340, 5640-6300, 7020-7740 (a crescent planet with a thin halo arc).
- s 660, 1110-1130, 2940, 7800 (mid-gap over each jump): the landing ahead reads as a flat slab on ONE thin white column, like a table on a stalk, sitting in the line of the road. At s 1125, close, the slab's underside is plated with girders and a pink lamp strip, so the underside work holds, but the whole landing as seen from the gap still reads as a T-shaped table.
- s 1140-1260: 120 m of bare dark road and flat snow before the Great Wave; nothing near the road.
- s 1740: grey wash = boost flash (not a fault).
- s 2340-2460, 3060-3180, 3900-4140, 4380-5100, 5640-6300, 9180-9420, 10080-10200: flat snow either side, at most a tower or a tiny pennant far out. Part of WAK-R1 (already listed): not listed again, except the stretches outside its s 2040-7140 range: s 9180-9420 and s 10080-10200.
- s 3240-3720 (The Pack): the road is now a dark glossy blue, the same colour as the open water beside it, with yellow dashes both on the road and off to the sides. Where the road ends and the sea begins cannot be read at speed (the old white-road fault WAKE-G4 has turned into a blue-road fault).
- s 3360, 3540-3660: the floebergs right beside the road are blurry stacks of flat pale panels (shards like playing cards), sitting in a bright cyan ring on the water. Close look in C.
- s 5580, 6060-6120, 7020-7440, 8340-8400: the low sun right over the road is a white-hot disc with a long white streak down the road; at 5580 and 7140 it washes out the right half / the road ahead (old WAKE-G5, not fixed).
- s 6420-6540 (corkscrew): the road's underside overhead is a dark fan of radial stripes, reading like black corrugated sheet. Not sure if it is meant.
- s 8520-9060 (Blue Room): the road floor inside the bright cyan tube is near black-navy; the bright ice around lights nothing on it. (The tube itself is WAK-R3.)
- s 9360-9720: fireworks over the Stalwart read as soft coloured sparks: fine.
- s 9960 (sheet): pale blue/pink blobs high in the sky between the funnels: the fireworks; fine.
- Pennant/edge poles s 240-480: too small to read from the seat (one red pennant at 360, nothing else).

## B. Drone pass, every 250 m (s 0-10250)

- Horizon, every drone frame with open sky (s 600-720, 2250-4500, 9000-10250): a row of flat-topped pale grey slabs sits ABOVE the sea line in the haze, evenly spaced, their bases lost, so they read as grey rectangles hovering in the sky band. They are the tabular far bergs (`farberg`, Leviathan.js `_horizon`, 26 at 2.6-7 km, y -4): their shape is meant (flat-topped berg), but the fog takes the lower part and leaves a floating slab. Also seen from the seat (s 1110, 1140, 2940).
- s 1000-6250: the open-water edges are still hard stair-steps with a bright rim (old WAKE-G6, listed in HANDOFF 4bf as left; not listed again).
- s 3250-3750 (The Pack): from above the road surface is a cracked-plate pattern in dark blue, edges with a thin white line; from the seat (A) the edges are lost.
- s 5000-6750: a straight pale translucent band runs beside the road on the ice, parallel to it, 20-40 m out (s 5100, 5600, 6300 high view). Not sure what it is: probably the ploughed lane in Ground.js or a side route's surface. It reads as a flat glassy strip, not as snow or road.
- s 2500-2750: leviathans, Colossus and camps: no clash (camp/tower clear of the leap paths).
- s 7750: the Berg Ramp landing over the crevasse sits on a single post (same T-table look as in A).
- s 0-250, 9750-10250: start quay, Stalwart, fireworks: fine from above.

## C. Every prop alone (34 props, front and behind; flying/hanging/bridging ones from below) and closer looks

Props that read below the bar alone (the rest are fine: quaystand front, rib, gantry, floeberg, whaleback, quaygear, icemark, campflag, tusk, lookout, whalecamp, floestand, skull, x_ahead, x_fork, x_hoop, x_gantryfoot, x_gantryleg):
- `bergstand` x1 (s 2464, 74 m right; Wake.js ~l.672): a tall smooth pale-blue tiered blob, one flat colour, no ice texture, with the grandstand on top. Close (cam 20,25,-1330) it reads like a plastic cake. It is big in frame from the road at s 2160-2340.
- `x_ridge` x6 (kits/wake.js, Extras.js `ridge`; s 3416-3728 at 11-21 m from the road): a cluster of flat translucent panels like stacked sheets of glass, with a bright cyan ring drawn on the water round its foot. The ring has no cause; the panels read as cards, not ice. Close at cam (1180,16,-1225).
- `pier` x28 / `pierhead` x27 (under the raised road): still plain octagon slabs and a bare beam on two discs (see V).
- `farberg` x26: blob with stud band, flat top (see V and B).
- `hummock` x68: flat plate slabs (WAK-R5 already lists the plain plates: not repeated).
- `blowhole` x2 (s 5712 at 85 m, 6384 at 248 m; Wake.js ~l.873): a dark flat disc with a lump and a few bright dots in a plain rim. One colour, no water.
- `bonepile` x11 (Wake.js ~l.986): a few blocky bone shapes on a wedge; from behind one bone lies apart from the pile.
- `hulk` x3: ribs and keel only, no planking (see V).
- `campgate` x2: one foot plate higher than the other alone.
- `quaystand` x7 from behind: one plain flat red panel wall.
- `x_boardpost` x2: now a lattice post with a disc on top: better than round 11 (old WAKE-G12 holds).
- From below (x_hoop, whalecamp, lookout, hulk, campgate, pier, pierhead, farberg): no open or inside-out faces seen.

Closer looks done: s 1125 (landing underside, close), 2925 (Berg Ramp landing from the gap: a deck on ONE segmented white column, confirmed), x_ridge at s 3600, bergstand at s 2464, 4380 (horizon slabs from the road, confirmed), 5000 (exhaust, pads), 8800 (Blue Room floor), Stalwart slot (cam -6,19,236) and road (cam 0,22.5,290), sky at the start (cam 0,20,0).

## D. Ranked list (most noticeable at speed first)

WAKE-H1. Whole lap, every frame. The sky is still dozens of small cotton-wool puffs from horizon to horizon, shrinking to rows of tiny puffs toward the horizon; no wide banks. Cover looks about 40-50 %, so the half-sky limit is met, but the owner's "larger wider clouds, not tons of tiny ones" is not. They also read cartoon (hard white tops, flat lilac undersides), not photo-real. Clouds.js `midnightsun` (cover 0.25, cell 18000, alt 4600) is in the live build, so the change was made but does not give the look. KIND OTHER. SIZE S (bigger cells / lower cover / softer edges) to M (if the shader breaks banks into heaps). WHOSE shared: src/render/Clouds.js.

WAKE-H2. s 3240-3720, The Pack. The road is now dark glossy blue cracked ice, the same as the open water and ice beside it, with yellow dashes on and off the road. Its edges cannot be seen at speed: only the dashes say where to drive. (Round 11's white road, WAKE-G4, has become a blue road.) TrackMesh `_isPack`/`_isLake` (look.packIce: the pack drawn as the lake's ice in plates). KIND OTHER. SIZE M. WHOSE shared: src/render/TrackMesh.js (and the wake look settings).

WAKE-H3. Horizon, most of the lap from the seat (s 1110, 1140, 2940, 4380) and every drone frame. A row of flat-topped pale grey slabs hangs just above the sea line in the haze, evenly spaced, bases lost in the fog, so they read as grey rectangles floating in the sky. They are the tabular far bergs (`farberg`, Leviathan.js `_horizon` l.1668-1681, 26 at 2.6-7 km, y -4). KIND PLACE. SIZE S (sink them, let fog take the top not the base, or vary the outline) to M. WHOSE circuit: src/world/scenery/Leviathan.js.

WAKE-H4. s 660, 1110-1130, 2925-2940, 7800: from the jump gap, each landing ahead is a thin deck on ONE thin white column, a table on a stalk, in the line of the road. The underside plating and nosing are there close up, but the whole reads as a T-shaped prop, not a structure that could carry a landing car. TrackMesh landing ends / pier placement. KIND MODEL. SIZE M. WHOSE shared: src/render/TrackMesh.js (pier: `pier`/`pierhead` placement in Leviathan.js).

WAKE-H5. s 5580, 6060-6120, 7020-7440, 8340-8400. The low sun right over the road is a white-hot disc with a long white streak down the road; at 5580 and 7140 it washes out half the frame and the road ahead. (Old WAKE-G5, not fixed.) Sun / road specular, unknown which. KIND LIGHT. SIZE S. WHOSE shared, unknown (Sky.js sun or the road material in TrackMesh/RoadDetail).

WAKE-H6. s 3416-3728, right at the road edge (11-21 m). `x_ridge` ice: stacked flat translucent panels like glass cards, with a bright cyan ring on the water round each foot (no cause for the ring). Blurred at speed it reads as sheets, not as a pressure ridge. KIND MODEL. SIZE M. WHOSE circuit kit: src/world/kits/wake.js (`x_ridge`, Extras.js `ridge` alias).

WAKE-H7. s 2160-2464, right. `bergstand`: a tall smooth pale-blue tiered blob in one flat colour with a grandstand on top; like plastic from the road. KIND MODEL. SIZE M. WHOSE circuit: src/world/scenery/Wake.js (~l.672).

WAKE-H8. s 8520-9060, Blue Room. The road floor inside the bright cyan tube is near black; the glowing ice all round lights nothing on it, so the car runs on a black strip inside a bright tube. (The tube's own look is WAK-R3, not repeated.) roadSpill / road in the tube. KIND LIGHT. SIZE S. WHOSE shared: src/render/TrackMesh.js.

WAKE-H9. Sky, s 4740-5340, 5640-6300, 7020-7740. A faint, thin circular arc across the upper right sky beside a crescent planet; no clear cause. Not sure if it is a meant halo or the planet's ring plane (Sky.js has `uRingN`). (Old WAKE-G9, still there.) KIND OTHER. SIZE S. WHOSE shared: src/render/Sky.js (not sure).

WAKE-H10. s 1140-1260, 9180-9420, 10080-10200 (outside WAK-R1's range): flat snow and dark road only, nothing near the road. KIND EMPTY. SIZE M. WHOSE circuit: src/world/scenery/Wake.js.

WAKE-H11. Under the raised road (s 500-1250, 9887-10031): `pier` is still stacked plain octagonal slabs, `pierhead` a bare beam on two discs. Round 12's ledge fix does not show. KIND MODEL. SIZE M. WHOSE circuit: kits/wake.js / src/world/scenery/Leviathan.js.

WAKE-H12. s 5000-6750, 20-40 m beside the road: a straight pale translucent band on the ice, parallel to the road, reads as a flat glassy strip. Not sure what it is (ploughed lane in Ground.js, or a side route). KIND OTHER. SIZE S. WHOSE unknown (src/render/Ground.js?).

WAKE-H13. s 6420-6540, corkscrew: the road's underside overhead is a dark fan of radial stripes like black corrugated sheet. Not sure whether meant. KIND OTHER. SIZE S. WHOSE shared: src/render/TrackMesh.js.

WAKE-H14. `blowhole` (s 5712, 6384) is a dark flat disc with a lump and dots, no water; `bonepile` (x11, e.g. s 528, 6328) is a few blocky bones, one lying apart from the pile. Seen small from the road. KIND MODEL. SIZE S. WHOSE circuit: src/world/scenery/Wake.js (~l.873, ~l.986).

WAKE-H15. `hulk` (s 2328, 3760, 4904) has ribs and keel only, no planking, so it reads as a rib cage; `campgate` (s 2552, 6688) has one foot plate higher than the other. Small from the road. KIND MODEL. SIZE S. WHOSE circuit: src/world/props/floemarks.js / Wake.js l.343, l.1009.

WAKE-H16. s 9960, The Stalwart's deck: the stacked containers are flat-coloured boxes with faint ribbing, no doors, corner castings or labels. KIND MODEL. SIZE S. WHOSE circuit: src/world/Stalwart.js.

LOOKED FINE: s 0-180 start (rib arches, lamps, stands); s 180-480 launch gates; s 540-1080 hoops over Breach Bay (x_hoop holds); s 1320-2100 the Great Wave and its half-pipe; s 2520-2760 the Colossus and leviathans beside the road; s 4320 sign gantry (old G13 not seen again: both signs upright); s 5400-5520 lookout towers; s 6600-7000 corkscrew run; s 7560-8460 Jawbone loop inside the skeleton ribs; s 9480-9720 fireworks and the Stalwart's bow; s 9840-10080 The Stalwart slot and house (round 12 fix holds); s 10200-10320 back to the line. Boost pads, launch gates, exhaust, leviathan, Colossus, fin calves.

NOT LOOKED AT: WAK-F1 rollers in motion (run(true) not used); side routes (The Brink, Black Ice); the circuit at another time of day (`tod=`); props 'motion'/'far' sheets; frame timing. Things in wake-r13.md (WAK-R1 to R5) and WAKE-G6 (stair-step water edges) were seen again but not re-listed.
