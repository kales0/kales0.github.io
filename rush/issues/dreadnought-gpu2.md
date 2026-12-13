# Dreadnought: GPU review 2 (after round 12), driver's seat, High

up() (index.html, r=3101, pump=1): ready, length 10099 m, props 1614, tris 1.56M, calls 417, errs: none.
Feature s (from the track): Catapult 440-611, Gun Deck 1160-1460, Keelhaul 1530-2368, Conning Loop 2448-2809, Bow Gun 3089-3360,
The Borehole 3740-4202, Crater Rim 4722-5225, Impact Basin 5375-5475, The Auger 5795-6229, Regolith Rollers 6299-6562,
Ejecta Field 6922-7370, Escape Velocity 7899-8101, Tractor Beam 8651-9071, Recovery Turn 9391-9810.

## V. Do round 12's fixes hold?

- Auger rebuilt as a screw conveyor (props/auger.js), s 5650-6240: HOLDS. Seat 5700/6000 and drone 5650/6100, high 5900: a jointed
  dark shaft with flanged collars, lit yellow rings and a helical flight; reads as a machine, not a bare tube.
- Spoil conveyor line s 6239-7487 (props/conveyor.js): HOLDS from the road (seat 6300-7450: a trestle line with lamps on the left
  skyline over the banks; drone 6300/7000/7450 trestles stand on the rock). Alone: span has rails, rollers, belt and walkway
  rail; convhead/convtail are plain boxes on a plate with one lit window (already in r13 as DRE-R3, not listed again).
- `bridge` tower rebuilt (props/bridge.js, s 2456 d 30): HOLDS. Alone front/behind/below: tiers, set-in lit windows, stair,
  wings, radar, mast; from the seat at s 2300-2340 it reads as a lit control tower with a radar on top.
- Turret rear and side faces: HOLDS. Alone from behind: rear plated with vents, lockers, door; from a cam over the deck the
  gunhouses read detailed (vents, rails, lamps, hazard bands at the base).
- `deckstand` roof: HOLDS. Alone: seamed roof with purlins, fascia, red band, vents, mast; from the seat at s 20 the roofs show
  lit panels. (Its BACK is one flat dark panel wall, see later items.)
- Borehole lining rings (`borering`, 57, s 3744-4200): HOLDS in the bore (seat 3800/4020/4100: a red-white ring every 8 m,
  the pads sit on them). Alone the ring is 12 flat segments with stringer stubs sticking out loose at angles (r13 DRE-R3 already
  says "breaks", not listed again).
- Rock smooth-shaded / regolith colours / rubble (Keelhaul flank and the rock): HOLDS in part. High 1750/1900 and drone 1700:
  the flank is dark grey and mottled, no facets, no pale slab. But from high over the rock (4180, 4600, 5200, 6400-7400) the
  top is still one broad pale smooth beige surface with round boulders scattered on it (r13 DRE-R1, not listed again).
- Crater Rim wall (`_rimWall`, s 4722-5225): HOLDS that the banked road now sits on rock (drone 4700-5000: no void under it).
  BUT from the seat (s 4680-4820) the rock band over the high edge is a huge pale smooth sheet filling the right half of the
  frame, with long fold creases like draped cloth and no texture detail: see DRE-H2.
- Frigate plume tint deeper blue (DRE-4): HOLDS (seat 4520-4640: pale blue soft plumes, no polygon cones). The bells glowing
  cream-white are r13 DRE-R2, not listed again.
- Belt stragglers (DRE-G7, 64 rocks 34-200 m) s 9180-9500: DOES NOT HOLD from the seat: at s 9200, 9300, 9450 no rock is near
  the road; drone 9250/9450 shows two or three small rocks, far off. See DRE-H6.
- Broadside show (shows/broadside.js; ring and mist moved off the road; muzzle flash a soft burst). Tried six times from the
  seat (at 1110, 1120, 1125, 1135, 1180, 1275 after at 900, and two live drives from 1060 and 1140 with run(true)) and twice
  from a cam over the deck. HOLDS for the veil: no whole-frame grey or white wash in any frame. From the seat a shot is a
  small soft orange-yellow fire puff with a white-yellow tracer streak at the right-hand turret, partly hidden behind the
  gunhouse, gone within a second; it reads as soft particles, not a disc. From the cam: soft fire bursts at the muzzles, a
  few small faint grey dust puffs on the deck BESIDE the road (at the road's left lane dashes, not at a turret), and with each
  burst a THIN PINK-RED HARD-EDGED CIRCLE (the HEAT ring) hanging in the air round the flash: see DRE-H3. Code note (not seen
  as such): setup() groups the deck guns three by three across BOTH sides (e.g. guns at z -892, -896 and -984 together), so the
  dust ring's centre is the mid-road average pushed 24 m off the road, never at a turret.
- Shared: boost pads (chevron pads with red frames on the deck and rock, drone 430/3370/7000): HOLDS. Launch runways and gates
  (Catapult s 400-440, Bow Gun 3050-3080, Escape Velocity 7860-7890): HOLDS from the seat (a lit red arch, a lit inner ring;
  blue chevron runway). Landing ends (s 620, 3370, 8110 drone): HOLDS (lit nosing on the end, underside lamps at 620).
  Road in the dark: Borehole s 3800-4100 the road under the car is lit only by the headlamp pool; the lower third of the frame
  is very dark blue-grey, but the road edges and lane line can now be read (better than G1). Gun Deck road readable.
  Exhaust (Plume.js on the frigate and ships): soft. Creatures: none on this circuit seen. Flyover undersides: COULD NOT FIND a
  flyover on this lap from the seat (the Keelhaul runs under the ship's hull, which is the ship, not a TrackMesh underside).

## A. Whole lap from the seat, every 60 m (s 0-10080, 19 sheets)

Notes as seen (s):
- 540: in the Catapult gap the landing end on the ship ahead is a block of hard white glare (lamps over-bright), the brightest
  thing in the frame.
- 780-900 (flagship stern, `engine` x6): rows of cream-white glowing discs, six to a drum, read as glowing balls with no
  nozzle shape or plume texture; the engine drum's front face (alone) is a flat plain disc.
- 1080-1440 Gun Deck: gunhouses beside the road read as detailed blocks; a shot is a small soft orange burst (part V).
- 1560-1620 and 6420: two thin pink-red hollow circles hang in the air over the rock to the right of the road (also drone
  1500/1650). Same look as the HEAT rings round the deck guns' flashes (part V): see DRE-H3.
- 1680-2100 Keelhaul: fine (the ship's hull overhead, rock flank grey).
- 3300: a long dark bar with a row of lamps hangs across the view overhead during the Bow Gun gap (part of the ship, I think;
  not sure).
- 3540: the Borehole's portal is a flat hexagon in the rock with flat orange-lit facets inside.
- 3600-4140 inside the Borehole: the bore wall is a few huge flat facets (an octagonal tube) with flat orange light patches;
  the road under the car is dark, only the headlamp pool and the edge lines show. Rings fine.
- 4680-5100 Crater Rim: right half of the frame is the rim wall: pale smooth sheet with fold creases (4680-4800), then a
  near-black flat wall with one pale oval light patch (4860-5100), no texture or rock detail.
- 5400-5580: the auger's end overhead reads well; 5640-5700 yellow lit rings fine.
- 5820-5880: a large soft pale round blob on the dark trench wall left of the road (the headlamp's pool I think; not sure).
- 6480-7500 Rollers and Ejecta Field: the same picture for a kilometre (low pale banks, the conveyor rail on the left skyline,
  one white point light ahead right, rocks in the sky); nothing standing near the road.
- 7560: whole-frame grey wash; retaken at 7560/7580: clean, and 7580 is on a pad: the boost flash / tool, not a fault.
- 8520-9000 Tractor Beam: the corkscrew's rings are thick flat mint-green glowing bands (`beamring`) with no structure,
  no emitter, no edge detail; at 8520-8580 two huge plain green arches fill both sides of the frame. This is r13 DRE-R5's
  "wide plain green rings near s 8541": they are `beamring` (21, s 8591-8695 by find; its props cell draws empty, size 0).
- 9180-9360: open space, nothing within 150 m of the road (stragglers not seen).
- 9540-9660: the white blob is the sun (as round 12 found): not a fault.
- 0-120, 9720-10080: start/finish stands, gantry and arch fine.

## B. Drone pass every 250 m (s 0-10000, 5 sheets)

- 0-250: stands, roofs, gantry fine. 500: Catapult hoops and the target ship fine. 750-1000: flagship stern engines glow
  cream with soft plumes.
- 1250: deck guns with soft orange flashes; fine. 1500, 1600, 1650: the same two lit red hoops (with tick marks) stand upright
  on the rock right of the road, not over any road (DRE-H3).
- 1750-2250 Keelhaul: flank dark, mottled, fine. 2000: drone camera inside the ship (tool).
- 2500-2750: bridge and loop fine. 3000-3250: launch gate arches on the rock; pale rock.
- 3500: Borehole portal: hexagonal. 3750-4250: drone camera behind a large dark rock lump (tool; not judged).
- 4500-5000: Crater Rim road on its rock band; the band is one smooth pale curl of rock with no rubble or strata.
- 5250-6250: Auger reads well; trench fine. 6500-7500: conveyor trestles beside the road on the left, rubble; fine.
- 7750-8000: Escape Velocity runway with hoop gates fine. 8250-9000: Tractor Beam rings as plain mint-green bands (DRE-H1).
- 9250-9500: road alone in open space, no stragglers near (DRE-H6). 9750-10000: start fine.

## C. Every prop alone (28: 0, 12, 24; front, behind; fliers/bridging from below)

Read as a prototype or wrong:
- `beamring` (21): its cell draws EMPTY on every sheet (size 0), so it cannot be judged alone; from the seat it is the plain
  green band of DRE-H1.
- `spoil` (Dreadnought.js:1212, spoilHeap): a low faceted cone with five round blobs round its foot; flat facets read low-poly.
- `engine` (Broadside.js:818): front face a flat plain disc (it faces forward into the hull, so likely unseen); nozzle side
  six cream-glowing bells, no inner detail.
- `deckstand` (Broadside.js:1284): back is one flat dark panel wall with thin lit edges (seen alone from behind and at drone
  10000).
- `gantry` (start arch, Broadside.js:1386): two plain box pillars with lamp caps; chequer banner fine.
- `x_gantryfoot`, `x_gantryleg` (Extras.js:119/132): plain boxes (the foot one orange block on a plate); `x_gantry` cage on four
  thin legs reads basic. `x_boardpost` (Extras.js:204): round board blank on both faces.
- `convhead`/`convtail`, `borering` stubs: already r13 DRE-R3.
- `sternwork`: a thin rounded frame with scattered small blocks: from the front it reads as a flat panel; it is the ship's
  stern face and from the road (s 780-900) it is not singled out. Not listed.
Fine: ports, spacerock, carrier, deckpaint, turret, bridge, casemate, rig, radar, x_head, launch, x_ahead, x_fork, frigate,
roadpod (from below: thrusters with lit bells), x_turret, conveyor span. No face the wrong way, no see-through or floating part
seen on any of them.

Closer looks done: beamring at s 8720 (chase still: flat emissive bands, uniform colour, no hardware), Crater Rim at s 4730
(the wall is fine sandy noise over one smooth overhanging curl), Borehole at s 3900 (wall dark with slit panels, road under
the car almost black), flagship engines at s 820 (nozzle clusters with soft plumes: better close than from the seat), the
hoops at s 1600 by cam (two lit red hoops with tick marks, upright on the rock, nothing under or through them; `find` of
every placed prop within 220 m gives only casemate, ports, launch, spacerock: so they are not a placed prop; the circuit's
seven gap hoops are at s 498, 554, 3156, 3224, 3292, 7966, 8034, not here), deck guns firing (part V).

## D. Ranked list (most noticeable at speed first)

DRE-H1. s 8520-9070 (Tractor Beam). The corkscrew's rings are thick flat mint-green glowing bands, one uniform colour, with no
  frame, emitter, bolts or edge detail; at 8520-8580 two huge plain green arches fill both sides of the frame, then the rings
  wrap the road for 500 m. Reads as glowing rectangles bent into circles. (This is r13 DRE-R5's "green rings near s 8541".)
  Prop `beamring`, placed Broadside.js:2434, defined near :1275 (its props cell draws empty). KIND MODEL, SIZE M, WHOSE
  the circuit's scenery (Broadside.js).
DRE-H2. s 4680-5100 (Crater Rim). The rock band over the banked road's high edge fills the right half of the frame: first a
  pale smooth sheet with long fold creases like draped cloth (4680-4800), then a near-black flat wall with one pale oval of
  light (4860-5100); no rock strata, rubble, or edges. From the drone it is one smooth curl. `_rimWall`,
  Broadside.js:2194. KIND MODEL, SIZE M, WHOSE circuit (Broadside.js).
DRE-H3. s 1560-1620 right, also seen 6420 right (small). Two lit red hoops with tick marks stand upright on the rock beside
  the road with nothing under them and no road through them; from the seat they read as rings hanging in the air (old G12,
  still there). Not a placed prop (find) and not one of the gap hoops; method unknown (not sure whether gates for a side route).
  KIND PLACE, SIZE S, WHOSE unknown.
DRE-H4. s 3540-4200 (The Borehole). The portal is a flat hexagon with flat orange-lit facets; inside, the bore wall is a few
  huge flat facets with flat orange light patches and the road under the car stays near-black (only the headlamp pool and edge
  lines). Low-poly tube at 300 km/h fills the frame for 600 m. `_mine`, Broadside.js:2270 (bore); road light shared
  (TrackMesh roadSpill). KIND MODEL (and LIGHT), SIZE M, WHOSE circuit + src/render/TrackMesh.js.
DRE-H5. s 1160-1460 (Gun Deck), every shot. Each muzzle flash is ringed by a thin pink-red hard-edged circle (the HEAT ring)
  hanging in the air; from the cam it reads as a wire hoop, not a heat shimmer. shows/broadside.js:188 (`fx.emit(HEAT, RING`).
  KIND ANIM, SIZE S, WHOSE shared show (shows/broadside.js) / effects.
DRE-H6. s 9180-9500. Open space, nothing within 150 m of the road from the seat (9180, 9240, 9300, 9360); drone shows two or
  three small far rocks. Round 12's 64 stragglers 34-200 m are not seen. `_belt`, Broadside.js:2363. KIND EMPTY, SIZE S,
  WHOSE circuit.
DRE-H7. s 540 (Catapult gap). The landing end ahead is a block of hard white glare, the brightest thing in the frame, with no
  shape to it. Not sure whether it is the landing end's lamps (TrackMesh) or the ship's deck lights. KIND LIGHT, SIZE S, WHOSE
  not sure (src/render/TrackMesh.js landing ends, or Broadside.js).
DRE-H8. s 780-900 (flagship stern, `engine` x6, Broadside.js:818/:1698). From the seat the six-nozzle drums read as rows of
  cream-white glowing balls with no bell shape; close they are fine with soft plumes. Same family as r13 DRE-R2 (frigate
  bells) but on the flagship. KIND MODEL, SIZE S, WHOSE circuit.
DRE-H9. s 6480-7500 (Rollers, Ejecta Field). One kilometre of the same picture from the seat: low pale banks, the conveyor rail
  on the left skyline, one white point light ahead right; nothing stands within ~60 m of the road. (r13 DRE-R1 is the rock's
  top seen from the Keelhaul; this is the roadside from the seat.) KIND EMPTY, SIZE M, WHOSE circuit (Dreadnought.js).
DRE-H10. Gun Deck show logic (code read, partly seen). `setup()` groups the deck guns in threes straight down the list, so
  each "turret" is two barrels of one gunhouse and one of the gunhouse across the road; the dust ring's centre is their
  average (mid-road) pushed 24 m off the road, so the dust puffs land at the road's edge between the rows, never at a turret
  (seen: small grey puffs by the left lane dashes). shows/broadside.js:103-120, :190-200. KIND ANIM, SIZE S, WHOSE shared show.
DRE-H11. `spoil` heap at s 7495 d 68 (Dreadnought.js:1212): low faceted cone with five round blobs; reads low-poly. KIND MODEL,
  SIZE S, WHOSE circuit (props/conveyor.js or Dreadnought.js).
DRE-H12. `deckstand` back (s 0-120 and seen from s 9960 on the approach / drone 10000): one flat dark panel wall with thin lit
  edges. Broadside.js:1284. KIND MODEL, SIZE S, WHOSE circuit.
DRE-H13. `gantry` start arch pillars plain boxes (Broadside.js:1386); `x_gantryfoot`/`x_gantryleg` plain boxes, `x_boardpost`
  blank board (Extras.js:119/132/204, s 4568). KIND MODEL, SIZE S, WHOSE circuit (gantry) and shared src/world/Extras.js.

Counts by KIND: MODEL 7 (H1, H2, H4, H8, H11, H12, H13), PLACE 1 (H3), ANIM 2 (H5, H10), EMPTY 2 (H6, H9), LIGHT 1 (H7).

LOOKED FINE: start/finish s 0-120 and 9720-10080 (stands, roofs, gantry banner, arch); Catapult launch s 180-480 (beam rings,
gate); landing s 600-720; Gun Deck s 1080-1460 (gunhouses, deck, shots without veil); Keelhaul s 1680-2370 (hull overhead,
dark mottled flank); bridge and Conning Loop s 2280-2820; Bow Gun s 2820-3360; launch runways and gates; boost pads; landing
ends at 3370 and 8110; frigate s 4320-4640 (plumes soft); Impact Basin s 5160-5400; The Auger s 5400-6240 (round 12's screw
reads well); conveyor line from the seat; Escape Velocity s 7620-8100; Recovery Turn s 9420-9660 (sun is the sun).

NOT LOOKED AT: the Sump and Furrow side routes from the seat; night/other time of day (the circuit is in space, one light);
`beamring` alone (its props cell draws empty); a flyover underside (none found on the main line); the identity of the hoops in
DRE-H3; the drone at s 3750-4250 (camera behind rock, not retaken from another angle).
