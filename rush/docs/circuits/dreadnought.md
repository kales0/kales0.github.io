# Dreadnought Run (id `dreadnought`; world High Orbit, the fleet; a NIGHT circuit, in space)

## Now

Distilled on 15 December 2026 from every note about this circuit in the old log (all read, none left below). The script had
sorted only a few notes here: the rest of what the log says about this circuit sat under shared subjects and in the early
December design notes (`../03-circuits-and-cups.md`), and has been brought in, with what the distillers of the other files
found about it in theirs. Checked against `src/` where a note's truth was in doubt. Edit this in place when the circuit
changes. The raw notes by day are in `../archive/`.
THE OWNER HAS SAID VERY LITTLE ABOUT THIS CIRCUIT SINCE EARLY DECEMBER. Most of what follows is what helpers built and
judged. Do not read any of it as his approval.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Broadside Belt"; names and details have moved since, so confirm with the
owner before leaning on it, then rewrite this paragraph.
- World: High Orbit, the fleet.
- Look: red and gold nebulae, gunmetal, cream and signal red.
- Signature: off a carrier's catapult, down a battleship's gun deck while she fires, once round the outside of her hull,
  out of her bow gun onto a cratered asteroid.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or
dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### The lap (10,099 m; two laps; clockwise; about 94 s a lap for the test driver; fourth round of the Frontier Cup)
The fleet's anchorage: a carrier, a battleship at gunnery practice, and Old Pockmark, an asteroid the miners have been
through. In order, with the district names the game announces in brackets where they differ:
- Grid on the carrier's flight deck. THE CATAPULT: a launch of 170 m off her bow.
- THE GUN DECK: the open area, 80 m of armour plate, 300 m long. Twelve turrets, six a side, stand in it and are the things
  to hit; nothing else is on it. Each fires as the car draws level, so the broadside rolls down the deck with the player in
  it. A line of guide lights runs between them (see Open, 1).
- KEELHAUL: once round the outside of her hull (820 m). CONNING LOOP [The Bridge]: a loop past her tower.
- THE BOW GUN: fired off the end of her, 260 m, across to the rock.
- On Old Pockmark: THE BOREHOLE (440 m of pipe the miners left, boost pads on walls and roof only); CRATER RIM (half way
  round the inside of the crater wall, banked 60 degrees; THE SUMP is the tighter, boosted line in the bottom of the bowl,
  s 4521 to 5334); IMPACT BASIN (50 degrees down the crater wall and up the far side); THE AUGER (the miners' drill shaft,
  still turning: the road goes once round it); Regolith Rollers; EJECTA FIELD (one long bulge to the left; THE FURROW is the
  secret line straight through, 6.5 m wide, no rails, not smooth, s 6802 to 7509).
- ESCAPE VELOCITY: a launch of 200 m off the rock. TRACTOR BEAM: a corkscrew, twice over, inside the beam's rings.
- RECOVERY TURN: all the way round astern of the carrier, then dead level in over her stern six metres up and down on to
  the deck.
Ranging rings hang in the three jump gaps. Jump gaps, for any tool that places a car by distance: s 440 to 611, 3089 to
3360, 7898 to 8100.

### Settled by the owner (each is about THIS circuit unless it says otherwise)
- HIS BRIEF FOR IT (early December; carried, his substance, not his wording; `../03-circuits-and-cups.md`): of the battleship
  circuit it replaced he loved the idea, and did not feel or hear the guns boom: fix that, and improve the course.
- HIS VERDICT ON THE FIRST FRONTIER CUP, all four circuits, in two words as `../03-circuits-and-cups.md` has them: amateur
  hour (the roads had kept the old laps corner for corner). The words are not in the raw log, so they cannot be checked there:
  treat them as carried. What the notes of that round record as coming out of it (carried; the same file): ships in space are
  spaceships, with no funnels, no waterlines and no smoke; nothing is a solid cone, not fire and not exhaust; one slalom a lap
  at most; a redraw is new set pieces, not the old ones in a new order. On this circuit that round made the asteroid round,
  took the loaders and shells off the gun deck, switched off the jets beside the jumps and rebuilt the cannon's sound. The lap
  had been redrawn clockwise just before, with the Auger and the Recovery Turn new.
- FROM HIS PLAY-THROUGH AFTER THAT (early December; carried):
  - THE GUNS ARE SILENT WHILE THE SCORES ARE UP (`Audio.broadside` returns once the flag has fallen). That he asked for
    this suggests he had heard the rebuilt guns; no verdict of his on how they sound and feel is on record.
  - A FORK IS SEEN COMING: 200 m of level road out of the pipe before the Sump leaves, and 200 m more before the road tips
    into the crater.
- THE PICTURE on the course screens was CHOSEN BY HIM from a sheet of six: along the hull at the Keelhaul
  (`Keelhaul@0.05|34,14,50|100,-10,4|55` in `tools/thumbs.json`). The other five, kept as options:
  `Catapult@0.4|18,6,24|80,-20,16|55` (cars in the air through the hoop; the picture before this one),
  `Catapult@0.6|16,5,20|70,-14,14|58`, `Tractor Beam@0.1|30,10,44|90,-8,12|56`, `Gun Deck@0.2|-22,10,34|70,6,6|58`,
  `Conning Loop@0.0|30,10,44|90,-8,16|56`.
- THE FLEET IS THE SAME UNIVERSE AS SOLSTICE'S FORT. Asking for Solstice's rockets to be redesigned he said: "also you can
  review the battleships from our deadnaught map too for some inspiration as this is all in the same universe". And of
  craft in general, 12 December: "don't force the 'not earth' too hard for everything, there can be some similarities - but
  like the fighter jets could be spacey". The fleet's `fighter` is the game's own interceptor design (`world/Interceptor.js`,
  the same builder as Solstice's jet); his direction for that design is kept once, in `../shared/general.md`, the section
  on the interceptor.
- THE FIGHTERS WENT DARK (17 December): "I have trouble seeing the fighters in dreadnaught .. a old screenshot I had shows they
  used to pick up light from the sun". Cause: their skin was bare plate (`surf('metal')`, about 0.75 metal with the fleet's
  props at 0.35), which shows mostly the sky it reflects, and the anchorage's sky light was cut 2.3 to 0.8 on 16 December by
  the night rule. The fleet palette now has `skin: 'paint'` (`world/Interceptor.js`), so the sun lights them; Solstice's jets
  are unchanged. Compared on his card, free camera with the sun behind it: the old fighter nearly black, the new one grey with
  its markings readable.
- OLD POCKMARK'S BORE, FROM OUTSIDE (17 December): "this rock in your screenshot looks like ass, weird lines, triangles all
  over"; "is that rock missing a texture?" Three causes, each shown on his card: (1) its loft faced inwards, so the shadow's
  offset went into the rock and the sunlit outside shadowed itself (shadows off: the triangles and stripes went; a larger
  offset made it worse); turned to face out. (2) It had no grain: `rockMat` is a clone of the land's material, and a clone
  keeps none of its hooks; it is now marked rock (`aSurf`) and given the props' grain. (3) Built in world coordinates 2.5 km
  out, the grain broke into blotchy rectangles; the geometry is now round its own middle. Plus the shared shadow offset
  (render/Graphics.js, below `csm.update`).
- NOT A NIGHT MAP (17 December): "I never said turn off the sun, deadnaught map is not even a night map the sun is right there
  shining on it, it is just in space"; his night rule was against a general glow ("we forced a ambient lighting on everything
  so even the shadows were glowing"), never against the sun. The sun was never changed (3.8). Now: sky `armada` has
  `night: false` and `lamps: true` (headlamps always on: shade in space is black and the start grid is in the stands' shadow;
  `World.night` reads either). The fleet's props are painted (`propLook` metalness 0.35 to 0.05) and the track's shell
  (`shellMetal` 0.6 to 0.12): measured on his card with the sun behind the camera, they were dark grey and take the sun now.
  The battleship's own hull (`hullMat`, 0.55) was painted too and put back: "the deadnaught itself can stay a bit darker, it
  looked cool like that". The flight deck between the stands is in their real shadow at the start (shown by turning shadows
  off live); that is right and was left.
- WHAT HE SAID OF STARFALL'S FREIGHTER IS ABOUT THAT SHIP ONLY (`starfall.md`). This fleet was not reworked to it, and is not
  to be on the strength of those notes.
- SAID OF ALL MAPS (`../02-owner-rules.md`, Part A): boost pads and launch runways are light on the road with nothing built on
  them; a night map is dark and lit by the lights in it, never by a general ambient level. He has not looked at this circuit
  for the night rule: change nothing here for it until he does.
- HEADLAMPS: a night circuit (sky preset `armada`, `night: true`), so the car's lamp is always on. The switching of lamps by
  measured brightness built on 15 December is for day circuits only (the meter is not even drawn at night): nothing changed
  here. How lamps work: `../shared/cars-and-driving.md`, Headlamps.

### Open, asked for by the owner
Nothing was recorded for this circuit on 14 December, and no open fault of his own finding is on record for it. Two things
said of more than one circuit reach it:
1. THE GUN DECK AS AN OPEN AREA. "none of the maps with big open areas should be forcing ugly roads down the middle like this
   itr defeats the whole point, it should feel like a open area to drive and chose your own path". Done for the two ice
   circuits only. The Gun Deck has NOT been looked at: its layout lays a guide line between the turrets (`b.guide`), which is
   still drawn as lights in the road.
   A QUESTION TO PUT TO HIM, with a still of the deck from the seat: do the guide lights go here as they did on the ice,
   or does a deck with twelve turrets to steer between keep a marked line? Change nothing before he answers.
2. RINGS AND SPOTS DIMMED TOO MUCH. Said on Solstice on 14 December, of the game as a whole: "I suspect these rings are much
   dimmer then they used to be ..we need to check for other rings and spots we likely dimmed too much". A request to check,
   not a rule that everything be bright (`../02-owner-rules.md`, Part C). Nothing on this circuit has been compared with
   the old game. Its arches and the Borehole's hoops took the shared change to full strength and nobody looked (the next
   section). The job and its method are in `solstice.md`, Open 8: work from his old and new still pairs.
A question besides, not a task. The first thing his brief asked for was to feel and hear the guns boom. They were rebuilt
in early December and no verdict of his is on record: when he next drives this circuit, ask whether they boom now.

### Changed on 14 December and not yet seen by him on his card
Nothing specific to this circuit. Shared changes of that day that reach it and were NOT looked at here: every arch and pipe
hoop at its colour's full strength and lit on the faces a driver sees; pads on the Borehole's walls and roof drawn bright
like road pads; the three launch runways (Catapult, Bow Gun, Escape Velocity) as light only, at full strength; the
headlamp's light moved ahead of the car's nose; corner shading kept 9 m to 18 m from the camera; the anchorage's dust and
sparks sized by render scale; glow's polygon offset at 0. The Borehole keeps the road fill it had (0.09): the lower fill
went to Solstice and Wake only.

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- THE AUGER END-ON READS AS A RIBBED HOSE (`props/auger.js`): round 17's one thing still below the bar here.
- This circuit's W-list in `issues/r17-review.md` was never touched. That file is in his folder, not in this workspace: what
  is on the list is not verified here.
- Review items G14, F4 and G15 (ids from `issues/dreadnought-gpu.md`, also not in this workspace) were never settled.
- Never triaged for quality or decals: turret, beacon, fighter, frigate, engine, launch, rig, `x_turret`, `borering`, `roadpod`
  and the capital ships' plating. Small decals went on turret, beacon, rig, roadpod and `x_turret` in round 15, judged on
  prop sheets only, never seen close on placed copies. The turret's gunhouse and the engine bells' liner seams were named
  below the bar on 13 December and not named since. The engine seen from behind was named weak on 12 December; the drives
  were rebuilt later that day (seven gimballed chambers in a finned shroud) and no later note judges them from astern.
- THE QUARRY beside the auger's cut (benches, 14 scarps, a face shovel, haul trucks, light towers) is seen from nowhere a
  driver goes (sight lines checked in round 15): no more work was put into it. Its east half is in shadow.
- The rock's top read as one broad smooth surface from the Keelhaul in round 12; crater rims and boulder fields were built on
  it since (`_face`). Not judged again from the Keelhaul's seat.
- The battleship's stern, from the old list of 13 December, not re-checked: parts of the stern plate are flat, and the two
  lower outer drives reach 1.5 m below the keel.
- District names are the parent world's: the Auger, the Impact Basin and the Recovery Turn have none.
- The lap test's own driver, racing seven rivals without looking where they are, loses the car on the second lap at sample
  3310 (185 s), twice; the node race test loses it once in four. For a person to judge, not a fault of the game. By the
  numbers of 11 December: the least turning of any circuit (29 %), and a hard landing after Regolith Rollers (32 m/s, 0.7 s
  of air).
- `Geo._settle` thickens thin parts that lie flush with a neighbour: 94 of 1,939 thin parts on this circuit grow over 25 %,
  up to 2.6 times. A trial mode that moves the part instead grows none (`#settle=0|1|2`, 1 is today). A shared kit matter
  (`world/Geo.js`), measured here; changing the default touches every model on every circuit.
- The fleet (frigates, the battleship, the carrier, the fighters) has not been reworked to the standard of Starfall's
  freighter. Nobody asked.
- A test on a feature's NAME in shared code reaches this circuit (`Game._tick`, read on 15 December; the full list is in
  `../04-engine.md`): a launch whose name matches `/Cannon|Eruption|Bow Gun|Updraft|Catapult/` fires with the cannon's sound,
  a heavy shake, a flash and a long rumble, and any other launch gets the plain boost sound. So the Catapult and the Bow Gun
  boom and Escape Velocity, the third launch here, does not: by its name, not by anyone's decision that is on record. It is
  the pattern he rejected. Not to be changed unasked.
- A QUESTION TO PUT TO HIM, not a task: he said of Frostbite's arch "we overuse circles to jump through". All three jumps
  here have ranging rings in their gaps. Whether that remark reaches here has not been asked.
- No animals here. Figures: the crowds on the deck stands and on the hovering launches (`launch`).

### How it is built (where to look)
- Layout `track/layouts/dreadnought.js` (`rev: 3`; theme: kit `dreadnought`, show `broadside`, `gapClear`, `noPiers`,
  `noSpouts`: no jets beside the jumps). Sky preset `armada` (`night: true`: the car's lamp is always on).
- Scenery `world/scenery/Dreadnought.js`: `DreadnoughtScenery extends BroadsideScenery` (`scenery/Broadside.js`, 2,900 lines,
  now only this circuit's parent: the Outlands circuit it was written for is deleted). The parent's steps: `_carrier`, `_ship`,
  `_guns`, `_rock`, `_mine`, `_belt`, `_beam`, `_fleet`. This circuit adds `_auger`, `_spoilLine`, `_ejecta`, `_regolith`,
  `_face`, `_clearShips`, its own props (`makeProps`) and every engine's exhaust as one draw (`skyLife`). Kit
  `world/kits/dreadnought.js`. Props in their own files: `props/auger.js`, `bridge.js`, `conveyor.js`, `quarry.js`,
  `rockface.js`.
- THE GUNS. The scenery stands the twelve turrets (`Broadside._guns`); the layout puts an obstacle at each; the kit's
  `x_turret` draws the armoured collar and training ring round it. IN `_guns`, `X` IS THE ROAD'S LEFT: the row that stands
  14 m further on is `k < 0`. The stagger was once on the wrong side and the turrets stood 14 m from the things you hit.
  `tools/check-known.json` records the turrets as standing in the road by design.
- THE SHOW (`world/shows/broadside.js`). While a car is on the deck the turrets hold fire (`g.hold`); each fires a fifth of
  a second before the car is level, because its muzzles are 30 m up the deck. The flash is capped by its distance from the
  eye. THE DUST GOES UP AT THE TURRET'S OWN FOOT, NEVER AT THE ROAD: put on the road at the car it was a grey veil over the
  whole frame. Soft puffs only: a ring round a flash reads as a hard pink hoop. Each firing pushes a boom with `big`.
- THE SOUND AND THE BLOW (`Game.js`, booms with `big` inside 260 m): `Audio.broadside` (a crack, a bark, a punch falling
  from 190 Hz, weight under it, the report coming back off the hull twice; built to be heard on small speakers; at most ten
  a second; dry on the effects bus), camera shake, a flash, an impact and a rumble on the pad.
- THE CARRIER is this circuit's own prop and ENDS AT THE CATAPULT (the parent's ran on under the flight with a prow standing
  up into it). Her deck markings are a prop of their own (`deckpaint`: faces, not built-up parts, 5,276 triangles where the
  built-up ones were 15,216; numbers in the fleet's invented figures; no shadow). Air fields across the hangar mouths, lifts,
  catapult coils, arrestor pylons, deck stands, fighters parked on the deck, deck lights that stop where the deck does. Five
  fighters fly a patrol round the anchorage. `fighter` (parked) and `fighterfly` (gear up) are the shared interceptor builder
  (`world/Interceptor.js`, palette `fleet`, turned nose to +z by `flip`), with magenta plumes (`plume: [1.0, 0.3, 0.86]`). A
  change to that builder reaches Solstice.
- THE BATTLESHIP: a lofted hull closed at both ends (it once had no end plates: an open mouth 100 m across at the stern,
  four drives hanging in it), `sternwork` on the stern plate, the `bridge` tower (`props/bridge.js`); the bridge's wall
  plates are `panel` decals and the ports carry `hatch` decals.
- OLD POCKMARK is round (`roundRock`: the top rolls to a waist and an underside on the same grid meets it there; points off
  the land's edge are slid on to it, `out` and `snap` in `world/Terrain.js`). Its ground level under each place is every
  stretch of road weighed by its nearness: taking the nearest stretch alone left a cliff down the middle of the rock. Its land
  is smooth-shaded all over by this world's own choice (it deletes the `LAND_FACET_MIX` define). The scenery cuts it
  (`this.shape`) for the Auger's trench, for an old working under Escape Velocity so the rings' bottoms clear the rock, and
  for the quarry. THE CRATER RIM'S WALL (`_rimWall`) was once built mirrored and crossed the road: check its side after
  touching it.
- On the rock: the Borehole's lining rings and stringers (`borering`); the Auger's road is one turn of `b.helix` in the
  layout, and the auger itself a screw conveyor on the helix's axis, 32 m to the road's right; a spoil conveyor line from the
  Auger's end to past the Ejecta Field (s 6239 to 7487) with a spoil heap; drill sites, light towers, survey masts and haul
  trucks beside the road, and masts and light towers on the right bank's crest at s 6400 to 6950.
- In space: `this.space = true` and `airWhy` say what each free thing is. Belt rocks are moved out of the frigates' hulls and
  plumes after the fleet is placed (`_clearShips`). The Tractor Beam's rings are six emitter drones each, one ring every
  40 m. No road pod hangs in a jump's gap (the headlamp lit one before the Catapult's landing).
- Fork signs fade out between 420 m and 760 m (the `sign` glow animation): in space they were bright squares drifting across
  the planet.
- Cost: the lightest circuit. At the start line on his card, High: 2.3 to 2.9 ms a frame across rounds 13 to 16; 347 draw
  calls after round 15. Round 9 switched off the shadows that fall on nothing (the start line went from 1198k to 1107k
  triangles drawn). The haul truck's far version is hand-made and keeps its grille and load. How a frame is measured:
  `../shared/performance.md`.

### Not verified on his card or in Firefox
- The last notes that come from the owner driving this circuit are from early December (the fork seen coming, the guns
  silent under the scores). Since then the only thing on record from him is choosing its picture on 9 December. As far as
  the notes show he has seen nothing rebuilt here from 12 December on: every prop, the closed stern, the rock's top, the
  quarry, the conveyor, the roadside works, the Tractor Beam's drones.
- The cloud cannot play sound: the guns have never been heard by the assistant. How the Auger, the carrier approach and
  the Recovery Turn feel to a person is not on record.
- The round-13 build was looked at on his card in the Borehole: road mid grey, the headlamp's pool visible. Not looked at
  since the pads and hoops changed on 14 December.
- Everything under the Changed section above. Lap length, route spans and jump gaps are from 13 December; the layout file is
  unchanged since 8 December. Low quality was last loaded clean here in round 14.
