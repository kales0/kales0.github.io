# Frostbite Peaks (id `frostbite`; world Boreas; a DAY circuit)

## Now

This file says how the circuit stands NOW. It was brought up to date on 15 December 2026 from the old log, the cleanup
reports and the source (`src/` wins over any note). Edit it in place when the circuit changes. Second round of the
Crossroads Cup. The raw notes by day are in `../archive/` if a detail here needs its history.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Frostbite Peaks"; names and details have moved since, so confirm with the
owner before leaning on it, then rewrite this paragraph.
- World: Boreas.
- Look: polar twilight, snow, timber, aurora.
- Signature: black ice, an avalanche chute, a summit under the northern lights.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or
dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.
The open area's story as first written (early December): the herd crossing Mirror Lake (mammoths, ice stands, holes where
they have been).

### The lap, in order (10.7 km, 2 laps; about 103 s a lap for the test driver on 11 December)
Start line at the lodge. Summit Spiral (one right-hand bend for a full circle; the road passes over itself). Aurora Tube (a
pipe of clear ice; bright inside). Blackice Bend. Avalanche Chute (a half-pipe; the avalanche's snow runs from about 2090 m
to 4428 m of the lap). Serac Sweep (one long S). Crevasse Leap (a 180 m jump). Mirror Lake (open ice ninety metres from
shore to shore, two bends, one big hole that drops to a route under the ice; four mammoths cross its far half). Glacier
Loop. Chairlift Climb (a lift track two cars wide). Powder Rollers. Timber Slalom (long sweeping esses).
Other routes (`track/layouts/frostbite.js`): UNDER THE ICE (through the hole; flooded, a little slower), THE LOW ROAD (under
the chairlift: level, three strips, then the headwall at sixty degrees), THE SLOT (secret: straight on through the seracs
before the Leap, no rails, 6.5 m half-width). Early December figures from the simulator's test driver, not re-measured:
Under the Ice 0.3 s slower than the circuit, The Low Road 0.75 s slower before its strips, The Slot 0.2 s quicker.
From the flow report of 11 December (`REVIEW.md`; the test driver, not a person): half the lap is turning, the most of any
circuit; three landings come down well off the middle (Blackice Bend, Mirror Lake, Powder Rollers); two kilometres with
nothing named after the chute and 1.1 km after the Leap.

### Settled by the owner (do not undo; each is about THIS circuit unless it says otherwise)

THE AVALANCHE. His design, his call (`../02-owner-rules.md`). What he has said (his words where quoted):
- It is the solid whiteout of the old build: a roof of snow over the chute and white air you can barely see through.
  Round 13's helpers turned it into a thin front that overtook the car, unasked. He asked: "did any of the recent work mess
  with the avalanch? like make it less solid, less oppressive, reduce the fog? I need to know if the agents messed with it",
  and had the old file put back. ("I did not have git until recently I may not have that change": the copy came from the
  workspace. One is kept in his folder as `agents/avalanche-before-round13.js`: OLD, reference only.)
- Carried from early December (recorded then, not quotations): one direction whatever the chute does under it; across the
  road, never along it; fixed in the world; visibly snow (chunks, not fog, not cloud, not blue). He wants to be INSIDE thick
  fog, barely able to see the road ahead, tons of snow, the avalanche faintly seen overhead. It lets go once the car is
  inside the chute, never on the approach.
- Three stretches, his order: "[ my preferred style from old build ] [ transition / dissapate towards whispy from new build for a
  bit ] [THEN original dissapate point from my old build where the avalance starts to reduce and snow storm slowly lessons]".
  The slide is 2324 m long. To 1364 m: solid roof, full whiteout. By 1614 m the roof has torn into streamers (0.42 of its body)
  and the whiteout has eased to half; held to 1764 m. From 1764 m the roof thins and is gone at 2064 m.
- Of the timing: "while it is active the whiteout conditions are preferred".
- Whiteout strength is the old build's: white fog, +0.06 density, blizzard and falling snow at full. (It had been halved
  before 8 December; his words on the halved one: "like I can see further", "and there is less snow".)
- The FOG goes with the roof (none from 2064 m). The FLAKES outlast it, lessening to the chute's end: "right as soon as the
  overhead lets up but there is still snow". When both lingered: "I feel like I am well out of the avalanchut a few seconds
  before the distance fog fades".
- Flakes are the original three layers. For an hour they were short fat dashes; he had the style put back and kept only the fix
  that makes flakes the same size at any render scale. He then said "the snow seems better I think". Dash numbers, if ever asked:
  streak 0.0024 / 0.004 / 0.0024, heads to 15 px, dark layer [0.5, 0.57, 0.74] at full strength. Do not apply them unasked.
- UNDER THE ROOF IT IS DARK: "the avalance darkens the tunnel". How he had always read the scene: "it got darker, and the
  light part was the cars headlights".
- THE WHITEOUT HAS NO HARD EDGE: "it makes no sense for it to hard cut off and make a line", "but like, make it fade". When
  the assistant put the bright part down to white fog: "your explaination does not explain the bright rings, why is the fog
  not more uniform", "it is clearly much darker behind the car".
- "the point was the avalance reduces visiblity". So the chute itself is not lit: the wall lamps of round 13 were removed
  ("the added lights too are bad"). That was about lamps built into the chute, not the car's own.
- THE CAR'S LAMPS IN THE WHITEOUT ARE FINE BY HIM: "the headlamps would be hitting the snowy fog so visiblity will be bad
  regardless".
- Not back, and not wanted: round 13's faster overtaking front, and the holes it cut in the snow round masts.

THE CHUTE'S WALLS AND DRESSING
- Plain ice. The painted bands of round 13 were removed: "messy, squiggly, strange"; "it added nothing narritively and it made
  this section not fit with the rest of the course"; if layered ice were ever wanted "it needed much better graphics".
- No countdown or distance boards, no numerals on walls: "why would I want countdowns in that part of the road and no where
  else, they are dumb".

MIRROR LAKE
- "it is a iced over lake". One surface of frosted, cracked ice from barrier to barrier ("this texture is preferred"). No dark
  lane, no windrows, no painted lines or dashes, no guide lights: "just removing the driving guide lines from the frozen lake
  part in that map, so it is just ice there when crossing the lake". "it should not have a secondary texture trying to force
  road visibility". The boost pad on the lake stays. His rule for open areas on every circuit is in `../02-owner-rules.md`.
- Obstacles on it belong to the world (carried, early December): mammoths are right; nothing from an Earth sports hall.

ARCHES AND RINGS
- "it is fine as long as they are not floating arches, I do not like arches floating in mid air, and we overuse circles to jump
  through". The great ice arch stands on the sea ice with its feet in drifts. Add no more floating arches and no more rings to
  jump through here. Which existing ones go is his to direct; he has not said.

ICE SPIKES stand clear of the road ("frostbite peaks had some giant ice spikes that are going right through the track").
Checked from three spots (1200 m, 4930 m, 5990 m), not along the whole lap.

CARRIED FROM EARLY DECEMBER (the substance is his, the wording is not; `../02-owner-rules.md`, earlier preference notes): the
ice arches are ice, not rock, with icicles that hang point down and are part of the arch; no heavy cumulus in this sky (he
found it grainy); haze in the air because the map read too clear and sunny; the lake's ice begins where the road runs on to
it; all ice is like the lake's (translucent, textured, cracked, with thickness at a broken edge).

### Built on 15 December from his words of 14 December; he has not seen it yet (the avalanche's air, dark and lamp)
He had parked both the dark and the fade on 14 December ("this may be too much to change", as `NEXT.md` records it). They
are built and published. How the air pass, the shade and the whiteout work is in `../shared/sky-clouds-weather.md` (fog,
weather and snow in the air). What it does here:
- THE RING'S CAUSE, proven on his card: two shells of haze drawn round the camera, 9 m and 18 m out. Each left a hard ring
  where it met the road, and they hid the flakes. With their strength at 0 the ring was gone. THE SHELLS ARE REMOVED. Do not
  bring back any shell or sphere round the camera.
- IN THEIR PLACE: snow in the air between the eye and each thing, laid over the picture by depth (`gfx.air`, set by
  `whiteout()`; drawn by `air()` in `render/PostFX.js`). It begins at the eye and thickens with distance, with a slow
  unevenness sliding across, and has no edge anywhere. The cockpit's own depth slice is left clear.
- THREE FADES run the show (`avalanche.js`): `white` (fog and air: gone where the roof is gone), `snow` (flakes: outlast the
  roof), `shade` (how far the roof overhead shuts out the sky: full under the solid roof, less under streamers, none after).
- DARK UNDER THE ROOF: `Graphics.setShade` turns the sun to a tenth and the sky's light to 45 % at full shade. The snow in the
  air there is about half as bright as in the open, and bluer. The roof, seen from under, stays the brightest thing. What
  gives its own light is untouched.
- THE LAMP'S BEAM: by day the car's lamps come on whenever the whiteout is over 0.08 (`Game.js`), and the air pass adds the
  lamp's light scattered back by the snow: a tight core in a wide soft skirt ahead of the car (`gfx.lamp`).
- VALUES, settled by eye on his card by the assistant: air strength 0.6, thickening over 12 m; shade colour 0.5 / 0.44 / 0.34
  off white; sun x0.1, sky x0.45; lamp gain 1.2; scene fog still +0.06 by day.
- The three stretches, the wisps, the timing and the flakes are as he set them on 14 December: unchanged.
- LOOKED AT on his card (Chrome, High, once at Low), stills at 2900 m (chase, cockpit, hood), 3400 m and 3880 m: no ring,
  the chute clearly darker than open air, the roof pale overhead, flakes streaking in the beam, a soft glow ahead of the car.
- NOT VERIFIED: in motion (stills only); in Firefox; at 200 % render scale; by him.
- TO PUT TO HIM WHEN HE LOOKS: the early note said the avalanche must not read as blue, and the shaded air is now a blue
  grey by design. Seen and left, his call: the falling clods read as smooth dark lumps in the snow air.
- TRIED AND THROWN OUT (do not try again): the two shells; eight even steps for the beam (rings in the glow); a beam as a
  cone with a rim (a white disc with an outline from the driver's seat); adding the beam's light on plainly (the middle
  clipped to a flat white patch); raising fog density alone (exponential-squared fog is thin close to the eye however
  thick it is made: that is why the near air needed its own pass).
- TESTING TRAP: the show re-arms only when the car is more than 60 samples before the chute, or it has slept. Teleporting
  back into the chute while the last run is still finishing gives no avalanche. Start from 1950 m and wait for the last to
  end. `tools/taper.mjs` reads the whiteout along the chute.

### Open, asked for by the owner
1. DONE 16 December: THE GALLERIES ARE GONE from the chute (`_chuteDress` places none; the `snowshed` prop is left defined).
   He: "so the item was to REMOVE the stupid roofs over the avalanch tunnel and you just lowered them? what was in the notes".
   The note of 14 December offered two ways ("Take the roofs off ... or have them go under with the slide") and the helper's
   brief did not pick; it took the second and changed the avalanche to do it, which the note forbade ("The avalanche's own
   design is his: do not touch it"). shows/avalanche.js is back exactly as it was before 16 December. A note that offers
   choices for his ask must be settled to what he asked before a helper gets it.
   The floodlight gantries (`chutemast`, 18), spectators' platforms (`chutedeck`, 3, with their crowd) and the lip snow fence
   (`lipfence`, 210 pieces) stand all the way down the chute again (b1, 16 December, `issues/reports/b1-floodlights.md`): a
   helper had cut them out of the slide's path (`SLIDE_CLEAR`, now gone). His words: "why would you have gotten rid of my
   floodlights?  I love my floodlights, they are a major feature of the map, we should not just be removing things that are
   poorly placed, we should reposition them to not be poorly placed"; then "the point of the avalanche is it blocks our view
   for a  bit, but the tunnel still needed some set dressing even if we cannot see them during the avalanche". The avalanche
   goes over and through them and its whiteout hides them from the seat; from outside the slide the gantry tops and banners
   stand 12 m clear of the snow and the top of the fence shows (his eyes not yet). Draws: about +11 where the chute is in view.
   The seven ice arches' feet still stand through the roof's edges.
   THE SHED ROOFS OVER THE CHUTE are seen through the avalanche: "thesr roofs ruin the feeling of the avalanch cause you can see
   them through it". They are the avalanche galleries (`snowshed`, ten bents in every other 340 m stretch; `props/chute.js`,
   placed by `_chuteDress` in `scenery/Frostbite.js`). He said it while round 13's thin front was running. Not looked at
   since the old avalanche went back, nor in the stills of 15 December: look first, they may be buried as before.
2. BUILT 16 December (e4), his eyes not yet: four legs (it had six), skinned with 23 bones (`props/mammoth.js`), one instanced
   herd posed on the CPU each frame from a bone texture (`world/Mammoths.js`; `Extras.js` hands mammoth obstacles to
   `mammothsSetup`): an elephant's lateral-sequence walk from zoo footage stepped frame by frame (about 2.1 s a stride, duty
   factor 0.77), feet planted without sliding, forefoot folding at the wrist, body roll, head nod, trunk, tail and ears; out of
   step with each other, the calf quicker; turns limited to 0.75 rad/s. Path, size, collision unchanged. 2 draws as before;
   a far shape (3 k triangles) beyond 300 m. Below the bar still: the coat and leg hair read as flat strips close up.
   MAMMOTHS, as it was: "mammoths are animated like shit they are not even trying to walk ot move like animals". They break the animal
   rule. Method in `../shared/animals.md`: reference footage first, frame by frame. Where they are: four cross the far half
   of the lake one behind another (three at six times size, a calf at 3.8), obstacles of kind `mammoth` in the layout; the
   model is kit prop `x_mammoth` (`props/mammoth.js`, SIX legs); `world/Extras.js` moves each as a whole and turns it to face
   its way. Nothing in the model moves: its `anim` does not reach a mover. They are instanced by kind.
3. BUILT 16 December (f1), his eyes not yet: both ends of the line end in `liftchalet` (props/liftchalet.js): stone ground
   storey, timber hall, lit shuttered windows, deep snowy roof, the line entering through a lit portal to the bull wheel and
   boarding deck inside, a stair and a front door. Wheels at 16.4 m (were 30.4), the cable coming in level. Tower arms shortened
   (9.3 m) and sheave trains rebuilt so no hanger or grip touches an arm (at least 0.59 m) and the cable lies on the trains,
   taut over each and sagging between. Old station props in attic/2026-12-16-liftstation.js.
   THE CHAIRLIFT THAT ENDS AT NOTHING, near 8400 m: the lower station is a bullwheel on a mast over a platform on stilts on
   the sea ice. "chairlift to nothing, add a nice chalet that it connect to / that line terminates in". A proper chalet as the
   terminus: a station hall with the bullwheel under its roof, boarding deck, stairs down, lit windows, snow on the roof, on
   ground or a built footing, not bare stilts (the detail is the assistant's reading of his sentence). Where: `_lift` in
   `scenery/Frostbite.js`; each end tower gets `liftwheel`, `liftstation` and `liftframe`.
4. BUILT 16 December (e5), his eyes not yet: the 110 skaters are every crowd kind by its shares, each in its own skating pose
   (`Crowd.js skaters()`); one draw, all nine figures in one instanced shape, each copy folding away the other eight
   (`SceneryBase._gliders`). Every other figure-maker checked: Starfall's astronauts and spacers were humans only (in hand).
   THE SKATERS, as they were: "who do I see no aliens skating? we agreed long ago this universe is not only humans, so when you
   add people doing things it is forbidden to do humans only". Draw them from all the crowd's kinds, each in a skating pose
   (`Crowd.js skater()` is the human figure; `SceneryBase.js`, the gliding figures; `crowdKinds`). Then check every other
   figure-maker for the same fault.
5. BUILT 16 December (f2), his eyes not yet: an ice cave (`scenery/IceCave.js`, called from Frostbite.js `steps()`). The hole
   drops 22 m into a basin 92 m wide; a funnel to 32 m under the lake; the road climbs out through an ice gorge (walls that lean,
   bulge and overhang, slumped blocks, a rounded snow crest) to join on the far shore. Walls and roof of noise-shaped blue ice
   and rock in the lake's ice material, the lake's translucent ice as the ceiling, 1315 icicles hanging only from faces that
   look down. `Ground.cut()` opens the frozen sea where the cave is open (off by default; only the ice ground has it);
   `Extras.underStep` skips under-routes marked `hidden`. The cave is one draw within 260 m; draws at or under before. 80 falls
   tested on his card at 30-115 m/s through every hole: all landed and drove out. The lake's side cliffs read only moderately
   from a distance.
   UNDER THE LAKE, as it was: "when we fall in the hole below the lake 1) it it not nearly deep enough, 2) it looks weirdly artifical down
   there, I want it to feel like we fell into a ice cave, more natural curved and angled ground, ice, and we are driving back out".
   Lead on the depth: the route runs seven metres under the lake and no more because the world's sheet of ground ice lies at
   height 0 and the lake at 8, and a road below 0 is hidden under that sheet (comment in the layout's `Under the Ice` route).
   Going deeper means dealing with that sheet first.
6. THE BONFIRE: one of his "Below-bar leftovers" (his answer of 14 December on what goes first). The reviewers' words for
   what is wrong, not his: three plank logs in a ring of blue gem stones, reads as a toy. Prop `bonfire` in
   `scenery/Frostbite.js`; its flames are soft fire, and the logs in front now hide the fire behind them.
7. Waiting on him: does the snow read right at 200 % render scale with the original flakes? And his verdict on the section
   above.
8. Logged by him, not done: "the dotted line on roads further away looks larger / thicken for some reason". His stills were
   of the lake's old guide lights, which are gone; on other roads it is the centre lights and bloom. It is filed as open in
   `../shared/road-pads-pipes.md`.

### Day headlamps here
Lamps by day go by measured brightness (`../../issues/headlamps-by-brightness.md`; `../shared/cars-and-driving.md`).
Measured on his card on 15 December (Chrome, High), a reading every 40 m round the lap, lamp off: the darkest by day in the
open is 0.137, and the lamps switch on under 0.085. So on this circuit they never light by day outside the avalanche (by
that account not in the Aurora Tube either). Not done: a driven lap here with the final build; anything in Firefox. The
account does not say whether the three side routes were read.

### Looked at and judged NOT faults
- The chalet's red far version: the near chalet's red shutters are a companion prop the props sheet does not draw.
- The snowshed looking unjoined on the props sheet: its bents join up in place.
- By design in `tools/check-known.json`: the Summit Spiral passes over itself; Under the Ice leaves and rejoins the circuit.

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- The Crevasse landing's trestle (two braced towers with a girder, round 13) has never been seen from the jump gap.
- `x_serac` (the ice blocks on the lake's shoulder) was rebuilt as broken glacier ice in round 15; not judged since.
- Named weak or below the bar on 12 December and reworked that day or the next; nobody has judged them since: the penguin,
  the lift's cable and grip, the race banner (a feather flag now), the igloo, the ice piers.
- Strings of lanterns on masts still cross the lake road every 44 m (`_lake` calls `_garland`). He has not spoken of them.
  Whether they count as marking a road across the lake is his to say: ask, do not remove.
- Stale in the code, harmless: `scenery/Frostbite.js` still records `snowHoles` and its comments say the avalanche parts
  round masts and lifts over galleries, but the restored show reads none of it. `_chuteWalls` is still in the file, not
  called. `VEIL_VERT` and `VEIL_FRAG` are still exported from `ShowTools.js` and drawn by nothing. A comment over `air()` says
  eight steps; the code takes twelve. The comment in `props/icepalace.js` still says its ice takes no decals.
- From early December, never re-measured: the flex straights S and W (the ice before the lake) were 563 m and 384 m, both
  long.
- This sky has a moon of the same kind as Wake's (the `aurora` preset's `planet`). When Wake's moon and clouds are put
  right (`wake.md`, Open 4), look here too.
- This circuit's list in the round 17 review (`issues/r17-review.md`, its W-list) was never worked, and that file is not in
  the working copy: what is on it is not known here.

### Built in review rounds, asked for by nobody by name (for him to judge)
- The log's own list for him: the great ice arch over both roads 370 m past the Slot's mouth, 4.4 times the road's arches,
  weathered (`_greatArch`: it answered a review's finding of open sky over the Slot, and he has accepted that it stands, see
  ARCHES above); the mammoth's coat (one hide, legs in the coat's hanks); the lantern ropes with a pennant between each two
  lanterns; ice taking the sun's shadows; soft flames on the bonfires.
- Also from rounds 13 to 17 and not known to have been seen by him: the iceberg, the ice palace and its lancet windows,
  lodge and chalet backs, the wyrm (darker, real wings, haze), race flags, the Crevasse landing's trestle, the lighter lip
  fence, chute masts, lodge base and igloo, lodge windows and shutters as decals, four ice-fishing camps on the road out on
  to the lake, lamp masts on the three raised stretches, snow on the snowshed, the banner's lettering, the seracs.

### How it is built (where to look)
- Layout: `track/layouts/frostbite.js`. Scenery: `world/scenery/Frostbite.js` (steps in order: `_land`, `_lodge`, `_summit`,
  `_chute`, `_crevasse`, `_lake`, `_glacier`, `_lift`, `_climb`, `_village`, `_forest`, `_dress`, `_horizon`). Kit:
  `world/kits/frostbite.js`. Show: `world/shows/avalanche.js`.
- THE AVALANCHE'S PARTS: the roof is one sheet laid on a grid over the chute (`AV_VERT`, `SHEET_FRAG`); it sits on the
  chute's rims and its under-layer dips just inside them so no sky shows between. Clods are 150 instanced lumps. The
  blizzard is three layers of flakes in a box that wraps round the camera (22,000, 4,000 and 9,000 flakes, the last a dark
  layer). Fog, air, shade and the circuit's own falling snow are set by `whiteout()` in `world/ShowTools.js`.
- THE CHUTE (`props/chute.js`, placed by `_chute` and `_chuteDress`): an arch of the lake's ice across the trough every
  340 m; in each stretch between them three floodlight gantries (`chutemast`), then a spectators' deck (`chutedeck`) in every
  other stretch (the galleries of the others were removed on his order); a snow fence along both lips (`lipfence`); slalom gates down both banks.
- MIRROR LAKE: the road's rows over an `under` route with an `open` hole become one double-sided see-through sheet with no
  belly (`_isLake` in `render/TrackMesh.js`: shared code that tests the kind of stretch; see `../02-owner-rules.md` before
  adding to it). The hole is a smooth union of the physics circles, and the same function traces the bank of ice round its
  edge. THE LAKE'S TWO BENDS ARE MAGNET ROWS, NOT ICE ROWS, or they could not be driven flat out. The layout still carries a
  guide line (`b.guide`) for the rivals; nothing is drawn from it on the lake. The route under the ice has walls and no
  roof of its own. Not re-checked: the sheet's opacity by face (about 0.8 to 0.98 from above, 0.3 to 0.8 from below in the
  early notes); that the under-ice roof faces inward only.
- ICE: `render/Ice.js iceLook()` gives the lake's look to the lake, spikes, bergs, arches and the palace. Ice takes the sun's
  shadows and takes decals (not the flat ground ice). THE PALACE'S WINDOWS STAY GEOMETRY all the same (`props/icepalace.js`):
  tried as decals, they lost the lit panes and the frames' depth. The ice arches are one instanced draw (`_iceArch`); an
  arch's foot that would hang in the air stands on a column of ice.
- THE LIFT (`_lift`): the cable sags between towers, the grip tilts with it, ten gondolas run round a loop as three instanced
  meshes, a station at each end, a tower added wherever a cabin would meet the snow. Its swath is cut clear of pines. The
  Chairlift Climb's own deck stands on lattice towers with a haul rope (`props/climb.js`).
- LAND AND FAR MOUNTAINS: eleven massifs of real terrain in three shapes (`_horizon`, through `_island`, biome `snow`), with
  rock ribs and snow gullies. Cones and displaced spheres were both thrown out as prototype-grade.
- TREES AND SMALL THINGS: three pines (`pine`, `pine_b`, `pine_c`) batched as one wood; `drift`; `iceberg`
  (`props/iceberg.js`); four kinds of ice spike; fishing huts; chalets and bonfires kept out from under any road (`_clearSky`:
  smoke and sparks go up); strewn things kept off buildings and each other (`_apart`, `_keepOff`).
- LIGHT STRINGS (`garland`, `garland_m`, `garland_w`, hung by `_garland`): one design for each road width, each end caught on
  a lamp mast (`garlandpost`), never over the bumps. An aurora curtain over the lake was tried in their place and thrown
  out: he had not asked for it. (It also drew a black line: a power of a slightly negative number. Clamp first.)
- STANDS: grandstands at road level on built podiums (`lodgestand`, `lodgebase`); sleigh stands that hover beside the road
  (`sledstand`, placed by `_hover`), moved to where they can see the road (they had stood behind the half-pipe's wall).
  All defined in `scenery/Frostbite.js`: `props/sled.js` and `props/hoverstand.js` belong to the Deeps and to Solstice.
- Air: scene haze 0.0013 in clear air (`theme.haze` in the layout); falling snow from the circuit's weather layers.
- Creatures and figures here: mammoths, penguins, a yeti, a wyrm, skaters, crowds on stands. A helper wrote on 13 December
  that the yeti and wyrm were checked in motion; under the animal rule, assume they fail until he passes them.
- Frame cost notes: the frozen sea is drawn after the solid world; the aurora's noise comes from a table. Numbers and
  switches are in `../shared/performance.md`.
- Menu picture (`tools/thumbs.json`): the Glacier Loop. Other shots that were liked when choosing:
  `Mirror Lake@0.4|18,6,24|50,-5,3|55` and `0.719|380,26,30|0,60,6|45` (the icebound ship on the frozen lake).

### Not verified on his card or in Firefox
The avalanche in motion, with or without the new air; the three stretches' timing and feel; the flakes at 200 %; ice spikes
along the whole lap; smooth hills from the seat here (`rapids.md`, the land); anything at all in Firefox.

- THE LIGHT UNDER THE AVALANCHE IS SETTLED (16 December): "the lighting in the avalanche was perfect". Do not change it.
- THE MOON (17 December): it stood 22 degrees from the sun and could not be seen in a race; moved across the sky from the sun
  (Sky.js 'aurora'), seen on his card beside the aurora. His: "is the sky missing it when racing?".
