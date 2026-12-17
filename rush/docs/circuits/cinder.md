# Cinder Crown (id `cinder`; world Kessra; a DAY circuit by the code: noon under an ash ceiling)

## Now

Distilled on 15 December 2026 from every note about this circuit in the old log (all read, none left below), with the same
days' raw logs in `../archive/` read beside them, what the distillers of the other files found about this circuit in theirs,
and the source checked where a note's truth was in doubt. Edit this in place when the circuit changes. Third circuit of the
Crossroads Cup (`track/cups.js`). The owner last spoke about this circuit on 13 December; most of what stands here was
remade after that and he is not known to have looked at it since.
The other circuit on this planet is Obsidian Deeps (`deeps.md`). Its creature, the Cinderback, and its Cinder Steps are the
Deeps', whatever their names suggest: nothing of them belongs in this file.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Cinder Crown"; names and details have moved since, so confirm with the
owner before leaning on it, then rewrite this paragraph.
- World: Kessra.
- Look: ash sky, cool grey basalt, vivid lava.
- Signature: the rim of a live volcano, a dark cave of glowing geodes and lava falls.
- The open area, as the early engine notes had it: the crabs' nesting cavern (pillars, a clutch of eggs, crabs). The
  pillars have gone since (his later note, under Carried below): the cave keeps only its crabs.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or
dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### The lap, in order (10.02 km, 2 laps, about 99 s a lap boosting)
Metres are from the flow report of 11 December (`review/flow.txt`); the layout file has not changed since 8 December.
Grid at FORGEGATE (the forge yard). Brimstone Reach 370 to 550 m (a wide clear run: nothing stands in the road this early).
Ember Switchbacks 840 to 1054 m (two banked hairpins up the flank; side road THE CUTBACK goes straight up between them on loose
cinders). Caldera Ring 1511 to 2501 m (a 270 degree wall ride round the crater's rim, banked 62 degrees; a high line with the
long strips and a low line). Magma Dive 2788 to 2898 m (a plunge, 55 degrees in the layout; the SECRET side road LEAP OF
FAITH is a ramp at the lip, hard against the right-hand rail: a 196 m jump). Hellmouth 3368 to 3848 m (a full pipe inside a
ribcage; pads on walls and roof only). Eruption 4935 to 5244 m (a launch and a 220 m jump). Glowstone Deep 5742 to 6428 m
(the cave: eighty metres across, bending; magma crabs cross it and are the only thing in the road). Cinder Wall 6528 to
6788 m (the road rolls 90 degrees onto a cliff, past firefalls). Dragon's Spine 6888 to 7151 m (rollers under burning ribs:
the set piece). Firefall Loop 7342 to 7743 m.
Ash Slalom 7923 to 8596 m (long sweeping esses). Brimstone Vents 8944 to 9124 m (four vents in the road, boost strips in their
lee). Lava Hop 9364 to 9515 m (a 150 m jump over the river of fire). Home.
District names shown to the player: Forgegate, Ember Switchbacks, The Caldera, Hellmouth, Eruption Field, Glowstone Deep, The
Cinder Wall, Charwood (the burnt forest round the loop and slalom), The Styx (the river at Lava Hop).
Side road times by the simulator's test driver, early December, not by a person: the Cutback 0.8 s quicker (more with boost),
Leap of Faith 1.3 s quicker.

### Settled by the owner (his words; about THIS circuit)

HIS CALL ONLY, NEVER TO CHANGE UNASKED (`../02-owner-rules.md`, Part A)
- THE VENTS IN THE ROAD at Brimstone Vents. They are hazards placed by the layout (`kind: 'vent'`, prop `x_vent`). Reviews have
  twice listed them as faults (one read as a pile of rubble in the lane; one sits at the road's edge near 9097 m) and they
  were left where they are both times. What has been done without moving them: the prop is the road's own plates heaved up
  round a lit throat, with fume and a heat shimmer over each and soft fire in it.
- THE LAVA LAKE'S PATTERN: the sea of fire round the island and the lake in the crater (`render/Ground.js` `LAVA_FRAG`, shared
  with the Deeps' lake). A review found the sea's repeat visible at 1.5 km to 3 km here; it was listed and not changed. Do
  not retune it unasked.

WHAT HE SAID OF THIS CIRCUIT ON 13 DECEMBER, whole: "geometric smoke like this is unacceptable and far below our quality
expectations but also I always interpreted these as kinda like.. weird lava pyramids .. and expected detailed advanced lava space
pyramids .. let's do something more interesting with these .. and the volcano in the center.. what is with these terrible glowing
rectangles representing lava when we worked so hard on good lava effects and lava systems for the lava map .. I am fine with the
wispy lava bits on the ground but should we use some of the ground texture we made for the other map too, it is the same
planet?" What stands because of it:
- THE SHAPES ON THE HORIZON ARE PYRAMIDS, detailed and advanced, not cones, and they do not smoke (soft smoke at that range is a
  string of dots; geometric smoke is what he rejected).
- THE CRATER'S LAVA FALLS down the wall, as the Deeps' falls do. Of two first tries he said: "why do you have it resting on the
  surface with obvious rectangles there .. why are all the flows so.. uniform"; "we have lava waterfalls solved on the other
  map, these are clearly flowing down"; "they looked like thin barely noticeable trickles.. we will be driving fast .. wider,
  bigger, more surface area .. better be spectacular and visible". So: no lit rectangles or cylinders, nothing lying on the rock
  as a strip, no two falls alike, and big (a river is 52 m to 76 m wide at its head; nearly half the wall is fire).
- THE CRATER'S AIR: "better, add a smoky mist to the lava surface as well, and some rising smoke.. we did a smoky mist in the
  other map .. I also want rising embers, some jumping lava explosions (you can copy those from the other map too including
  their sounds)". Mist on the lake, smoke rising, embers, and eruptions out of the lake with the Deeps' own code and sounds.
- THE ROCK is the Deeps' jointed basalt (same planet), red hot where it stands in the sea of fire and lit by it. The veins of
  fire on the ground ("the wispy lava bits") stay.
- After he played that build: "whats with this smooth field of yellow?", "these lava lines here just look terrible" (by the
  Hellmouth), "why do you have random rock lines above each lava flow? with a big gap between the lava and the rocks .. they
  look super unnatural". Cause found: a fall that began just outside the rim's crest ran down the OUTSIDE of the mountain, 400 m
  of it lying over open ground and the rib tunnel with its pool of light on a plain. So a fall must start where the wall drops
  inward, reach the lake and keep 11 m off any road below the rim, or it is not built. The rows of boulders over each fall
  were removed. DO NOT PUT ROCK LINES OVER A FALL WITH A GAP UNDER THEM AGAIN (a later round added a brow of crust to each fall's
  head: see below, he has not seen it).

CARRIED from early December (the substance is his, the wording is not; `../02-owner-rules.md`, earlier preference notes)
- The geode cave has its crabs in the road and nothing else: no cones or pillars in the road there. Big geodes hang from the
  middle of its roof, never all plumb, the biggest a separate tiered design (`chandelier_a/b`). Crystal geodes are this
  PLANET's, not this circuit's alone: on 11 December he asked for crystal and geode details on the Deeps' houses and they
  have them. The cave of geodes is still this circuit's alone (`../01-goals.md` says both, as rewritten on 15 December).
- Firebirds must not stack in one patch of sky: three hold the crater a third of a turn apart, the rest fly circuits elsewhere.
- This world's jump ring is a hoop of basalt on fire. It stands still and burns (the kit's `hoop: 'fire'` in
  `world/kits/cinder.js`, read by `hoop()` in `world/Extras.js`; two older notes disagreed on whether it turns, and the code
  settles it). Fire must look like fire, never glowing cones.
- Nothing in the road at the start: Brimstone Reach is clear.

### Open, asked for by the owner
1. "Below-bar leftovers" (his answer of 14 December to what goes first). For this circuit that means the SHOW SKULL and the
   BRAZIER STAND; nothing has been done on either since he answered.
   - The show skull: the skull reared beside the road at the far end of Dragon's Spine (`world/shows/dragon.js`), which lifts
     and breathes fire. It was given weathered bone, a crest, brows and sutures in round 17 and that round's own summary still
     lists it as reading as a dome. (The other skull, prop `skull`, lies in the ground near the Hellmouth and the Cinder Wall.)
   - The brazier stand: prop `brazier` in `world/scenery/Cinder.js`, a fire basket on three iron legs, lined along the start,
     the Caldera Ring and elsewhere.
2. The land reading as "weirdly geometric with very visible triangles" (every circuit; steps in `rapids.md`). Steps one and two
   (17 December) are in and have NOT been seen from the seat here.
3. Every open area on every circuit: no road forced down the middle (`../../NEXT.md` item 10). Not looked at here. The cave is
   this circuit's open area (eighty metres across) and its layout still lays a guide line through it (`b.guide` in
   `track/layouts/cinder.js`), which `TrackMesh` draws as lights in the road.
   A QUESTION TO PUT TO HIM, with a still of the cave from the seat: his early preference was studs to mark the ideal line
   through an open area; his rule for all maps is no road forced down the middle of one; and on Frostbite's lake on
   14 December he wanted no guide lights at all. Which is it for this cave? Change nothing before he answers.
4. Animals (his rule; `../shared/animals.md`): assume the magma crabs and the firebirds fail until he passes them in motion.
5. RINGS AND SPOTS DIMMED TOO MUCH. Said on Solstice on 14 December, of the game as a whole: "I suspect these rings are much
   dimmer then they used to be ..we need to check for other rings and spots we likely dimmed too much". A request to check,
   not a rule that everything be bright (`../02-owner-rules.md`, Part C). Nothing on this circuit has been compared with
   the old game. Its gates and the Hellmouth's hoops took the shared change to full strength and nobody looked. The job and
   its method are in `solstice.md`, Open 8: work from his old and new still pairs.

### Changed on 14 and 15 December and not yet seen by him
- HEADLAMPS BY DAY, 15 December (all day circuits; how it works: `../shared/cars-and-driving.md` and
  `../../issues/headlamps-by-brightness.md`). The lamps come on where the picture is MEASURED to be dark and for no other
  reason: nothing in the rule knows this circuit, a section or a place (`Game._dayLamp`; the version that switched by kind
  of section, which he rejected, is gone). What was measured here, on his card in Chrome at High:
  - Readings with the lamp off, one every 40 m: 0.038 in the Magma Dive and 0.061 in Glowstone Deep. The lamps light under
    0.085 and go out once the reading has held over 0.125 for 3 s (and they have been on 6 s).
  - On a driven lap they were lit over three stretches and off for the rest: ON at 2910 m, OFF at 3532 m (the Magma Dive
    and on into the Hellmouth); ON at 5495 m, OFF at 7196 m (the caves: Glowstone Deep and on through the Cinder Wall and
    Dragon's Spine); ON at 7436 m, OFF at 8957 m. The names are read off the lap's metres above, not from looking. An OFF
    point trails the end of the dark by at least the 3 s of the rule, about 300 m at this lap's pace.
  - The third stretch, by the same metres, is the Firefall Loop and the Ash Slalom in Charwood, which nothing in these
    notes describes as roofed. Why it reads dark was not recorded. The assistant's note, not his: look at it from the seat
    before he does.
  - NOT VERIFIED: in Firefox; by the owner. Nobody has judged from the seat whether each of the three stretches looks right
    lit. If one does not, the lever is the two thresholds (`LAMP.on`, `LAMP.off` at the top of `Game.js`), never a rule
    about a place.
- The crater's smoke shader is guarded against not-a-number (`cinderAir.js`, one of the `pow` guards made on 14 December
  after black pixels on other circuits). No fault had been reported here.
- Point effects (the crater's embers, the falling ash and rising embers of the sky) keep their size at any render scale
  (`core/Px.js`). Not looked at by eye at 200 %.
- Every flame is soft fire in one instanced draw (`softFlames`), hidden properly by a lip or post in front of it: braziers, the
  gantry's baskets, idols, the ziggurat and smelter tops, forge bays, slab stands, the vents. No polygon flames are left.
- The cave is seen through its mouths: each end is a craggy funnel with a ragged arch, and the inside is drawn from up to 2.4 km
  in front of a mouth. Relief on the cave's inner walls.
- Decals: obelisk inscriptions in the invented script, crane windows, louvre and hazard bands, the banners' bolt heads. The
  smelter's ladle shows its iron (it was a black lid). Geode crystals have a darker column down each face (the same shapes:
  not a full cure).
- Crater mist bank remade; rib vertebrae; the lying skull's back and underside; the show skull's new bone (see Open 1).
- Six more piers under raised road (`Extras.js through()`).
- Shared changes that reach this circuit and were not looked at here: smooth-lit gentle land; glow drawn with no slope offset;
  boost pads and launch runways as light only; arches and the Hellmouth's hoops at full strength; no painted lane dashes.

### Changed on 16-17 December and not yet seen by him
- GLOWSTONE DEEP'S CRYSTALS LIGHT THE CAVE AND ITS CRABS (b3, `issues/reports/b3-cinder-crystals.md`). His words, 16
  December: "isn't that cave full of crystals that should be glowing?  I also tend to think this means we should add some
  glowing parts to the crabs too". Every crystal the cave places is also a lamp (`glowLights`, `CAVE_LIGHT` at the top of
  Cinder.js: strength by kind, reach). Their light is baked into the rock round them (0.06 x size, was 0.035) and thrown on
  the crabs each frame (`crabLight` in world/Crabs.js: two directions and an even glow, eased; x3.2, the helper's own
  tuning). The general fill (0.07) is unchanged.
- HELD BACK: the crystals' light on the ROAD (`_caveRoadLight`, an additive skin worked out at load) is built but not
  called. As built it lifted the whole cave road to one even grey-mauve, not pools of each crystal's colour: the flat greyed
  look he rejects. To redo as real pools of colour with dark between (the call is commented out in `_cave`).
- THE MAGMA CRABS HAVE FIRE IN THEM: a seam of lava light round the carapace under its lip, grooves down the back, cracks of
  fire round every joint, dull red tips to the feet and claw fingers, hot teeth on the claws, ember eyes; brighter as it
  rears. Still five draws for all crabs (their lit meshes have their own material, `crabMaterial`); 16.2k triangles a crab
  (was 10.8k). Shape and motion unchanged.
- The cave road's base grey comes from the sky's environment light (`envIntensity` 0.4) reaching into a closed cave
  (helper's finding, not changed).

### Remade after his last words here (rounds 12 to 15, 13 December): his verdict is not recorded
- FOUR KINDS OF PYRAMID, laid out and not strewn: one great one (six tiers, stairs of fire down all four faces, a crucible
  holding a capstone) beyond the Eruption field where the road comes nearest; an avenue of six temples, three a side, with a lit
  causeway down the middle to the great one's stair; ten needles and crowned ones round the rest of the horizon. They stand
  1.2 km to 5.4 km out at their own proportions, with machinery: a levitating capstone in counter-turning rings, a soft shaft and
  a 3.2 km beam, orbiting shards, craft lights. Their made light is pale gold so it never reads as lava.
- THE CRATER: thirteen falls (five rivers, three streams, five trickles), each with a brow of chilled crust joined to its head
  and the rock round it lit; a pool of light and sparks where each meets the lake; a crust shelf for a shore, no hard circle;
  smoke columns up the walls; 2,600 embers; the walls lit red by the lake; nothing standing in the lake.
- ERUPTIONS: they had never worked before round 12 (see How it is built). Within 750 m of the crater one goes up every 0.6 s to
  1.7 s; most go up under the wall ahead of the driver, 220 m to 320 m tall, because from the Caldera Ring the driver never sees
  the lake, only the air over the far wall.
- Every fall outside the crater is a real fall too (the cave's, the Cinder Wall's, the Styx's); the Cinder Wall's spout and arc
  clear of the deck. Lava pools are drawn as lava.
- Firebirds are volumes of soft fire with beating wings, a crested head and a streaming tail, all in one draw.
- A pilgrims' way, Charwood furnaces and a gate into Forgegate (`_waymarks`). Geysers rebuilt; crystals grown, in warm colours.
- THE CINDER WALL (`cliffwall`, placed by `_wall`): a cliff of columnar basalt in three sizes of column, packed as basalt
  packs, in drums with their heads broken off at their own heights and fire in the deep joints. It stands only behind road
  that has finished rolling up on to it.
- Smaller things of the same rounds: the ember cracks of the burnt trees and fumaroles are single lit quads; the forge's roof
  windows and the stands' doors are decals.

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- Still listed below the bar after round 17, besides the two in Open 1: the rib vertebrae, the slab stand's underside, the
  geode's shapes.
- The Cinder Wall's falls look small from the seat. The fumarole was listed as weak in round 13; only its ember cracks changed.
- The start gantry's basket: faces fighting over about 5 m2 (12 December, not re-checked).
- The lying skull was judged still stylised in round 15. Round 13 listed discs near 9000 m: what they were is not recorded,
  and the vents and lava pools have both been rebuilt since.
- On 11 December the lap test's driver, racing among seven rivals, lost its car after the Cutback (sample 3654, 87 s) and
  after Leap of Faith (sample 1648, 37 s); the race test never lost it here driving the middle. For a person to judge, not
  a fault of the game.
- The cave's contents are switched off from afar (`_caveCull`, under Cost). A review feared they would pop in for the free
  camera; since then the inside is also drawn from in front of either mouth. Not flown at with the free camera from any
  other side since.
- `world/Shows.js` still lists two flame points for `bridgehead` in `FLAMES`, a prototype prop deleted on 12 December (with
  `vertebra`). Harmless (a missing prop is skipped), stale.
- Judged intended, leave: the show skull is 17 % under the ground as it rises; the crabs are in the road.
- A test on a feature's NAME in shared code reaches this circuit (`Game._tick`, read on 15 December; the full list is in
  `../04-engine.md`): a launch whose name matches `/Cannon|Eruption|Bow Gun|Updraft|Catapult/` fires with the cannon's sound,
  a heavy shake, a flash and a long rumble, and any other launch gets the plain boost sound. So the Eruption's launch booms
  because of what it is called, and Lava Hop's and Leap of Faith's do not. It is the pattern he rejected; the Hellmouth's pipe
  fill (How it is built) is chosen the same way, by the circuit's id. Not to be changed unasked.
- The circuit's menu picture (`tools/thumbs.json`: `Dragon's Spine@0.8|-20,9,30|60,6,10|56`) was staged on 9 December, before
  the remakes. Other shots noted then: `Hellmouth@0.0|24,8,40|90,-4,8|55`, `Eruption@0.3|22,8,30|70,-4,10|56`.

### How it is built (where to look)
- Layout `track/layouts/cinder.js` (theme: kit `cinder`, show `dragon`). Scenery `world/scenery/Cinder.js`: steps `_land`,
  `_cave`, `_forge`, `_switchbacks`, `_caldera`, `_hellmouth`, `_eruption`, `_wall`, `_charwood`, `_styx`, `_wastes`,
  `_waymarks`, `_horizon`, then clean-up steps that keep strewn things out of buildings, falls, crane ways and the sky over a
  road. Sky preset `ashfall` (a streaked lid of ash lit from under). The name `Brimstone Twist` in the code is an alias of
  Brimstone Reach.
- Kit `world/kits/cinder.js`: `x_vent`, `x_crab`, `x_stalag`, `x_nest`, `x_spout`, `x_hoop` (the jump gaps' hoop of basalt
  on fire), `x_coil`, `x_head`.
- THE CRABS (`world/Crabs.js`; its header is the account): each is a rig posed on the CPU, a body, eight legs of two bones
  solved to feet planted on the road, two claws. It walks sideways; its feet are driven by how far it has really gone, so a
  planted foot stays put and the gait runs backwards when it goes back. Standing, it settles and breathes; with a car coming
  it turns to face it, rears and works its claws. All the crabs of a lap are five instanced meshes (five draws), and none
  is posed more than 420 m from the camera. Not judged in motion against the animal rule (Open 4).
- THE FIREBIRDS (`skyLife`, `_firebird`): three wheel over the crater a third of a turn apart at one pace; the rest each
  fly an ellipse of their own, those near the road at 22 to 32 m/s. A path is refused if it enters the cave, comes near a
  road or a placed thing, or passes too close over the ground.
- Show `world/shows/dragon.js`: the ribs over Dragon's Spine light a pair at a time ahead of the car, then the skull lifts and
  breathes fire across the road. Its `always` part runs the crater's eruptions through `erupt` / `erupting` of
  `shows/deeps.js`. TRAP: the show is handed `P`, whose position is `P.pos`; reading `P.x` gave not-a-number and no eruption
  ever went up until that was found.
- NOTHING BURSTS OUT OF THE ROAD. The scenery also throws gobs of fire up out of the crater's lake (`this.bombs`, in the
  scenery's `tick`). Four in ten of them once came out of the road at the head of the Eruption field, drawn sixteen metres
  across: from the seat, white-hot discs of glare beside and over the road. Those are gone and a gob is two metres. Lava
  erupts only out of lava.
- LAVA. How lava is drawn is shared: `../shared/rendering-and-shaders.md` (`render/Lava.js`: `lavaFlowMaterial`,
  `lavaFallMaterial`, `mistMaterial`, `heatGlow`; `world/LavaRun.js`: `lavaCascade`, `lavaStrip`, `joinRuns`; the lake in
  `render/Ground.js`, the one lava not drawn by `lavaBody`). Used here: crater falls in `_caldera` (table `SOURCES`;
  `stats.falls` and `stats.fallsDropped` say which were built); other falls through `_fireFall` / `_fireFallsDraw`; fall heads
  `_fallHeads`; pools `_poolLava`; the pyramids' stairs of fire are one mesh laid by `_horizon` from the same table of tiers as
  the models (`props/pyramid.js` `SPECS`), its pattern enlarged 5.5 times so it reads from kilometres off. The crater lake is at
  height 46 (`lakeY`), its reach `lakeR`; the lake's mist is `mistMaterial` with `disc`, which keeps it to one lake.
- The crater's air: `world/props/cinderAir.js` (`puffs`, `embers`, `crust`); its header says what the driver can see from the
  Caldera Ring and why everything is aimed at the air over the far wall.
- The land: `heatGlow(terrainMat, { grain: true, far: 60, ... })` in `begin`, with a lamp at the lake so the crater's walls are
  red with it; the cave's rock the same. The veins are an emissive map laid from above; they keep full strength up to 53
  degrees of slope and are gone by 68, because on steeper rock one vein was drawn out into a bright stripe from rim to foot.
- Pyramids `world/props/pyramid.js` (props `farcone`, the great one, the name kept; `pyramid_temple`, `pyramid_needle`,
  `pyramid_crown`; `causeway`, `machinery`, `heatRing`, `seaRafts`). Firebirds `world/props/firebird.js`. Flames
  `world/props/softflame.js`: `flameSpots` calls made while this circuit loads belong to this circuit only (its `gantry` and
  `brazier` share names with other circuits' props).
- Forgegate (`_forge`): the start gantry with its fire baskets; grandstands at road level on built podiums, the crowd facing
  the race (`anvilstand` on `anvilbase/band/foot/stair`); each crane at a furnace with its hook over a ladle car; the smelter
  runs iron down a trough; the forge has a hammer, quench tank, coal gantry and lit work bays. `slabstand` (the hover stand)
  sits on a stack of basalt (`slabpillar`, `slabhead`, `slabfoot`). Piers: `pier` in six pieces, only the shaft stretched.
- The Hellmouth's road takes light from the pipe at 0.09, the value every circuit had; `TrackMesh.js` sets 0.03 for Solstice
  and Wake only, the two he looked at. He has not looked at this pipe: leave it.
- Cost. Things strewn in their hundreds (1744 burnt trees, 651 fumaroles, 796 spires, 699 boulders, 180 geysers) keep one
  batch each (`POOL`) so each copy takes its far shape at its own distance. The cave's contents are drawn only within 520 m of
  the cave or when a mouth is looked into (`_caveCull`). The lava sea is drawn after the solid world. Round 16 read the start
  0.12 ms longer than round 15 (the soft flames by the gate, or noise: never separated); round 17 then cut the flames' own
  cost there from 0.095 to 0.038 ms. LESSON: the first rebuilt
  spire, fumarole and geyser took a frame from 2.08 M to 2.99 M triangles; before rebuilding a prop there are hundreds of,
  multiply count by triangles and run `frame-cost high cinder` before and after.
- Frame time on his card, High, start line / a heavy place: 4.09 / 3.11 ms in round 16, the last quiet measure (165 Hz needs
  6.06). Round 17 read 4.86 / 3.34 while his PC was busy: a quiet re-measure is owed.
- After changing the show or anything the frame loop runs: `lap-test cinder boost`.

### Not verified on his card or in Firefox
- Everything under the Changed section above, the day lamps among it: where they light was measured in Chrome, and whether
  each stretch looks right lit has not been judged by anyone. Nothing remade in rounds 12 to 17 has his verdict (the section
  after it).
- Smooth-lit land from the seat here. Gates and hoops since they were brightened (no still was taken of one on any circuit).
- Flames once went missing in the first still after a fresh load (taken as the shader compiling): watch for it.
- Round 16's not-seen list has flames at nightfall under this circuit; it has one sky, so what was meant is not known.
- Whether a car is lost at the two side roads in a race (above). How the crabs and firebirds move, judged in motion.
- Nothing here has been checked in Firefox.
