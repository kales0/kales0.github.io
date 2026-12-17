# Jade Rapids (id `rapids`; world Halcyon, inland; a DAY circuit)

## Now

This file says how the circuit stands NOW. It was brought up to date on 15 December 2026 from the old log, the cleanup
reports and the source (`src/` wins over any note). Edit it in place when the circuit changes. First round of the Frontier
Cup. The raw notes by day are in `../archive/`.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Monsoon Falls"; names and details have moved since, so confirm with the
owner before leaning on it, then rewrite this paragraph.
- World: Halcyon, inland.
- Look: the morning after rain: emerald, jade water, teak, coral blossom.
- Signature: the road runs in a river and goes straight up the waterfall; a log flume; a leap off a second falls; a wall ride
  behind a third.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or
dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.
What the code's own header says of the place today (the assistant's words, not his): the same river country, with three
things put right: the road is the river, not a road laid in it; the water is worth looking at; and the Veil is a waterfall
coming off the top of a cliff and landing in the river, not a sheet hanging in the air.

### The lap, in order (9.0 km, 2 laps, anticlockwise, layout `rev` 2; about 84 s a lap for the test driver on 11 December)
THE ROAD IS THE RIVER. Cars drive in water unless a stretch says it is dry (the loop, the twist, the wall behind the falls,
anything in the air). Water lies level, so no bend that is in the river is banked.
1. Driftwood Landing (the grid), then the FLOATING MARKET straight off the line: the open area. The river opens into a
   lagoon eighty metres across; sampans moored wherever they stopped and old river turtles crossing are the obstacles.
2. HERON BEND: the river doubles back, hard left.
3. THE WEIR: a 120 m jump up a six-metre stone dam, against the current.
4. The gorge, south: VEIL WALL (out of the river and sideways along the cliff behind the falling water), LOTUS LOOP, then
   MANGROVE TWIST (a corkscrew, twice round, through the roots).
5. OXBOW: a long right-hander climbing out of the gorge to the foot of the falls.
6. SKYFALL: straight up the face of the falls, in the falls, two cars wide.
7. LOG FLUME: the upper river in a half-pipe on trestles, strips on its walls.
8. CLOUD TARN: a hundred and eighty degrees round a lake on its shore.
9. THE LEAP: off the lip of the falls from a stone aqueduct on arches, about three seconds down to the plunge pool.
10. THE RAPIDS, north for home: the set piece (`shows/spouts.js`: columns of spray go up out of the river either side of
    the road just ahead of the car). Then STEPPING STONES: rollers, and nothing is ever hung over them.
Other routes: THE SHALLOWS (the inside of the tarn, hub deep over white sand, tighter, lily pads all the way) and THE SLUICE
(secret: the old mill race straight on through the rapids where the river goes round; narrow, no banks, and it kicks).
THE VEIL is five falls parted by rock horns, coming off a mountain: three cascades feed a pool on a shelf, the pool goes over
the lip as the Veil, and it lands in a plunge lake that is the river itself made wide. Mist, spray near the camera, a rainbow
seen from the east shore. Macaws fly out over the lake; dragonflies circle its far bank.
Along the lap: a mossed stone weir with lantern stakes down both kerbs (spray breaks along both), sampans moored in the strip
of water by the kerb (here the river IS the road), karst towers, kapok trees, palms, ferns, mangroves, stilt houses, prayer
lines on guyed masts, a pagoda, a mill wheel, river piers and trestles, the lagoon's fishing platforms, junks and markers.
From the flow report of 11 December (`REVIEW.md`; the test driver): the shortest lap and the least eventful by the numbers;
four landings; over a kilometre with nothing named after Stepping Stones and 930 m after The Leap.

### Settled by the owner
- THE BRIEF (early December; recorded then, not quotations): the road must not be asphalt laid in the river. You drive IN the
  water, as you drive on the ice of the lake. Water falls: a curtain of it hanging in the air made no sense. The water itself
  must wow: currents, particles, noise, waterfalls, spouts. Of the first version: the water driven on did not blend with the
  river round it, did not seem to flow the same way, and strips and arrows were hard to see on it. How that was answered
  (one river, one shader, one clock) is in `../03-circuits-and-cups.md`.
- CAR WAKES IN WATER. The mechanism is shared: any circuit given water gets it (`../shared/water-lava-ice.md`, WATER).
  On 15 December he said that car wakes come from Rapids and then that other maps may get water, so it is not Rapids' alone
  (reported: his exact words are in the coordinator's brief and in no file a quotation can be checked against). This is the
  circuit that uses it today. What he asked of the look (recorded in early December, not a quotation): two lines from the
  tyres and a bow V, not a patch the size of the car. The look here, by the code (`game/Wakes.js`): a line of foam from
  each tyre, drawn unbroken from where that water was to where the wheel is; a car standing in the current trails four
  thin lines downstream, a car at speed two; the player's car alone throws a bow V, only when it is really moving through
  the water; spray off each rear wheel; a water sound while the player's wheels are wet. Rivals' lines are as strong as the
  player's. The strengths are what he liked on his own screen at 165 frames a second, and the wake is the same at any frame
  rate: nothing in it is weighed by the frame.
- ANYTHING STANDING IN WATER HAS WHITE ROUND IT: every prop at the waterline gets a foam collar; shores have a surging swash.
  It was built here first. His words, said of a warship's waterline on Solstice and meant for everything in water: "ships
  are not special I want good foam lines on things in general".
- THE LAND: "I see on some maps hills and area read as weirdly geometric with very visible triangles either from how we
  modeled the ground or how we are handling our shading, or other factors.. it could be ok if we were intentionally trying to
  make a sharp rock face but it is weird when it is a rolling hill, how can we improve that? this needs thought behind changes
  and intentionally upgrades". Asked which circuits, he answered "Every circuit". It was first seen and first fixed here. Step
  one is done: gentle land is lit smoothly, cliffs stay faceted on purpose. Step two (outlines, colour, grain) is in since 17
  December; what is left is under Open.
- A CLIFF HAS TO BE THE LAND (recorded, early December): a lofted slab of rock standing in front of the cliff at Skyfall was
  thrown out by him as not believable. The land itself comes up under the climb now.
- PALM FRONDS ARE CUT-OUTS, not built leaflets (leaflets were tried first and replaced), after his words of 13 December for
  every model: "I expect decals and textures to be used to keep our models' performance good, if you have been using geometry
  when a decal would have looked the same if not better, you better fix that when we do our next passes".

### Open, asked for by the owner
1. THE LAND, the rest of his words above (he wants it done with thought, a step at a time; these steps are the assistant's
   breakdown of his request, in the order proposed):
   - DONE 17 December (l1, `../../issues/reports/l1-land.md`, his eyes not yet): outlines (a cell whose true land is off the
     two triangles is drawn as four, its neighbours as fans: crests are curves, not 11-13 m segments); colour (grain, soil and
     rock blended per pixel from the world, not per face: `landGrain` in `render/SurfaceTex.js`); surface (a `grass` surface,
     grain and patches near the road). No draw added; land triangles Rapids 178k -> 242k, Solstice 95k -> 154k. The Deeps
     keeps the old land (`landRefine = false`). The bare patches read grey-olive; his words (16 December): "not reading as soil really to me right now .. I do like the
     grass part of the ground having more texture". Made a warm brown earth, darker where damp (`dirt` in `landGrain`); his eyes not yet.
   - left: the angle at which land turns from smooth to faceted is one guess for every circuit: a circuit may want its own.
   Step one has NOT been seen from the seat on Solstice, Frostbite, Cinder or Starfall. The mechanism (`landShade`) is in
   `../shared/rendering-and-shaders.md`.
2. EVERY OPEN AREA, NO ROAD DOWN THE MIDDLE (his list for every circuit, `../02-owner-rules.md`). The Floating Market is this
   circuit's open area and he has not spoken of it. Today the layout lays a guide line across the lagoon (`b.guide`) and the
   road mesh draws it on open water as a single line of marker lights, one every twelve metres, the colour of a buoy. ASK
   before changing it: the three rows of lights it replaced were taken out by a review, not by him.

### Day headlamps here
Lamps by day go by measured brightness (`../../issues/headlamps-by-brightness.md`; `../shared/cars-and-driving.md`).
Measured on his card on 15 December (Chrome, High), a reading every 40 m round the lap, lamp off: the darkest by day is
0.14, and the lamps switch on under 0.085. So they never light by day here. Not done: a driven lap here with the final
build; anything in Firefox.

### Looked at and left: not faults, or his call
- NOT A FAULT: the grey wash seen over the gorge near 5800 m in review stills was the boost-pad flash. The review tool had
  put the car on a pad.
- HIS CALL: the Veil smears to a white wash at speed. That is motion blur.
- By design in `tools/check-known.json`: one finding on The Sluice.

### Cured since the review lists were written (do not chase; none seen by him)
- Tan rail faces at Skyfall, 4050 m to 4230 m: a rail's inner face is panelled in the road shader now (cap, kick strip,
  joints, posts).
- The flume shell's outside drawn with the water texture: it is a plated trough with hoops.
- The plain stretch at 7300 m to 7440 m: turf and tufts were laid over the plain from 7120 m.
- Sampans and cloths standing on grass 52 m off the road: sampans are moored in the strip of water by the kerb.
- Karst towers reading as bottles, the river `pier` and `trestle` weak, `aqpier`, `x_pier`, `x_sampan`, `prayerline`,
  `linemast`, kapok and `mossrock`: all rebuilt between 12 and 14 December (kapok last, as a branched tree with open
  clusters and a far version built from the same numbers). Nobody has judged them since.
- The float audit's last strip, which kept crashing: clean in eight strips on 13 December.
- The Cloud Tarn's water as white streaks: its pattern was squashed fifty times; clear now.

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- A thin dark needle left of the Skyfall climb near 4110 m to 4150 m (13 December; not looked at again).
- Never judged: the aqueduct arches and piers close up, trestles, the top of the Skyfall.
- `mossrock`'s far version was one of the weakest near and far pairs on 12 December; not judged since its rebuild.
- Owed since early December (the assistant's own, traced to his brief that the water must wow): falling water is still a
  surface, not a volume; splash particles where the river meets its banks (shader foam and the weirs' spray so far).
- From the early December audit, not re-checked: 0.4 m of river water overlaps the road where The Sluice leaves it; The
  Shallows was about a second slower than the road for the test driver.
- The districts and loading labels are the old Monsoon world's, unchanged (`WORLD` in `Rapids.js` spreads `MONSOON`): parts
  new to this lap have no district text.
- The sun's glint on water is capped and fades with distance. That was a guess at a report of flickering blue lights that
  was never reproduced.
- ANIMALS HERE: macaws, dragonflies (they do not glow, and were moved out of the road's space), the river turtles of the
  Floating Market (a rig in `world/Creatures.js`). The base world also has a `fish` prop (a ball and a cone); whether any
  is placed on this lap was not checked. Under the animal rule, assume they all fail until he passes them.

### How it is built (where to look)
- Layout: `track/layouts/rapids.js`. Kit: `world/kits/rapids.js`. Scenery: `world/scenery/Rapids.js`, which extends
  `Monsoon.js` and adds the steps `_reserve` (takes the ground for what is built after the planting), `_banks`, `_weir`,
  `_carry`, `_cliffs`, `_lagoon`, `_closeup`.
- ONE RIVER: the road's water and the scenery's river are one shader with the same numbers (`look.river`: speed 13, and
  the current turns round 150 samples before the Log Flume), the same clock (`_oneClock`), light (`_lightRoad`) and
  coordinates (`riverCoord`). `riverPath` lays the river under dry stretches, loops and jumps. The account is in
  `../03-circuits-and-cups.md`.
- THE VEIL'S MOUNTAIN: `world/VeilMountain.js`. Everything there is laid out in the wall ride's own frame (metres along the
  wall, metres into the rock). The mountain is terrain up to about 40 m from the road; THE LAST FORTY METRES ARE A BUILT
  CLIFF, because the land grid cannot stand that close to a road without leaning through it. The Veil's sheet is torn into
  ropes.
- SKYFALL AND THE LEAP: Skyfall's cliff is the land (`landLift`): the plateau put back round the climb, a chute where the
  river runs, buttresses in three benches. It is done only round the climb, or it buries the road further on. A thin rib of
  rock under the water and boulders down both flanks (`_carry`). The Leap leaves from a stone aqueduct, a trough on arches,
  two tiers where tall, with water in the trough that runs on from the road's. The Log Flume has strips only where there is
  wall (it is open above 100 degrees either side) and its trestles reach the channel.
- WATER: `waterAt` and `waterNear` say where water is; `_contactFoam` cuts every prop at the waterline to make its collar
  (about 14,000 quads, one draw); `shoreMaterial`, `fallMaterial`, `plungeMaterial` in `render/Water.js`; waves cross the Veil
  lake (`render/Swell.js`); spray breaks along both weirs near the camera (`_breakers`). On a river a boost strip has a dark
  mat under it, except a launcher's full-width runway, which is chevrons of light on the water. Wakes: `game/Wakes.js`
  writes them, and they are worked out against the moving water (`tools/wake-shot.mjs`, with `PARK=1` for a parked car).
- SPOUTS (the show): each stands on a vent, a mound of stones with a throat, on what a ray straight down really hits, moved
  along the bank if a prop is there. The spray is a soft ray-marched volume (`world/props/spray.js`).
- LAND LOOK: `world/props/hillskin.js` (a turf skin over the faceted hills, with tufts that are three crossed cut-out
  cards), `cliffskin.js` (bedded cliff faces over the gorge, the Leap's ridge, Skyfall's benches; SOLSTICE'S MESA USES IT TOO,
  so a change here must be looked at there), `plants.js` (the close ferns and palms a driver passes; `_closeup` swaps them in
  near the road), `canopy.js` (boughs, leaf masses and leaf cards for the trees). Gorge walls are faulted at each joint
  with a second rock tone.
- THE LAGOON: `world/props/lagoon.js` (fishing platforms, junks, markers), placed by `_lagoon`. The pagoda has a stone
  footing and is lit on all four sides. Stilt houses are turned so the ground is at the ladder's foot. Logs on land are a
  still `logpile`; no boulder over a flower, no reed in a boat. Side-road piers are the scenery's own masonry pier.
- COST: the heaviest circuit in triangles (about 2.1 M and 520 draws at the start on 13 December; later counts are in
  `../shared/performance.md`). Its cull only re-tests a square of props when the camera has moved enough to change the answer
  (`_lazyCull` in `Monsoon.js`; `#debugcull` checks it against the full cull, `#nolazycull` turns it off): that took script
  from 6.6 ms to 1.3 ms a frame in a back-to-back test. Shadows in the far cascades are cast from far shapes. The cloud
  machine's script timings for this circuit swing widely: compare only back to back. On a loaded machine the short error
  watch fails here: use `errs 90000`. Preparing the circuit: on 8 December `_weir` was its longest single build step left
  (16 to 18 ms; its lofts are inside a closure, so it cannot yield as written). Not re-measured
  (`node tools/prepare-cost.mjs rapids`).
- Menu picture (`tools/thumbs.json`): the Veil from above the cliff. Other shots liked when choosing:
  `The Rapids@0.45|18,8,28|55,-3,5|55` (the spouts going up) and `Floating Market@0.5|16,7,22|40,-4,1`.

### Not verified on his card or in Firefox
Smooth hills from the seat; the wakes on a real screen since their last change; the cures listed above; anything at all in
Firefox. Nothing here was changed on 14 or 15 December apart from shared code (the land's shading, one more pier under a
side road, the day headlamps).
