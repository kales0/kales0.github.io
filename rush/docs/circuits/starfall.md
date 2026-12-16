# Starfall Station (id `starfall`; world High Orbit; a NIGHT circuit, in space)

## Now

Distilled on 15 December 2026 from every note about this circuit in the old log (all read, none left below), together with
this circuit's notes that the sorting script had filed under shared subjects (comets, plasma, depots, the parked ships'
corrections, the flicker) and what the distillers of the other files found about it in theirs. Checked against `src/` where
a note's truth was in doubt. Edit this in place when the circuit changes. The raw notes by day are in `../archive/`; nearly
all of the owner's words here are from 13 December.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Starfall Station"; names and details have moved since, so confirm with the
owner before leaning on it, then rewrite this paragraph.
- World: High Orbit.
- Look: no ground, station hardware, violet and teal.
- Signature: a ring city above Maelor, the storm giant (his name for it, 15 December), gravity flips.
- The open area, as the early engine notes had it: the Freight Deck mid-shift (stacks, tugs, a parked shuttle).
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or
dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### The lap (10,761 m; two laps; about 105 s a lap for the test driver; fourth round of the Crossroads Cup)
There is no ground: everything is station, is tethered to station, or is drifting past it. In order, with the district names
the game announces in brackets:
- Grid in the bay [Docking Bay Seven]: stands under fields, portals over the road, parked freighters, three fuel depots.
- Docking Ring [The Ring]: one full turn round the inside of a drum, banked 84 degrees; the road passes over itself.
- Zero-G Tube [Hydroponics]: 600 m of glass pipe in one long S between garden domes; boost pads on its walls and roof only.
- Solar Skip I, II, III [The Sunfields]: three launches of 150 m over the solar arrays. Two hoops hang in each gap (each an
  outer ring and an inner one turning against it in its own plane) and violet plasma spouts stand beside them.
- Gravity Flip, Gravity Lattice (driven on the ceiling round a lattice of truss), Gravity Flip back. THE GIRDER is the
  secret route straight through the lattice: six metres wide, upside down, no rails (s 4464 to 5218).
- Solar Sweep: one long S. THE CONVOY is this circuit's set piece: six container freighters hold station along the sweep,
  light their drives and jump in turn ahead of the car.
- Pretzel I, Pretzel Twist, Pretzel II [The Spindle]: loop, corkscrew, loop, in the district of the Spindle tower.
- Re-entry: a 60 degree plunge toward the planet and up again round the moonlet. Slingshot: a banked bend.
- Ascension Twist [The Shipyards]: a helix up through the frames of unfinished capital ships. THE TWIN is the other strand,
  wound round the same axis: narrower, with the boost strips (s 7550 to 8559).
- Asteroid Hop (rollers), Comet Run (long sweeping esses).
- Freight Deck: the open area, 80 m wide and bending, mid-shift: freight stacks standing, haulers crossing it, one ferry
  parked in the middle of the road. A line of guide lights runs through it (see Open, 2).
Jump gaps, for any tool that places a car by distance: s 2886 to 3037, 3337 to 3488, 3788 to 3938.
Side roads, a lap, by the simulator's test driver in early December (not measured again since): The Twin 0.9 s quicker, The
Girder 3.1 s quicker.

### Settled by the owner (his words; each is about THIS circuit, and each ship note about THAT ship, unless it says otherwise)

THE FREIGHTER. Her design is his call only: never change it unasked. Props `shuttle` (parked: six tall legs, ramp down),
`shuttlefly` (flying, gear shut) and `shuttlefar` (far, 696 triangles); built by `ferrySec`, `ferrySkin`, `ferryB` in
`scenery/Starfall.js` (the code still calls her the ferry). Nine fly the traffic pattern over and under the circuit; four
stand parked by the start.
- WHAT HE SAID OF HER IS ABOUT HER ALONE: "that was rules for this ship, stop mistaking things as a project rule". It is
  not a taste to carry to any other craft.
- HE ASKED TO BE SENT PROGRESS STILLS IN THE CHAT WHILE SHE WAS WORKED ON. It is one of the things he set for this ship.
- Why the station ferry before her went: "too.. simple, blocky, childish.. not sleek .. back fins would do nothing in space .. no
  elegant curves (I do like edges but they are all straight) .. engines not scifi enough, not emitting good light or trails ..
  round engines suggest chemical engines but these people are more advanced". A thin winged dart was tried in its place and
  thrown out twice, first for being bare, then, with fittings added: "you just glued shit to your design". Do not go back to
  either.
- What he wants, in his words and from three reference pictures of small freighters: "chunkier, not wings .. less of a dart ..
  not colorful, don't just cover the outside in tons of loose things .. finer details in the texturing, panel lines, small
  vents, little details, subtle faded alien lettering, greys on greys on greys with some white .. shiny metallic parts .. dark
  greys, dark lines, more detailed mechanical parts near engine areas"; "angled lines and diagonal and diamond lines look
  more futuristic than just rectangles"; "the angles should follow or run along with the hull shape"; "a highlight stripe
  that runs along the back and bottom front to stern"; "alien lettering in spots suggesting it is numbering, company names,
  important mechanical info"; "no weird fins"; "think small freighter, less of a single seater fighter".
- What he said on seeing stills, each done:
  - Plating (surface `hull`, `MAKE.hull` in `render/SurfaceTex.js`): "too busy .. much larger panels and spaced lines, you fit
    like 4x the panel density" (courses 2 m deep); "panel lines thinner .. too thick, and too dark" (one texel, tone -0.3).
  - Lettering: "closer to the color of the hull, it is too dark" (a shade under the plate); "more circles in the lettering,
    and some curved lines" (each figure at most two straight strokes plus a ring or an arc).
  - "whats with these weird fins?" (the engines' square heat plates: gone). "the nose has a weird extra panel stick up" (the
    stripe is painted on the skin now, not planks).
  - Lights: "subtle lights .. tiny .. some solid some very slow blinking .. chosen intentionally". Steady tiny lamps are in
    the prop (docking ring marks, stern light, hatch lamps, red and green on the engines, status lamps); the blinking ones
    are points on the flying ships (`props/shiplights.js`: beacons on back and belly, a red nose lamp, the power bays' blue).
  - "an exposed piece .. emitting blue light .. a few vertical parallel tubes embedded into the engine side .. like a small
    access hatch": the power bay in each engine block's outboard face.
  - Engines: "look very unfinished .. whole rear unimpressive"; "again no fins, why are there fins sticking up from the
    engines"; "should not flare out, they should feel like an extension of the body but have stuff recessed in them". Each
    engine is an eight-sided block of the hull, plated, hard against the flank; a bay amidships open to the machinery; intake
    slats let into its top; its exhaust a well a metre deep. The transom has a frame, the drive slot, a ringed port between
    two louvre bays, four sockets and the line's name.
  - Underside: "details suggesting hatches for landing gear, and a boarding ramp". Parked: "tall landing gear out, boarding
    ramp lowered, the inside above the ramp can be a solid black opening"; and when it was missing, "the ship ramp is missing
    the dark opening I said I wanted" (the black panel hangs under the stripe and plating now).
- So, for this ship: no fins, no wings, nothing sticking out or flaring; detail let into the body or in the texture; greys
  with a little white. As built: a thick eight-sided slab hull 22 x 8.6 x 4.4 m, a bull nose with the flight deck's glazing
  let into it, the after deck a step higher, a white stripe down her back and belly, courses of plate swept back like
  chevrons, two docking rings and two slatted intakes let into the deck.
- Her drive's light: "need more solid energy .. sorta plasma .. they look too much like exhaust". Each engine well throws a
  beam of plasma (`props/plasma.js`: near-white core, thin blue sheath, knots, two filaments, a clean end). "it feels like it
  is being drawn behind the engine": it is drawn on its box's front faces now and starts at the well's mouth. A flat ribbon
  still comes from the transom's slot (`render/Plume.js`). TRAPS met on his card, both cured: the first plasma shader gave
  `pow()` a negative base and drew a black square at each well; and nothing of the beam may reach its box's walls, or the box
  shows as a square of light.
- The transom's slot was dark from close astern and lit from further off (he noticed): its glow stood 1 cm inside the dark
  housing. Moved 3.5 cm clear.
- Parked: "if the ship is parked shouldn't the engine be dark or darker at least?" ONLY THE ENGINE WELLS are dark on a parked
  ship. The slot and power bays were dimmed too and put back: "I only asked engine, you seem to have darkened other things".
- Her cost: "do all the ship performance fixes, and feel bad for making 3d text, absurd". Lettering built of boxes and rings
  was 16,000 of her 27,000 triangles; he had asked for it in the texture. NEVER BUILD HER LETTERING, MARKINGS OR PANEL DETAIL
  OUT OF GEOMETRY. Her figures are in the `hull` texture; her markings are decals ("do make it support it, stop cutting
  corners"): `ferryDecals()` at the top of `scenery/Starfall.js`, 98 figures, 196 triangles, one draw a ship (hull number on
  each side and the deck, the line's name along each side and across the transom, instruction plates), on the flying ships
  when near and on each parked one. How decals work: `../shared/rendering-and-shaders.md`. Said by him as general, at that
  moment: "I expect decals and textures to be used to keep our models' performance good, if you have been using geometry when
  a decal would have looked the same if not better, you better fix that when we do our next passes". The sweep of every model
  that he pinned then was carried out as rounds 14 and 15.
- NOT YET JUDGED BY HIM (stills were sent on 13 December; no verdict is recorded): the engine blocks and transom, the lights,
  the underside, the parked ship on her gear.

THE PARKED FREIGHTERS (`park()` in `_bay`, `scenery/Starfall.js`). Four, each on her tall gear with her ramp down, 22 m
outside the road's edge, at 54 degrees to the road with nose and ramp toward the road and back toward the cars coming.
- Not behind the stands: "pointless, no one can even see them there, and they are rotated clipping into the wall". "just make
  some room for them next to the stands". Of the open apron on the pit side by the start gate: "why have you not stuck a
  ship in this completely unused open spot?"; "this could fit 2, 3 ships easy.. maybe even at angles and ramp facing toward
  the road".
- "I said ramp toward the road and you angled them away, I want to see the ramp while driving, also I suggested to the right
  of the wall and you put them left of it, you just aren't doing what I said". Then: "why did you place 1 inside a wall .. why
  can't you put all 3 where I told you to?"; "those 3 parked ships can be closer together, why is the left one almost in the
  wall and the right one almost falling off".
- WHERE THEY ARE: "the wall" he meant is the TOWER standing on the pit apron at about z = -165 (not the portal's leg at
  z = -132, which was guessed first). Three stand beyond it on the pit side at z = -197, -224, -251 (track u 98.5, 112, 125.5;
  27 m apart). One more stands at the end of the other row (z = -224).
- THEIR RAMPS ARE VISIBLE FROM THE CAR: he checked. Change nothing there. Any older note that says the ramps are hidden
  behind the barrier, or that the ships need pads or a gap in the barrier, was wrong: it was judged from one hand-placed
  still. To judge what a driver sees, use the game's own driver and chase views along the whole approach.
- When he points at a place in a picture, find that place in the world with the camera before placing anything, and show
  him a still from his own angle.

THE YELLOW FUEL DEPOTS ON THE DECK (`tankd`). "you can get rid of those yellow things .. why are these yellow things littered
all over like garbage anyways? they don't seem intentionally placed or organized at all". Then, of the back wall between the
last pit-side stand and the start gate: "this spot should have yellow things still .. same sizes, like 3 equally spaced,
intentionally placed". So: three there, size 0.6, the same way round, 13 m apart (u 48, 54.5, 61), and no other depot on the
deck. (The old scatter loop still draws its random numbers so that nothing placed after it moved.)

THE STANDS. "just add a forcefield .. they need to be able to see and if I can't see them they are just wasting compute". Each
stand in the bay (`gallery`) is open: tiers, a back wall, five ribs with emitters, and a field of added light over it
(`props/standfield.js`: a rim, a fine honeycomb that fades with distance, a climbing pulse), all stands in one draw. The four
hovering stands (`saucer`) had none ("random stands in the map in other spots that you did not match"): each is under a dome
of the same field (`standDome`).
- The flicker he reported twice at the END of a stand's field was neither the field nor fighting faces: it was the shadow of
  the stand's stepped end on the deck, its teeth crawling as the camera moved. Each end is closed below the tiers by one raked
  cheek wall with a straight top. Seen before and after on his card.

THE COMET (`props/comet.js`). Of the first ones: "just a glowing cone.. like didn't even try". Then: "comets fly in a direction
that does not put their tail behind their momentum, and they look silly .. the tail trailing behind their motion .. only 1
comet at a time and at the edges of the map, not cut through the center". ONE comet, flying nose first with both tails
trailing, along one edge of the circuit 1500 m outside its bounds; the next pass is along the opposite edge the other way. A
small two-lobed nucleus in a coma, a thin blue ion tail and a broad cream dust tail, drawn as one soft volume.

SAID OF ALL MAPS (`../02-owner-rules.md`, Part A; kept there, not repeated here): boost pads and launch runways are light on
the road with nothing built on them (he recalled it on 14 December as "we went over this when reviewing a space map"); a
night map is dark and lit by the lights in it, never by a general ambient level. He has not looked at this circuit for the
night rule: change nothing here for it until he does. All lettering here is the fleet's invented figures.
HEADLAMPS: a night circuit (sky preset `orbit`, `night: true`), so the car's lamp is always on. The switching of lamps by
measured brightness built on 15 December is for day circuits only (the meter is not even drawn at night): nothing changed
here. How lamps work: `../shared/cars-and-driving.md`, Headlamps.

### Open, asked for by the owner
1. THE LATTICE AT DISTANCE. His answer of 14 December to what goes first: "Below-bar leftovers", and Starfall's lattice at
   distance is one of them. The Gravity Lattice (`_lattice`) was made frames of truss bolted face to face (never a lone cube),
   then steel with lamps, then given gussets and a walkway, and it STILL reads as a wire grid at 200 m. NOT STARTED.
2. THE FREIGHT DECK AS AN OPEN AREA. Said of all maps: "none of the maps with big open areas should be forcing ugly roads
   down the middle like this itr defeats the whole point, it should feel like a open area to drive and chose your own path".
   Done for the two ice circuits only. The Freight Deck has NOT been looked at: its layout lays a guide line through the
   stacks (`b.guide`), which is still drawn as lights in the road (the layout's own comment calls it the line through).
   A QUESTION TO PUT TO HIM, with a still of the deck from the seat: do the guide lights go here as they did on the ice,
   or does a deck of stacks and crossing haulers keep a marked line? Change nothing before he answers.
3. THE DISTANCE FLICKER. "stuff in the distance is flickering bad in current builds and did less so in much older builds";
   and his lead: "still seeing that rapid flickering on these distant ships .. seems to have something to do with the shiny
   highlights on the crates". He has not said it is cured. What was done that touches this circuit:
   - container ends of the `freighter` prop: a dark plate stood 10 cm in front of each coloured end and fought it far off;
     it is a collar short of the end now;
   - his freighter takes her far shape at 450 m, flying and parked (her plating stands 4 cm proud);
   - shared, on every circuit: surfaces are drawn rougher with distance (none glossier than 0.72 from 700 m), the depth
     buffer is reversed, and far pixels are resolved against the last frame. Starfall's flicker measure in the 300 m to 1 km
     band fell by about 40 % with the far resolve. How these work: `../shared/rendering-and-shaders.md`.
   - NOT DONE: other models here with parts a few centimetres proud that are seen from far (station, domes, arrays, the
     other ships). WHICH DEPTH BUFFER HIS FIREFOX GETS IS NOT KNOWN (`../shared/firefox.md`).
4. HIS IDEA, NOT BUILT: give far versions a few large decals (the hull number) as cheap detail. It costs one more draw a far
   ship. By the code, a flying freighter's markings are hidden with her near shape, so her far shape carries none.
5. Waiting on him: his verdict on the freighter's last stills (listed above).
6. RINGS AND SPOTS DIMMED TOO MUCH. Said on Solstice on 14 December, of the game as a whole: "I suspect these rings are much
   dimmer then they used to be ..we need to check for other rings and spots we likely dimmed too much". A request to check,
   not a rule that everything be bright (`../02-owner-rules.md`, Part C). Nothing on this circuit has been compared with
   the old game. Its arches and the Zero-G Tube's hoops took the shared change to full strength and nobody looked (the next
   section). The job and its method are in `solstice.md`, Open 8: work from his old and new still pairs.
Nothing new was asked for on this circuit itself on 14 December.

### Changed on 14 December and not yet seen by him on his card
Nothing specific to this circuit. Shared changes of that day that reach it and were NOT looked at here: every arch and pipe
hoop at its colour's full strength and lit on the faces a driver sees; pads on the Zero-G Tube's glass drawn bright like road
pads, with no dark plate under them (a reviewer had taken those pads for sign panels cutting across the tube's rings; a dark
plate was put under them on 13 December and is out again: by the code's own note the plate was what read as a sheet hanging
across the pipe); the three Solar Skip runways as light only; the headlamp's light moved ahead of the car's nose; corner
shading kept 9 m to 18 m from the camera; star dust and the ships' blinking lamps sized by render scale; glow's polygon
offset at 0. The Zero-G Tube keeps the clear glass and the road fill it had (0.09): the tinted field and the lower fill
went to other circuits only.

### Known faults nobody has asked about (found by reviews and by reading the code; the assistant's list, NOT his tasks)
- The ferry parked in the road on the Freight Deck (kit prop `x_shuttle`, the obstacle of kind `shuttle`) is still the white
  station ferry with stub wings and radiators, the design he replaced, built at a tenth of her size. She fills her
  collision circle, on her pads, inside a painted hazard ring with studs and four beacon masts. The freighter's design is
  his. A QUESTION TO PUT TO HIM: should the ship left in the road be his freighter too? Do not touch it before he answers.
- Small fighting faces were found on `x_shuttle`, `x_hauler` and `x_head` in `kits/starfall.js` on 13 December (the crate's
  were cured that day). No later note says these three were: not re-checked.
- The other ships (the container freighters, the show's convoy ships, the capital ships, the hover stands) have not been
  reworked to the standard of his freighter. Nobody asked; and what he said of her is about her.
- The figures' packs are boxy (round 17's verdict after rebuilding the suits).
- The floating depots (`tank`) were cut from 66 scattered to 14 in rows on a fuel main in round 17, on the assistant's
  reading of what he said about the deck's depots. He has not seen it.
- From the one driver's-seat read (13 December, s 0 to 5400 only; not re-read since the rebuilds): the lattice crowding the
  road so the next bend is hard to read (s 4440 to 5160; by the code no cube now stands within 45 m of a road's edge and
  only one in two out to 110 m); the solar arrays under the Sunfields reading as dark slabs and about 600 m reading as empty
  (s 2160 to 2820, 3060 to 3720); a plain dark box face at the Docking Ring's exit (s 1020); the Ring drum's outside as
  dark slabs (s 840 to 960). The second half of the lap and both routes were never read that way.
- The loops' deck underside (review item TrackMesh U5): not done. A lattice barrier the same review named was never found.
- Whether the road's glitter came back on s 1260 to 1920 after a change to `RoadDetail`: never checked.
- The lap test's own driver, racing seven rivals without looking where they are, loses the car weaving on the second lap
  (sample 4471, 222 s): for a person to judge, not a fault of the game. By the numbers of 11 December: 380 m with nothing
  to do after the Zero-G Tube (a construction arm was put beside the road at s 2424 in round 14), and three jumps of one
  kind in a row.
- Shared code tests circuit NAMES to choose a pipe's glass and road fill (`render/TrackMesh.js`, about lines 774 and 918; this
  circuit gets the defaults), and a feature's NAME to choose a launch's sound (`Game._tick`: none of the names is this
  circuit's, so the three Solar Skips launch with the plain boost sound). It is the pattern he rejected. The full list is in
  `../04-engine.md`; not to be changed unasked.
- A QUESTION TO PUT TO HIM, not a task: he said of Frostbite's arch "we overuse circles to jump through". Each Solar Skip
  has hoops in its gap. Whether that remark reaches here has not been asked.
- No animals here. Figures: astronauts and spacers in hardsuits at the cranes and buoys, and the crowds in the stands.
  (16 December, f3: the astronauts and spacers are six of the crowd's kinds, human 0.30, grey 0.14, brute 0.14, robed 0.12,
  machine 0.18, snout 0.12, each in its own suit (`astroB(kind)`, table `SUIT`); slug, bird and cart do not go outside (the
  reasons are in the comment above `SUIT`). One shape per batch holds all six and each copy folds away the others (`sfsuit`,
  `sfsuitspin` on `LIFE`): draws as before. His rule: "when you add people doing things it is forbidden to do humans only".)

### How it is built (where to look)
- Layout `track/layouts/starfall.js` (theme: kit `starfall`, show `convoy`, `gapClear`, `noPiers`). Sky preset `orbit`
  (`night: true`: the car's lamp is always on). Scenery `world/scenery/Starfall.js` (6,200 lines): the props in `starProps()`,
  then one step a district: `_bay`, `_ring`, `_hydro`, `_sunfields`, `_lattice`, `_spindle`, `_reentry`, `_yards`,
  `_everywhere`, `_deep`; everything that flies in `skyLife`; far swaps in `tick`. Kit `world/kits/starfall.js` (crates,
  haulers, the road ferry, drones, spouts, hoops). Show `world/shows/convoy.js` with `props/convoyship.js`.
- Props in their own files: `props/spindle.js` (the Spindle, one tower with running lights), `standfield.js`, `comet.js`,
  `plasma.js`, `shiplights.js`, `decals.js`. `craterRock` lives in `Starfall.js` and is used by the fleet's world too.
- IN SPACE NOTHING STANDS ON ANYTHING, so the float audit cannot judge by ground: `this.space = true`, and `airWhy` says in a
  phrase what each free thing is. Everything placed loose claims its room first (`_claim*`, `_roomFree`, `_fits`): no dome in
  a module, no satellite in an array, lines of approach clear of the road.
- Three kinds of ship, not to be confused: HIS FREIGHTER (`shuttle*`, above); the CONTAINER FREIGHTERS (prop `freighter`: three
  cross 700 m over the circuit, far shape beyond 1400 m; their three posts a side are geometry, because a fine corrugation
  decal was too faint from the road); and the SHOW'S CONVOY (`convoyship.js`: racks of corrugated containers, three engines
  with the game's exhaust; jump shock fronts are soft puffs, never hard rings).
- The flying freighters: `skyLife` makes nine movers on rings of 500 m to 2020 m radius, over or under the whole circuit,
  never through it, scaled 2.2 to 3.8. All nine ships' plasma is one draw and their blinking lamps another (`_fleet`,
  `_fleetPlace`); the far ones are one instanced batch of `shuttlefar`; far off her glow and ribbon are not drawn. The parked
  ones are one batch of `shuttle` whose far version (1,148 triangles) is swapped in copy by copy at 450 m.
- IN THE PROP KIT `s.box(w, h, d, x, y, z)` STANDS ON y, IT IS NOT CENTRED (`beam` is the centred one). Every fin he kept
  finding on the freighter was an upright part written as if centred and standing half its height too high. Check this
  first whenever something seems to stick up.
- THE KIT'S GLOW IS OPAQUE. A pane of it meant as a faint sheen is a black wall (that was the old stands' glazing). Anything meant
  to be seen through is added light in its own material, as the stand field is.
- Hoops, haulers, astronauts, convoy, satellites and dishes are instanced by kind with per-copy culling (`BATCHED`,
  `_batchPlace`). Fuel depots stand in rows on a main (`_depotRow`). A construction arm works beside the road at s 2424 with
  no loose rock under it. Astronauts are life-sized and carry lamps and a lit tether; a `spacer` works at about 60 of the
  course buoys, on the side the traffic comes from.
- KEELS (the station structure under the road) hang square to the road's own frame: hung upright they put a cross-beam
  through the surface on every banked or climbing stretch. None hangs in a jump gap or within 24 m of a lip (the headlamp
  lit one pale in the Sunfields' gaps).
- THE TWO ROUTES (carried from the early engine notes, not re-checked): `b.helix` lets a second road, offset at twice the
  radius, wind round the same axis, and that is The Twin. The Girder was once laid on the wrong side, so that it crossed
  the circuit's road at grade: check its side after any change to the lattice stretch.
- THE FRONT FACE OF EVERY LIP AND LANDING LEANS BACK under the road, and its pale band is a thin line. Square to the driver
  it threw the car's own lamp straight back as a white-hot slab; that was first seen here, at s 3000. It is shared code
  (`sp()` in `render/TrackMesh.js`), so it holds on every circuit.
- The decal sweep here: windows of ring panels, domes and capital ships are decals. The solar arrays' backs and the
  containers' sides were converted too and put back to geometry in round 15, because from the road they read as bare boards.
  His gate for that sweep: "it is important the decal versions are of similar quality to the original, that we don't lose
  too much".
- By design and recorded in `tools/check-known.json`: the convoy crossing the road, and the Docking Ring's road over road.
- The picture on the course screens: `Zero-G Tube@0.0|26,8,40|90,-6,8|58` (`tools/thumbs.json`).
- Cost on his card at the start line, High: 3.30 ms a frame before the freighter, 3.56 with her after the fixes, 3.44 and
  3.35 in rounds 16 and 17 (the last on a busy PC: a quiet re-measure is owed). 482 draw calls after round 15, fewer since.
  Round 9 switched off the shadows that fall on nothing here (the start line went from 1087k to 1020k triangles drawn).
  The frame is bound by draws and state changes, not triangles (`../shared/performance.md`).

### Not verified on his card or in Firefox
- Fixes made with his browser not connected: the transom slot's glow; surfaces rougher with distance; the parked ships' dark
  engine wells; the container ends and the 450 m swap.
- Never looked at by the assistant: the freighter's blinking lights in motion, her belly from below in flight, her look on
  Medium, the ramp's dark opening from below, the parked ship at the end of the far row from above. The parked ships' far
  version was judged magnified only.
- Not seen by him: the construction arm at s 2424, and everything rebuilt in rounds 14 to 17 (suits, asteroids, depots in
  rows, solar frames with depth, the lattice's gussets and walkway, far versions for ring panels, the Spindle, convoy ships
  and astronauts, windows as decals on ring panels, domes and capital ships).
- Everything under the Changed section above. Lap length and jump gaps are from 13 December; the layout file is unchanged
  since 8 December. Low quality was last loaded clean here in round 15.
