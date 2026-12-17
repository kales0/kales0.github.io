# Solstice Circuit (id `solstice`; world Halcyon; a NIGHT circuit, always played at nightfall)

## Now

Distilled on 15 December 2026 from every note about this circuit in the old log (all read, none left below), including the
notes the sorting script had filed under other subjects, which were read in `../archive/`, and what the distillers of the
other files found about this circuit in theirs. Anything in doubt was checked against `src/`; where the code and a note
disagreed, what the code does is written here. Edit this in place when the circuit changes. The raw notes by day are in
`../archive/` if a detail here needs its history.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Solstice Circuit"; names and details have moved since, so confirm with the
owner before leaning on it, then rewrite this paragraph.
- World: Halcyon, an ocean moon.
- Look: golden hour, warm stone, amber and cyan.
- Signature: loops over a lantern-lit bay, a city crossed on the ceiling, a cannon.
- The open area, as the early engine notes had it: the Lantern Parade (the Great Fountain, paper dragons, lantern carp, stalls).
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or
dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

Not part of the story as written, but known to have moved since: the circuit is played at NIGHTFALL, not at golden hour (his
decision of 13 December, under Settled). He has not restated the story for the night.

### The lap, in order (15.02 km; 2 laps; `track/layouts/solstice.js`, districts in `game/districts.js`)
Length by `tools/flex.mjs` on the layout as it stood on 15 December. The early notes gave 14.9 km and about 2 min 30 s a
lap: the time has not been measured again.
- SKYPORT AURELIA, the mesa top: the grid, the start stands and pits.
- LANTERN BAY: The Plunge (down 62 degrees to the bay, along a trough, back up through gates), then the Solar Crown (a loop,
  braced by two pylons and 24 lit stays).
- TERRACE HILLS: a banked bend, the Triple Helix (a corkscrew of three turns), a launch runway and the Skipping Stone jump.
- MERIDIAN CITY: the Amber Hairpin (the secret Lantern Cut runs inside it, over the water), a Gravity Switch, the Upside-Down
  Mile (the city crossed on the ceiling), a Gravity Switch back.
- THE MAELSTROM: two banked coils of road over a whirlpool in the sea. The road passes over itself 18 m to 53 m apart.
- FORT HALBERD: a launch runway two cars wide and The Cannon (a 380 m jump). The landing runs out on to the LANTERN PARADE: an
  open quay about 92 m wide and 560 m long, with stalls at its edges, the Great Fountain, and two paper dragons and two
  lantern carp (`koi`) crossing it as moving obstacles.
- XENO GARDENS: Trinity I, II and III (three loops, each smaller than the last), then the Serpent Run (one long S).
- THE ARMILLARY: a fork. Into The Barrel (600 m of closed pipe; pads on its walls and roof only), or Over the Barrel (a route on
  top of the pipe, no rails, four strips). They rejoin.
- RUST CANYON: The Bobsled (a half-pipe run).
- CARNIVAL POINT: The Rollers (nothing may hang over them), a banked bend, the Harbour Slalom (660 m). The set piece is here:
  show `serpent`, the sea serpent breaching, arching over the road and diving on the far side as the cars go under it.
- AURELIA CLIFFS: the Cliffhanger (280 m along the mesa's wall, rolled 90 degrees), the Victory Roll, the Sky Ladder (78
  degrees up the mesa and down again to the grid).
Places the notes give in metres of the lap: the landing 3538, the Lantern Parade 7392, Trinity III 8940, the Serpent Run 9299,
the mesa and Cliffhanger 12960 to 13900.
Side roads, a lap, by the simulator's test driver in early December (the roads have changed since; not measured again): the
Lantern Cut 0.5 s quicker; Over the Barrel 1.1 s slower before its four strips are taken.

### Settled by the owner (his words; about THIS circuit unless it says otherwise)

NIGHTFALL IS THE DEFAULT
- "can we just make this the default for when that map is played? but I really cannot see our fighters here at all at night
  and the rocket on the launch pad could use some lights shining on it". (The code's comment on the setting quotes him as "I love
  the map 1 of prix 1 in this time of day can we just make this the default".)
- So `WORLD.skyDefault: 'dusk'` (`world/scenery/Solstice.js`; the sky preset labelled "Nightfall", `night: true`,
  `render/Sky.js`). The time of day the game rolls at each start is not used here. Only `#tod=` in the address shows another
  sky, and only for that visit. The early note that this circuit rolls its time of day is no longer true.
- What he asked for with it is done: the rocket, the parked interceptors and the carrier's hulls are floodlit after dark (the
  `floodlit` material, made in `Solstice.begin`); the interceptor carries formation light strips; searchlight beams dim when
  looked at from above.
- HEADLAMPS: a night circuit, so the car's lamp is always on. The switching of lamps by measured brightness built on
  15 December is for day circuits only (the meter is not even drawn at night: `post.meterOn` in `Game.js`): nothing changed
  here. How lamps work: `../shared/cars-and-driving.md`, Headlamps.

A NIGHT CIRCUIT IS DARK, AND LIT BY THE LEVEL (said on this circuit, for every night circuit: `../02-owner-rules.md` Part A)
- "the fun of a night map is it being kind dark but there being lights in the level design making it bright in areas, a general
  ambient brightness is lazy and terrible game design".
- "maybe there is am middle ground it it was too dark but we went too far, this whole map will need a rereview for this problem".
- The assistant's reading, not his words: what is seen at night is seen because a lamp, a sign, a ring, a window, fire or the
  car's headlamps light it. Never raise ambient, sky fill or exposure to make a place readable: put a light there. And not back
  to the old game's darkness outright: he picks the level. The work is Open 1.

THE MAELSTROM (`render/Maelstrom.js`, `Solstice._maelstrom`)
- Of the flat disc of turning spokes that was there: "what is wrong with the water here why is there like.. moving light beams
  in the water?", "really does not look like a whirlpool to me", "wouldn't a whirlpool only spin in 1 direction?", and, with a
  picture of a funnel, "like this.. is a whirlpool.. also the ocean in general on this map does it have waves, swells, whitecaps?".
- It is a real funnel in the sea now, one mesh, one draw: a dish 14 m deep reaching 125 m from the middle, steepening to a
  throat about 59 m deep (`whirlHeight(r)`; its rim fades into the sea by 137 m). Everything turns ONE way, faster toward the
  middle, the pattern wound up in two alternating nine-second phases so it shears and never smears. Long thin streaks, arms of
  white wound inward, white water at the lip and the throat, a dark hole with a little cold light far down.
- After dark the churned water shines cyan with its own light. Without that it is a black hole in black water at this
  circuit's hour.
- The sea is not drawn inside it (`uHole` in `Ocean.js`) and lies flat round it (`seaCalm`, radius 143 m). No island stands
  within 230 m of its middle and the sea bed goes well below the throat (`Solstice._island`): the fort's and the city's islands
  used to run over it, so half a whirlpool came out from under a shore.
- No polygon offset on it, and its rim tapers to the sea: an offset drew a dark ring at its edge.
- Round it: junks no nearer than 205 m, a ring of 40 buoys at 480 m, sea stacks from 330 m. The spire and lighthouse the old
  code asked for at its middle were never placed, and the asking is gone.

THE SEA HERE
- "make the water awesome and improve it, obviously we want good game performance.. but a still ocean seems unlikely". The sea
  moves: swells, wind waves, whitecaps, surf on the shores, foam round whatever stands in it. How it works is shared
  (`render/Ocean.js`, the sea chart, the contact foam): `../shared/rendering-and-shaders.md`, the section on water, sea and
  shores. This circuit's own values: `WORLD.ground: 'ocean'`, `WORLD.sea = { height: 1, white: 0.5 }`.
- Of a warship's waterline here: "why do you suppose the white edge where the boat meets the water becomes super thin in some
  spots?", then "ships are not special I want good foam lines on things in general". Cured for everything in water on every
  circuit (the foam strip goes out square to the outline): shared file.

THE BARREL (the Armillary's closed pipe)
- THE WALL IS A TINTED, MOVING FORCEFIELD, ON THIS CIRCUIT ONLY. His words, in order: "could the walls be made to feel a bit more
  glass or forcfield instead of full transparent"; of a staggered lattice, "oh god that wall texture is bad", "you made it feel
  liek brickwork with the grid"; of plain glass with more body, "I said forcefield or glass, just try harder", "it should be
  tinted at the very least or you are not trying".
  What stands: a sheet of blue-green a fifth solid, soft energy drifting up it (smooth noise), a band of light climbing the wall
  every 4.5 s, a rim where the wall is seen at a glance. NO CELLS, GRID, BRICK, HEX OR TILE, EVER.
  Why this circuit only: the field first went on every glass pipe and ruined Wake's tunnel. "can you stop editing all pipes at
  ocne the maps are all different we cannot be fucking up unrelated maps doing changes like this". `glassLook(mat, ctx, field)`
  and `uGlassField` in `render/TrackMesh.js`; the field's clock is `GLASS_T`.
- ITS HOOPS ARE RINGS OF LIGHT: the whole inner face and both seen faces lit, at the colour's full strength (pink and cyan).
- THE PAD ON ITS CEILING is drawn as bright as a pad on a road. The code's comment quotes him, in The Barrel: "the boost on the
  ceiling seems dark still". One look for every pad (shared).
- ITS ROAD IS DARKER. He pressed for the cause: "so you have no explaination why that 1 road got crazy bright". It was `PIPE` in
  `TrackMesh.js`, a top-up of light on the road inside any closed pipe, made for Wake and applied everywhere. The level is set
  per circuit now: 0.03 here and on Wake, 0.09 elsewhere. He has not said 0.03 is dark enough: Open 1 and 2.

NO MONOLITHS
- Of one beside the road at Trinity III: "what even is this thjing in the center", then "the 'monolith' looks poorly designed, and
  the weird circles under it look bad". All six are removed, rings and all (`Solstice._xeno`, the comment headed NO MONOLITHS). The
  builder is still defined in `world/Props.js` and placed nowhere: do not place it. (Deeps has a different prop of the same
  name, a standing stone: not this.)

LAUNCH RUNWAYS AND RINGS (he said these for all maps; here they are the runways into the Skipping Stone and The Cannon)
- Shown the steel tread plates down a runway's sides: "the asthetic of those launch ramps are terrible now too, same problem".
  A launch runway is LIGHT ONLY: whole chevron bands and edge lines in its own colour (pink here), no plates, no lamps, nothing
  built. The same goes for boost pads.
- With an old still beside the new: "they both feel brighter then current game really .. like we lost a lot of the lighting".
  The runway's light is at full strength, and the arch over a launch runway is lit on its two faces and its whole inner face at
  the launch colour's full strength.
- Of the gates at Lantern Bay beside the old game's: "I suspect these rings are much dimmer then they used to be ..we need to
  check for other rings and spots we likely dimmed too much", "yup used to be much more contrast". Every arch is now lit on the
  faces the driver sees, at its colour's full strength. The check he asked for is Open 8.
- He is open to better holograms for pads and runways, light only ("I am open to ideas"): `../02-owner-rules.md` Part B.

FORT HALBERD: THE ROCKETS AND THE INTERCEPTORS
- Of a rocket standing under the road: "this rocket is positioned to launch up THROUGH the road, makes no sense logically, always
  consider narritives when choosing prop placements". The fort's three rockets are not strewn: before anything else is put
  down, every flat place in the fort is scored by its open sky and the three most open are taken, none nearer than 60 m in
  plan to any road (82, 75 and 69 m when it was built), 170 m apart (`Occupancy.skyGap`; `tools/sky-audit.mjs solstice` lists
  anything with road over it).
- "wanna redesign the rockets in the launch pads to be more alien? this is not earth .. kinda cool how it has 4 engines .. you
  may need to redo the launchpad so whatever you make fits well .. legally distinct but, just cooler.. also you can review the
  battleships from our deadnaught map too for some inspiration as this is all in the same universe .. but color is good for the
  soltace map". Built: the lifter in its cradle (prop `rocket`, `world/Launcher.js`), a design of the game's own with nothing
  taken from any film or show: four engine pods, each over its own pit with a blast channel; a cradle of three talons and a
  horn; a pad in two steps. Three are placed; 15.8k triangles near and 5.3k far, by the same builder (`farFrom`). Vapour
  spills along the four channels and off the deck (`Solstice._spill`). The old Earth rocket is in `attic/rocket-old.js`.
- "don't force the 'not earth' too hard for everything, there can be some similarities - but like the fighter jets could be spacey".
- THE INTERCEPTOR (props `jet` parked, `jetfly` flying; `world/Interceptor.js`). One model serves this fort and Dreadnought's
  fleet, so his words on its design (forward swept wings, wings angled down, small tails, gear that tucks away) and what
  "legally distinct" allows are kept once, in `../shared/general.md`, the sections on original designs and on the
  interceptor. A change to the builder reaches both circuits. What stands: a broad blended body, wings swept forward and
  leaning down 1.1 m to their tips, a small canted fin over each tip, three legs folding forward into bays; here gunmetal
  over a dark belly with a red belt. Its exhaust is the game's shader plume, blue here, lit only in flight
  (`interceptorPlumes`; he threw out modelled flame tongues and said such engines "can be colorful like blue or magenta":
  his words in full are in `../shared/rendering-and-shaders.md`, glow and lit things).
- THREE FLY: each in turn lifts off its ring on the sea carrier, tucks its gear, flies a long oval round the bay clear of the
  road, comes back and lets down (`Solstice._skyLife`, the part headed THE FLIGHT).

THE RINGED PLANET is his call only: never change or restyle it unasked.
- CLOUDS AND THE PLANET: what he decided about clouds on 13 December (how full a sky may be, how large the clouds, and how
  much of a planet must stay clear of them) is kept with the cloud system, in `../shared/rendering-and-shaders.md`, the
  section on sky and clouds (`render/Clouds.js`). What it means here: clouds cross the planet's face like the rest of the
  sky, and by the measure given there the planet keeps 42 % to 97 % of its face clear.
- The sky code is shared: when Wake's moon is put behind its clouds (his request, on Wake), look at this planet too.

CARRIED FROM EARLY DECEMBER (the substance is his, the wording is not: `../02-owner-rules.md`, earlier preference notes)
- Ground under everything that grows: the Gardens' mushroom avenue stands on two headlands that rise to carry the road
  (`_island`, in `Solstice._xeno`), not on rocks drifting over open sea.
- The canyon's arches are rock (`archGeo` in `world/Geo.js`), not bent tubes.
- Nothing hangs over The Rollers or the landing after them. Searchlight beams never reach the road.
- Things that fly each keep a height band, and every path is walked before use (clear of road, land, towers, islands, each other).

### Open, asked for by the owner (14 December; nothing here is to be started without him saying so)
1. THE NIGHT RE-REVIEW OF THE WHOLE CIRCUIT (his words are the two quotations under Settled). District by district: an old
   still and a new one from the same place, then the level between them THAT HE PICKS. Show him pairs; do not choose for him.
   - Start with the road fills in `TrackMesh.js`. `PIPE` is done for this circuit (0.03). `SPILL` ([0.06 at the kerbs, 0.028
     across]: the rail lines' light thrown on any dark road, every circuit) is NOT touched.
   - Then find every place the night's ambient or fill was raised in the review rounds, bring it down, and light what goes
     black with real lights.
   - His reference pairs so far: The Barrel, and Fort Halberd in the old game (lanterns over the road, dozens, bright against
     a dark road and sky). Of The Barrel: "the road is much lighter oddly ... and the walls don't even feel safe to drive up ..
     the current version feels like a real downgrade like the lighting got worse why is it so bright, but also so .. unlite".
     As read from his stills: the old game's road was near black, lit by headlamps and by what glows, the glows thick and
     saturated; the new road and pipe wall were a flat mid grey and the glows thin.
   - `rush-old.html` is a reference through his screenshots only. Never ask for its code: "I did not give you the code cause
     I was afraid you may get confused what is current code vs old". And it is a reference, not a target: "we maybe did
     asthetic changes for a reason, still it can be a good reference sometimes".
2. "could that tunnel just feel darker" (The Barrel). NOT DONE beyond the road fill: it comes down with item 1, not by a local
   trick.
3. THE CROWD IN THE START STANDS: "I cannot even see the crowd in the stands .. even though there is lights in the ceilings above
   them". NOT DONE. The day's note says the ceiling lamps light nothing under them. Lead from reading the code, not confirmed
   as the whole cause: the nightfall sky preset carries `crowdDim: 0.16`, and `SceneryBase.onPreset` multiplies the crowd's
   colour by it for every spectator on the circuit, lamp overhead or not.
4. LANTERN BAY'S WATER, seen coming down The Plunge: "the old build has lots of little lights in the water you could see on the
   way down making it look very interesting .. the current build it feels less lit in comparison.. more empty". His old still:
   lamps on posts along every pier, lit windows on the stilt houses, lanterns on the boats, dozens of warm points over dark
   water. Find what became of them (the day's note asks: cut for draws, dimmed, or culled by reach?) and bring the points
   back. NOT DONE. Leads from the code, not confirmed: (a) round 13 took the huts, piers, moored boats and lamps on piles that
   were strewn over the whole bay and laid them out as hamlets along the shores (`_harbours`), so open water now carries only
   two pairs of lit piles a hamlet; (b) he was at 200 % render scale that day, when every point effect was drawn half size,
   the lanterns rising over the bay among them (cured since: see Changed). Look again before rebuilding anything.
5. A MUSHROOM BLOCKS A STAND, Serpent Run 9299 m (his camera at -782,102,-1228): "audience stands view blocked by mushroom". A
   giant mushroom stands between a hover stand and the road it watches. NOT DONE. `_hover` checks that a stand's own place is
   clear; nothing checks what stands between it and the road. Way proposed by the assistant: clear a wedge from each stand to
   the road when the mushrooms are placed.
6. THE HIGH PLANES, seen from 1322 m up at Carnival Point: "the planes in the sky look awful and seem to haver a front cone
   just floating fully disconnected, for your notes". Close up each is a flat grey cross with a nose cone hanging ahead of it,
   joined to nothing (prop `liner` in `world/Props.js`; three fly at 1500, 2000 and 2500 m with two trails each, in
   `Solstice._skyLife`). Meant to be a speck at the head of its trails, but the free camera reaches it. NOT DONE. Ways proposed
   by the assistant: one joined aircraft, or nothing but a point of light past a distance.
   Lead from reading the prop's code on 15 December, not run: the fuselage is the kit's `cyl`, which stands on its base as
   `box` does, laid along the craft by a quarter turn, so it runs from 0 to 60 m where the builder meant 30 m either side of
   the middle. The nose cone, set at 34.5 m the other way, is left that far clear of it, and the wing (at 2 m) and the tail
   (at 27 m) sit at one end and the middle of the tube.
7. SQUIGGLES ON THE LANTERN PARADE'S ROAD, 7392 m, from above: "why does the road here have squiggles?". The same fault as the
   stretched floor of Deeps' market: in `TrackMesh.js` (road uv, `w > 24`) the whole width of a very wide road is squeezed into
   3.1 m of the road texture, so its faint tyre lines wander by metres. BUILT 15 December (open ground at true size:
   `../shared/road-pads-pipes.md`, "Open ground"); looked at on his card at 7290, 7340 and 7392 m; not yet seen by him.
8. RINGS AND SPOTS DIMMED TOO MUCH (his words under Settled, launch runways and rings). Arches, hoops, pads and runways are
   back at full strength. NOT DONE: other glows cut in the review rounds (kerb lines, lamps, signs), bloom, and contrast as a
   whole. Work from his old and new still pairs, and compare before changing anything. This is the same job as item 1 seen
   from the bright side.
9. OPEN AREAS (his rule for all maps: "none of the maps with big open areas should be forcing ugly roads down the middle like
   this itr defeats the whole point, it should feel like a open area to drive and chose your own path"). He has not spoken of
   the Lantern Parade itself and nobody has looked at it under this rule. Today the layout lays a guide line across it
   (`b.guide`) and `TrackMesh` draws it as three rows of lights (only frozen water and roads over 110 m wide are skipped).
   A QUESTION TO PUT TO HIM, with a still of the quay from the seat: do the guide lights go here as they did on the ice?
   Change nothing before he answers.
10. THE LAND reading as "weirdly geometric with very visible triangles", every circuit: step one (smooth shading of gentle
    land) and step two (crests drawn finer, grain per pixel: 17 December) are in and have NOT been seen from the seat here. The steps left are in `rapids.md`.

### Changed on 14 December and not yet seen by him on his card
- The six monoliths are gone (his order). Each carried its own rings of light, so by the code they went with it. Nobody has
  looked since: if a ring still hangs where one stood, it was placed apart from the monolith and is to be found and removed.
- The Barrel's forcefield wall: one still taken, frozen. Its motion has not been seen by anyone.
- The Barrel's hoops and ceiling pad lit (one still: thick pink and cyan rings). Its road at fill 0.03: in the still it is
  darker, not yet night-dark.
- Launch runways light only and at full strength, launch arches at full strength (one still of this circuit's: pink bands, no
  plates). Every other arch at full strength: NO still of a Lantern Bay gate has been taken since.
- Black shards with haloes on the cliffs at Lantern Bay (his camera at -7,183,-617: "this rock has shader glitches or
  something"): not-a-number in the smooth land shading added the same day; guarded. NOT SEEN FIXED: the cloud renderer never
  showed the shards. If they remain on his card, `#landfacets=1` in the address is the old shading.
- Shared changes of that day that reach this circuit (each in its shared file): smooth shading of gentle land; the glow
  material's polygon offset factor 0 (a lit pane lying in a wall may fight it at a grazing view); point effects follow the
  render scale (here the lanterns rising over the bay and the launch pads' vapour); the headlamp's light moved 2.7 m ahead of
  the car's middle (night circuits); corner shading held back 9 m to 18 m from the camera.

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- FOR HIM TO JUDGE, new looks nobody asked for by name: the tree and cypress crowns (open clusters with cut-out leaf cards on
  the crown's edge, `leafCards` in `world/Props.js`; a review had read the Amber Hairpin's trees as blobs and cones; the
  cards are hard to see from the seat; the far crowns keep the near crown's clusters); the sky lanterns' soft flames.
- From the review rounds, none re-checked since: two sparse stretches at 1100 m to 1300 m and 14580 m to 14700 m; brown slab
  structures by the road at 3360 m and 12480 m to 14400 m; the Cliffhanger's wall reading as sea from a road rolled 90
  degrees; flat dark red land under the Solar Crown with a stair-stepped shore (420 m to 480 m); a gully the land grid gouges
  under the descending road at the plateau's south end (not seen from the seat); the `crownpylon` leg ends; the lifter's ports;
  the interceptor's seams; `radome` fighting faces (0.11 m2).
- Review ids H16 to H18, H20, H21, H23 and the balloon's skirt, and this circuit's W-list in `issues/r17-review.md`, are open
  and untouched. Those review files are in the owner's folder, not in this workspace: what each one says is not verified here.
  The W-lists read as the reviewers' lists, not his: when he chose what goes first on 14 December the note set them after
  the below-bar leftovers, and nothing says he asked for them. Ask before treating them as his tasks.
- The mesa's skin uses Rapids' `props/cliffskin.js`, which changed after the mesa was last looked at: look at 12960 m to
  13900 m in daylight (`#tod=noon`) after any change there.
- The interceptors have not been reworked to the standard of Starfall's freighter. He has not asked: what he said of that
  ship is about that ship.
- ANIMALS HERE: the sea serpent (the show), whales in the sky at 720 m, three flocks of birds (three-cornered shapes moved in
  the vertex shader), jellies, and the parade's paper dragons and lantern carp (floats, not beasts, but they move). Under the
  animal rule assume each fails until he passes it (`../shared/animals.md`). No inventory has been made.
- Three tests on a NAME in shared code reach this circuit (all read in the code on 15 December; the full list is in
  `../04-engine.md`). Two are on the circuit's id, in `render/TrackMesh.js`: `track.id === 'solstice'` for the forcefield,
  where the glass material is made, and `/^(solstice|wake)$/` for the pipe fill, in `update`. One is on a feature's name, in
  `Game._tick`: a launch whose name matches `/Cannon|Eruption|Bow Gun|Updraft|Catapult/` fires with the cannon's sound, a
  heavy shake, a flash and a long rumble, and any other launch gets the plain boost sound. So The Cannon booms and the
  Skipping Stone's runway does not. All three break his rule against behaviour by name in shared code and should become values
  in the circuit's own files. Older notes point to `../../issues/headlamps-by-brightness.md` for this list: as rewritten on 15
  December that file does not have it. Not to be changed unasked.
- The circuit's menu picture is still a golden-hour shot (`tools/thumbs.json`: `Harbour Slalom@0.3|18,8,26|60,-4,8|55`,
  `tod: golden`, the serpent over the road). Nobody has asked for a nightfall one. Other shots noted when it was staged:
  `Trinity II@0.0|-30,12,40|90,8,14|58`, `Solar Crown@0.05|34,10,44|90,-8,18|55`.

### How it is built (where to look)
- Layout `track/layouts/solstice.js` (routes Over the Barrel and Lantern Cut; kit `solstice`, show `serpent`). Scenery
  `world/scenery/Solstice.js`, one step a district, in this order: `_mesa`, `_bay`, `_hills`, `_city`, `_maelstrom`, `_fort`,
  `_xeno`, `_armillary`, `_canyon`, `_carnival`, `_horizon` (which ends by calling `_harbours`), `_trackside`,
  `_landingPiers`; what flies is made in `_skyLife`.
  Props in `world/Props.js` (most of this world's), `world/kits/solstice.js` (obstacles: fountain, stalls, koi, dragons),
  `world/Launcher.js`, `world/Interceptor.js`, and `world/props/`: `crownpylon.js`, `hoverstand.js`, `liftcrystal.js`,
  `liftdrive.js`, `dragon.js`, `mesaedge.js`.
- THE SHOW (`world/shows/serpent.js`): it paces its own clock so that the serpent's head is back in the sea, and the whole
  arch standing over the road, while the player is still two seconds out. The body is one tube, skinned only in the frames
  it is in the air. Where it breaks the sea the foam goes out as rings of soft puffs rolling outward: thin hard hoops lying
  on the water were tried first and thrown out.
- THE FORT AND THE CARRIER: the fort's fuel `tank` is given its real footprint when things are strewn round it (12.5 m; at 8 m
  a floodlight and a container stood inside one). The sea carrier is nine 26 m bays with a bow and a stern, with the rings
  the interceptors stand on, three deck-edge lifts and an island; every bay has a far version by its own builder
  (`farFrom`), deck paint kept. The tower blocks (`block`, `towercap`) carry their windows, fans, louvres and helipad as
  decals (how decals and lit windows work: `../shared/rendering-and-shaders.md`).
- LAND. The districts are islands. Meridian City and Fort Halberd CLAIM their ground (`_claims` in `begin`): the Terrace Hills
  are held under their level inside each outline, or the fort ends up buried in a hillside. `clearRows` keeps ground from
  standing through the banked road at the Triple Helix and the Maelstrom (and the 230 rows of coil after the part that bears
  its name). Sea things are kept off land and drifting things out of hills (`_unbury`).
- LIGHT AFTER DARK (the first four are switched by the preset's `night` in `onPreset`): `floodlit` (rocket, parked jets,
  carrier hulls); `crystallit` (floating rocks lit by their own lift crystals); `_canyonLight` (23 floodlight masts over the
  Bobsled: each beam makes a warm pool about 15 m long and the run between pools stays as dark as the road elsewhere; the
  first version summed to one even pale wash and was rejected by review); `_faceLight` (the mesa's face); the Maelstrom's
  glow; sky lanterns with soft flames (`softFlames`, one draw). Round 13 also noted islands lit from below at night: not
  traced in the code, not verified.
- Night levels a re-review would touch: the `dusk` preset in `render/Sky.js` (`ambTop`, `ambBot`, `envIntensity`, `exposure`,
  `intensity`, `crowdDim`, `seaLight`), and `SPILL` and `PIPE` in `render/TrackMesh.js`. Listed so they can be found; none is
  to be changed except as Open 1 says.
- THE BAY: `_bay` raises the islands and places junks, buoys and sea stacks; `_harbours` (after every island is up) lays out
  fishing hamlets along the shores: stilt huts in a row, a jetty, boats alongside, lit piles at the channel.
- STANDS: grandstands along the start straight (`_mesa`); floating grandstands by `_hover(u, side, dist, lift)`, none within
  170 m of another, each refused where road, land or another thing is in its own space.
- THE SKY (`_skyLife`): balloons low (150 m to 380 m), airships over the tallest tower (430 m to 640 m), whales at 720 m,
  airliners far above; the interceptors' flight; rising lanterns over the bay (points); fireworks over Carnival Point only
  while the camera is within 2600 m.
- Piers under landings come from the shared step (`world/Extras.js through()`); `Solstice._landingPiers` does nothing now.
  That step once refused piers where no road passes; put right, it stands five more here.
- The windmill's sails stand in front of its gallery (z = 4.75) because the `turn` animation turns everything in a slab of
  space: keep anything else out of z = 4.75, 0.2 either way.
- Tools: `tools/check-known.json` records The Maelstrom's road over road as by design and has no open defects; the float
  audit only fits in memory in strips (`tools/float-band.mjs`, `BN=4 BI=0..3`).
- Cost, as measured on his card on 13 and 14 December: the longest circuit and among the heaviest in draws (about 830 calls
  at the start line after round 16); a frame is bound by script, so count draws, not triangles (`../shared/performance.md`).
  Round 13 knowingly went over the 2 % rule here (the mesa's finer grid, the north-face skin). A quiet re-measure is owed.

### Not verified on his card or in Firefox
Everything under the Changed section above. The forcefield in motion. The Maelstrom in motion (it was built from cloud stills;
no note says it was watched on his card). The interceptors' take-off and landing (never caught in a still), and the
interceptors close up and the serpent show under the far-pixel resolve. Smooth hills from the seat. Whether 0.03 reads dark
enough in The Barrel. Whether anything he reported as smaller, emptier or dimmer on 14 December was the 200 % render scale and
not the scene.
