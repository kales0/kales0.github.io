# Obsidian Deeps (id `deeps`; world Kessra, the highlands)

## Now

How this circuit is now. Edit it in place when the circuit changes; nothing is appended by date. The raw notes by day are in
`../archive/`. It was rebuilt from nothing on 9 December and has had more of the owner's direct notes than any other circuit.
- TWO PARTS HAVE THEIR OWN FILES, split off only for size. Read all three before touching this circuit. THE CINDERBACK (the lava
  turtle in the lake, its rock, its eggs, its show and its roar): `deeps-cinderback.md`. THE BAZAAR (the market and the way in
  to it): `deeps-market.md`.
- How a mechanism works is in `../shared/` (lava, hot rock, lake smoke and the ten lamps: `water-lava-ice.md`; the lava's
  sounds: `ui-hud-audio.md`). This file says where each is used here and what he decided for this place.

### The story of this place (every prop decision stems from it)
As last written, in early December, for the lap that stood here before the rebuild: confirm with the owner before leaning on it,
then rewrite this paragraph WITH HIM. Do not invent one.
- World: Kessra, the highlands.
- Look: dusk: violet slate, rose plaster, green copper, amber windows.
- Signature: off the mesa into a canyon with a town in its walls and a river of fire in the bottom; wall then ceiling; out on
  the updraft.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or
dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.
What has moved under that paragraph since (facts and his words, not a new story):
- WALL THEN CEILING is not in the lap. His brief for the rebuild (recorded, not quoted) said no upside down, no loops, no
  corkscrews, and the layout has none.
- ROSE PLASTER is no longer the town: "all of the buildings .. look more like something from a maritime village than a volcano
  planet .. I want us to have these people using geodes as a construction material .. some geode colors brought in would be good
  to match with the other map". The town is the canyon's own basalt with split geodes (Cinder Crown's five colours) on its roofs
  and in its walls.
- Things he has said of this place that a prop decision can be tested against: "this is a hot planet"; "the theme of the map is
  not wind"; the floodlights are "physical props as if the race organizers installed spotlights"; of a bridge that fell down on
  every lap, "it makes no sense for it to crumble on every lap".
- The rebuild brief (recorded, not quoted): a canyon far more bendy; three branching paths of DIFFERENT lengths that come back
  together, as if the canyon branched and roads were built through it; a cramped market with a fast way over its roofs
  (`deeps-market.md`); colourful, alien, not goofy; lava falls; more WOW, things that happen as you come; jumps loved, over lava
  above all; a jump with three landings side by side. After the first pass: "make it a very complete level, don't hold back".
  Later: "review the [map] for visual issues, or boring or incomplete parts and just have at it, be creative, change anything
  you think would improve it .. go nuts - make a plan then do it".
- The code's header (the assistant's wording, NOT his): a town in a slot canyon on a planet of fire, down here for the shade.

### The lap (12.53 km by `tools/flex.mjs` on 15 December; two laps a race; clockwise; `track/layouts/deeps.js`, `rev: 3`)
The layout's FEATURES, in order. The grid (the line is 180 m before the edge). THE DROP (over the edge at 60 degrees, about 200
m down, between THE KINGS: two heads 84 m tall; the show opens their eyes and lets fire go from their mouths). KINGS' GATE.
SPITFIRE COILS (a slot: ten banked bends one out of the other; the sixth is THE LONG WALL). THE BLOWHOLE (a 200 m jump over the
fire). THE WEAVE. Then three roads part (mark `triA`): this one is THE GORGE, over the CINDER STEPS (rollers) and THE CAULDRON
(a 170 m jump over the lake where all three cross); they are one again at `triB`. THE FIREFALL (a 105 degree right-hander under
an overhang of rock, a fall of fire coming off its lip beside you all the way round). The road widens for 375 m into THE BAZAAR
(the market: 160 m wide, 760 m long). SMELTER'S ELBOW (the furnace is tapped down the wall ahead: the pour) and KILN ROLLERS.
THE GREAT WHEEL (a 270 m jump through a wheel standing across the road, down on to three landings side by side). THE SIDEWINDER.
THE CINDERBACK (a straight with the lake open on both sides). THE UPDRAFT (a 68 degree ramp and a 160 m gap up on to the mesa).
HOMEWARD BEND, and the line.
- THE HUD SHOWS DISTRICT NAMES, a different list (`WORLD.districts` in `world/scenery/Deeps.js`): Rimrock, Kings' Gate, Spitfire
  Coils, The Trident, The Firefall, The Bazaar, Kiln Row, The Great Wheel, The Braids, The Updraft. The Trident and The Braids
  are districts (the stretches where three roads run), not features. A name stays up until the next one, so the Coils' is still
  on screen at the Blowhole, a kilometre and a half on: that once sent a fault hunt to the wrong place.
- GONE, though old notes name them: Rimrock Sweep; Broken Span (the Great Wheel stands there); the Wyrm and The Wyrm's Reach
  (the Cinderback; the feature's TYPE is still `wyrm`); the long Braids of 9 December; fifteen bends in the Coils (ten).
- Also here: the volcano on the island the Trident's roads part round; the Cinderback's nest; up to seven far volcanoes in
  eruption on the horizon (prop `volcano`, `this.craters`; ash, fountain and glow in `skyLife`).

### The side roads (five; `routes()` in the layout)
- THE HIGH ROAD (left at `triA`, 18 m wide): round the outside, up on to the rim, back over everything by a 190 m leap. Longest;
  strips all the way.
- THE CUT (right at `triA`, 14 m wide): all but straight, across the lake on THE CAUSEWAY under both the others; no rails there.
  Shortest.
- THE WHORL (left, high) and THE UNDERTOW (right, low, 13 m wide) begin IN THE AIR at the Great Wheel: the ramp is as wide as
  all three landings (42 m), in flight the circuit narrows to its own (mark `deckA`), and a car outside that is on the road it
  is over. One road again at `deckB`.
- THE ROOFTOPS (8.6 m wide; `hidden: true`, `kind: 'roof'`): the only straight line through the market and the only strips in it
  (four). `deeps-market.md`.
- TIMES are the simulator's test driver's, never a person's: the Cut quicker than the Gorge by about 1.6 s, the High Road about
  0.8 s slower unless every strip is taken (9 December, before more strips went on); the roofs 6.2 s against 12.3 s by the
  streets. The Whorl and the Undertow have not been timed since they were shortened. The roads' lengths: notes and layout
  comments disagree; not measured.

### Settled by the owner (his words; about THIS circuit; in lap order)
THE START
- "maybe the race could start closer to the drop, I'd like to cross the starting line and drop down to the canyon almost
  immediately": `LINE = 180` in the layout; the grid is on the straight to the edge.
- "the starting line looks boring redo the gate, stands everything .. make it much more awesome and in theme": THE FORGE GATE
  (`gantry`: basalt columns with fire in the joints, a split geode hanging from the crown, the chequer in black glass and fire);
  `forgestand` (basalt tiers under shards of obsidian; also at the Updraft's landing); `cinderpost` and `crystalpost` down both
  sides of the grid; a channel of lava each side from 200 m before the line to the lip. All in `_rim`.
- "you must make fire look like fire, small embers, smoke, flickering, particles, you cannot just do a cone": a bowl holds a bed
  of coals; the scenery records each (`_fireAt`, `this.fires`) and the show burns them within 340 m of the eye.
- "why are there vents behind the stands when I said I wanted lava erupting from.. the lava, the stands are on ground": the six
  spatter cones behind the stands are gone. LAVA ERUPTS ONLY OUT OF LAVA: every eruption is out of the lake (the show asks
  `land.heightAt` for lake and `roadNear` for no road), the Blowhole's, the Cauldron's, the volcano's crater or the
  Cinderback's.
- THE DROP is kept: he loved it (carried, not quoted).

SPITFIRE COILS
- What he wanted: "there is a overuse of rocks from fire launching as I near .. the effect happens like 8 times in a row, can it
  looks more natural.. like there is rocks launching in every direction, some are going over the track some to the sides.. also
  vary the sizes more.. also I need the height of the fire plums varied a big, bring them closer together, then add some other
  visually interesting things in the part.. the bends are too far apart during that section too.. and the track too wide.. I
  imagined it would feel more claustraphopic.. the walls looming over.. narrow track, bends in the track, fast moving". "could
  the banks be more extreme too? closer to sideways, they felt like slight banks".
- As built: the road is 16 m wide there (`hw: 8`; 26 elsewhere), ten bends with no straight between but 18 m after the Long
  Wall, banked 50 to 68 degrees, nothing tighter than R150; marks `ribA`, `ribB` round the 100 degree bend and `coilEnd`.
- THE LONG WALL: "can we get rid of the bend in the middle .. and just keep riding the wall there continuous, then continue the
  bends .. so the car will stay banked to the right for longer, riding the left wall"; "add some more boosts to this part". One
  right bend of 135 degrees, 616 m, one bank (68 degrees); four strips along it and one in each of the two bends after.
- ONE ROLL FROM BANK TO BANK: "it feels like I bank one way .. then level off straight, then bank another .. make the transition
  from 1 bank to another much more gradual over the distance so there is no level off point .. keep the same track distances and
  curves". The road is where it was; only its roll is rewritten (the block after the bends in the layout).
- THE VENTS: "you moved the fire generators with rocks to outside the bend, this means I cannot see them when racing, my car
  turns away so they are 'under' the track as I drive by, they should have been on the inside of the bends" (`inside` in
  `_plan`). They are explosions out of the river: "should be coming out of the lava, like it is lava explosions, I want deep
  rumbly explosions, fire, rocks, and other debris .. they are currently like a amusement park fountain which is not the mood,
  should feel more environmental". Each vent goes off on its own clock; rocks go any way round the compass and never through or
  down on to a road (`lob`).
- In the slot (`_coils`): crystal at the kerb and out of the walls (`crystal_0`, `crystal_1`), bridges of rock (`rockarch`),
  brows of rock over the road (`overhang`: land cannot overhang, a prop can), giant ribs round the 100 degree bend (`ribpair`),
  cracks in the walls the show lights (`fissure`).

THE BLOWHOLE
- "has maybe 1 or 2 too many bends at the end, can we remove the last bit, add a boost and a jump over a explosion of fire and
  rocks"; "there needs to be explosions fire, a multi-step explosion, sound, more impressive, way more"; "the gap jumped here
  always felt a bit too short, could the jump start a little earlier .. and end a bit later .. more air .. lots of fire .. take
  some freedom"; and of throats built up as tall as the flight: "this was supposed to be explosions and fire launching out of
  the lava but you raised the rock up to track height which makes it not look like a big gap we are jumping over, kinda defeats
  the purpose".
- As built: 200 m off a 14 degree ramp at 116 m/s, about 2 s in the air (1.8 by the layout's sums, 2.07 by the simulator). Three
  rows of three throats down the flight (`this.blow.rows`), squat cones 3 to 5 m high on the floor of the slot, 40 m under the
  cars. Everything comes UP out of the lava (`jet`): cracks coming up to the lip, the blast, blasts running ahead under the
  flight, three arches of lava the car flies under, a gate at the landing, rocks. All timed to `B.Tf` (`st.blow` in the show).

THE TRIDENT AND THE CAULDRON
- Of the fork's sign: "I do not like this having poles in the middle of the road". Roads that leave the circuit at one place
  share ONE gantry with its legs outside all of them (`Extras.forksStep`). (He found poles in a road again on 14 December, in
  the market: Open 7.)
- "this split is missing boosts for the start of the middle and right tracks": two strips on the Gorge road after `triA` (right
  and middle: a left one sent the test's left-lane car off after the Cinder Steps), two on the Cut's second straight. "some
  spots on the map have boosts overlapping": `apart(b)` in the layout drops a strip that would lie on one already there.
- Of the three ways after they cross: "it slows down the action too much, could we have a lot more boost pads on the routes
  after the jump .. and more big explosions". More strips on all three; THE CAULDRON goes off as a camera comes within 300 m
  (`st.cau`: nine eruptions in 3.5 s round the crossing).
- FORKS COME ALONGSIDE, THEN TAPER: "the roads here do an abrupt taper .. coming in at angles just continued into 1 track,
  instead of going parallel and THEN tapering". Every route ends `b.exit(14, 130)`. (Said of this circuit.) And of rail stubs
  where the braids merge, "an artifact of the railing": `TrackMesh` stands a handover rail only where a neighbouring row is shut
  on that side (shared code).
- THE VOLCANO: "could this large rock in the middle that the track go around have a lava-y volcanic crater on the top and be
  oozing lava down all sides". `_volcano` finds the island, sets a crater on it and sends ten flows downhill to the lake; the
  show keeps it spitting and smoking (`S.volcano`). "lava flows are clipping into the rock": the flows are laid on the highest
  TRIANGLE of the land as drawn under each vertex, not on the smoothed heights. His x-ray complaint about it is Open 1.
- THE OUTCROP: "it is weird this is the only rock outcropping .. maybe add 1 here too .. without as much glow"; then "you never
  added the rock outcropping here I asked for" (the first was put on the wrong wall). `_outcrop`: a buttress of six courses on
  the wall over the HIGH ROAD along the Cauldron's lake, beginning 7 m over the road, 160 m long, a dull red under its lowest
  ledges. Lesson: find the place he circled, with the camera, before building.

ERUPTIONS, EVERYWHERE IN THE CANYON
- "the explosions thematically should resemble the volcano erupting material, rocks, etc"; "design like 2 or 3 dif erupting
  effects so it is less repetitive in game, vary their rotation and size and height"; of waves and splashes first made as
  meshes: "look terrible .. stretching inverse cones .. 'waves' as geometric clipping through the ground and the lava lake
  surface looked generally still, can you model the lava lake to have more movement to it, more liquidly .. a geometric cone is
  not acceptable".
- So NOTHING OF AN ERUPTION IS A MESH (`erupt`, `erupting` in `shows/deeps.js`; Cinder's crater uses the same two): four kinds
  chosen at random (fountain, fissure, burst, geyser), each with its own size, height, turn and lean. Thrown by the Cauldron,
  the Blowhole, the volcano, the lake round the Great Wheel's feet, and the Cinderback.
- "and could we have big lava splashes and waves?": a splash is an eruption the lake throws of itself, about once a second,
  somewhere ahead of the car and off to one side, where there is lake and no road near (`bigSplash`, clock `burp`), as high as
  the road is above the lake and more, because nothing lower than the kerb is seen from a car. A wave is rings of light running
  out over the surface (`wave`, at every fall's foot).
- "when lava explodes upward in the map I am seeing blue flashes": nothing in this show uses the blue-white `FLASH` row; a burst
  lights with `CORE`, white-yellow to red.
- Bursts were cut off as rectangles: "they often get cut off on edges making visible hard rectangles"; of a fix that faded them
  sooner, "so they would look smaller, why not just use a bigger quad?". The square is bigger and the cloud the same size
  (`ShowTools.js`, every circuit).

LAVA IS ONE SUBSTANCE (the mechanism: `../shared/water-lava-ice.md`, Lava)
- "lava is not water". One module (`render/Lava.js`), one reddish palette (`LAVA`; dim lava is red, never brown). Thick: "it has
  no thickness, lava is gloopy .. this is paper thin". It flows DOWN: "it is not flowing down .. the lava parts phase in and out
  of existence" (the ropes and gaps travel with the flow, `adv: 1`).
- Rock at its edges glows: "rocks boulders etc touching lava on the edges as terrain should 1- be more reddish .. red hot ..
  with emissive light"; "those rocks look too dark from many angles"; "more larger and bigger clusters of rocks, more boulders,
  big rocks" (`emberrock`, `emberboulder`, `hangember`, `lavamouth`, material `ember`; three boulders round the foot of every
  fall).
- Falls and chutes, as he settled them: "all these lava chutes look too thin and the lava coming down is too thin .. lava is
  gloppy and thick"; "the lava on the chute does not match the lava pouring down .. we did better on the lava waterfall where it
  is more continuous"; "chute lava is clipping through the edge not flowing over it"; "building inside this chute"
  (`this.chutes`; `_settle` takes out any house, hall, tower, awning, geode or light rig built in one). NOTE: the wall falls
  have been REMADE since without chutes (see the next section).
- THE LAKE moves, as he asked (`render/Ground.js`, `LAVA_FRAG`, shared with Cinder). ITS PATTERN IS HIS CALL. Smoke lies on it
  in four sheets at 1.6, 3.4, 5.4 and 7.5 m (`mistMaterial`, made in `_fire`).

THE FIREFALL (`_firefall`)
- A SOURCE: "I cannot see where it is coming from, should it not be pouring down the top too, it kinda appears from nowhere".
  Five flows from the cliff top over the brow to the lip, each out of a `lavamouth`, one body with the fall.
- ONE BODY, WITH THICKNESS: "it is floating over the rock .. it has no thickness, lava is gloopy .. this is paper thin .. a
  perfectly flat edge where the smaller lava falls come down .. needs some glowing rocks at the edges .. more continuous
  visually and have better texturing .. it looks all disconnected"; "the upper part is better but why is the lava coming down as
  falls different still?".
- THE CLIFF IS THE CANYON'S OWN WALL: "there is still a open gap between the lava and the rock, you need to fill this in with
  more rock or something and make it look good - also what is with this hard line on the wall, this terrain is not cohesive with
  the map". It leans back until it is inside the land, has no top edge, takes the land's colour (`landColour` in `Terrain.js`:
  KEEP THE TWO ALIKE) and runs back into the canyon wall at both ends.
- THE ROOF IS ROCK: "the roof above the cars when going past the lavafall looks too artificial, can it look more like it is
  natural rock?"; "it likely needs the edge the lava flows down to be a bit less perfectly straight/curved too". The lip wanders
  and has teeth; the underside is broken ground, never under about 8 m over the road, hung with `hangrock` and `hangember` and
  lit from the fire below.

THE WAY IN AND THE BAZAAR: everything he settled there (the early widening, the streets, the ramp that is a roof, no follow
line, the shop in the road, the trucks, rugs, the big sign and the shop signs, the ships, the roof's boost pads) is in
`deeps-market.md`.

THE GREAT WHEEL (`_span`; `st.wheel` in the show)
- Why it is here: "it happens before the cars even arrive .. a crumbling bridge is not a good enough wow moment .. it makes no
  sense for it to crumble on every lap"; "be super creative, make something better, and ideally something that uses vertical
  space well so I can see it from per person view while driving". A wheel 140 m across at its rim (`R: 70`), eighteen buckets,
  standing ACROSS the road; the jump goes through its upper half. It runs all the time: nothing depends on the lap.
- "this wheel is kinda boring and the pillars are the older style .. redo the pillars, make the wheel cooler. if it is moving
  lava then I need to see lava pouring into it and down the walls, and just more going on": towers are `basaltpier` with a
  `firebowl` on each; fangs of crystal, lamps in the five geode colours, heaped buckets; four falls out of the walls either side
  into the lake.
- "lava wheel should have lava pouring onto it but it does not still": an aqueduct out of each wall in the wheel's own plane
  (prop `chute`), its lip over the upper quarter of the rim; the lava goes off the end on to the buckets (`wheelPours`).

THE LAST THIRD
- "the last 1/3 of the map is kinda boring, pretty much anything after the [ring] jump .. could we shorten that by reshaping the
  map, and add some impressive stuff? I also didn't see the Wyrm anywhere .. the part where we do a jump and there is 3 possible
  landings .. it is too short a jump not enough air time and I just barely get to see the ground before hitting it .. then
  driving parts after landing are a bit too big with no interesting driving .. can be a bit smaller".
- So: the jump is 270 m and comes DOWN (the landings are twenty-odd metres below the lip, in view from the top of the flight);
  the braids are short (a left and a hard right, narrow, banked over); then the Cinderback's straight, two banked bends, the
  Updraft, and one 120 degree right-hander home (the old lap ran 1.1 km more round the mesa).

THE MESA AND THE SURFACE (`_mesa`, `_rim`, `_out`)
- NO BALLOONS: "I don't like there being balloons outside on the surface .. this is a hot planet, a hot balloon would have
  terrible lift .. make the surface way cooler, lots more stuff". The scenery refuses the base world's `balloon`. In their
  place: stacks of rock (`hoodoo`), `geodegiant`, `monolith` alone and in rings, house-sized crystal, cracks of fire, and THE
  OLD ONE: eleven pairs of ribs over the road where it comes down from the Updraft.
- THE SKULL IS GONE: "this weird head on the side of the road we cannot even clearly see while driving, get rid of it". The ribs
  stay.
- NOT WIND: "these spinning things are silly the theme of the map is not wind do something cooler". `whirligig` here is a GEODE
  ORRERY (a stele with a split geode and five shards of crystal going round it).
- "houses on the surface .. no crystal / geode details .. market stalls placed at random on surface feels odd": every `adobe`
  has a `geodecrown` on its roof; the strewn stalls are seven huddles of three or four round a lamp.

THE TOWN IN THE WALLS (the base world's houses, `Narrows.js`; hooks `this.wash`, `_houseExtra`, `_seatHouse`)
- GEODE MASONRY, after his words on the buildings (in the story, above): a `geodecrown` on every cliff roof and the market's
  roofs, a `geodeeye` (a cut geode) in house and hall fronts, walls in the canyon's `BASALT`.
- GEODES GIVE LIGHT: "if they have a crystal on the roof it should be emitting some light"; then "are we doing glowing lights
  only when near or something?". Every `geodecrown` is a lamp (`_crystalLights`); the six nearest within 260 m light the land
  and the props at 0.55, each faded as it becomes the seventh so none is seen to come on.
- HOUSES SEATED IN THE ROCK: "audit for poorly placed props like buildings almost entirely inside rock and barely visible,
  reposition them"; "still seeing buildings here and there stuck in walls too far, we need a full review"; "overlapping
  structures here clipped into each other". `_seatHouse` tests every house where it will stand and moves it out a metre at a
  time until its walls are in the open (no house if 9 m is not enough) and clear of every house already seated; `_settle` takes
  out what a later rock has buried. Measure with `tools/bury-audit.mjs deeps`.
- THE CLIFF TOWN'S HOUSES: "Rebuild to the bar" (same positions, sizes and street width). `cliffhouse` and `adobe` are weathered
  (`weatherBake`, `wallwear`); `cliffhall` and `clifftower` are NOT (Open 8).
- AWNINGS AND DISHES: "curtains that are flush to the building .. waving in the wind so they keep clipping into the building and
  disappearing" (the `awning`'s pole stands 0.45 m off the wall and the cloth is blown outward only: base world, so every
  circuit that uses that town). "as they turn they disappear and reappear" (the dish's bowl has a back, a rim and an inside).
  Where awnings are PLACED is Open 6.

CLOTH ACROSS THE CANYON (`_strings`, `_stringLine`, `_highlines`; props `pennant_0` to `_2`, `ribbon_0`, `ribbon_1`, `cord`)
- "the flags / ribbons hanging across the canyon are too boring, not layered enough, and no moving from wind .. poligonal
  colorful patterns like indigenous triangularly colorful textile patterns .. more long ribbons, layers, depth to them, and wind
  interactions, since this is a tunnel assume the wind takes on the general direction of the tunnel relative to where the cloth
  is located". "I'd also like more flag lines criss crossing using the verticality of the map".
- "flags are below the track here they should never go below track .. hang flags generally high up and at angles crisscrossing
  the canyon"; "flags kinda low here". A line that would pass with a road above it, or less than 20 m under it, is lifted 12 m
  at a time until clear; no string runs square across.

LIGHT AND AIR
- THE ORGANISERS' LIGHTS (`_floods`; props `floodrig`, `floodhead`, `floodyoke`): "we could have some additional spotlights in
  the canyon .. casting diagonal light illuminating some of the track and opposing walls .. see the soft lightbeams in the air
  .. physical props as if the race organizers installed spotlights". Then: "be careful those spotlights are positioned to not go
  through lava .. best in the larger more open parts .. a bit more warm toned"; "I see spotlights right on top of each other and
  clipping into each other"; "I imagined it would open to a wider cone, and just be 1 per spot"; "at a poor angle to the track
  so it is not clearly all hitting the track"; "soften the spotlights a bit"; "it is cutting off on the track .. not round as
  expected".
- So: ONE lamp a rig and one beam, 26 m across where it lands, no hard end; only where the canyon is 120 m wall to wall or more,
  never in the Coils, the market, the Firefall, the Wheel or the Cinderback's reach; no beam within reach of a fall (`clear`,
  against `fallFeet`); amber and a redder amber, no blue; aimed at the road's centre 30 to 45 m on, none looking down at less
  than 28 degrees; the pool on the road laid on the surface sample by sample. The four nearest light the land and the props.
- HAZE: "some smokey fog at the far distance, just subtle kinda not solid" (`theme.haze` in the layout, density 0.00055: a tenth
  gone at 600 m, half at a kilometre and a half; `../shared/sky-clouds-weather.md`).
- PIERS: "Add all 23". Done (`through` in `world/Extras.js`).

SOUND, WHERE IT IS USED (the mechanism and his words on it: `../shared/ui-hud-audio.md`)
- Every burst in `shows/deeps.js` pushes `{ erupt: size }` and every rock or fountain that lands back in lava `{ splash: size }`
  (`st.backs`). From the grid no lava is heard (`tools/lava-heard.mjs deeps 0 16` gave 0). Only he has HEARD any of it.

HIS CALL ONLY, untouched: the shaft walls of the Drop (about 240 m to 420 m), the lava lake's pattern and the glow beside 1980 m
to 2460 m, the town street's width.

### Remade after his last words here (helpers' rounds, 12 to 14 December): his verdict is not recorded
Done from reviewers' findings on his card, not at his word. If he objects to one, it is that thing to change, not a rule.
- THE FALLS DOWN THE WALLS HAVE NO CHUTES NOW. `_wallFall` runs each fall down the wall's own face, ledge by ledge, as Cinder's
  are built (`lavaCascade` in `world/LavaRun.js`; drawn by `_wallFallsDraw`, mesh `falling fire`). The chutes whose look he
  settled are gone from them; prop `chute` and the heaped fall `_fall` remain only at the Great Wheel's two aqueducts (and
  `_fall` at the Kings' mouths). `this.chutes` still records where each fall is, for `_settle` and the cloth.
- THE WORKS ON THE WALLS (`_works`, `world/props/wallworks.js`): heat mains (`wallpipe`, `pipeclamp`, `pipevalve`), cableways
  (`cablestation`, `gondola`), lamp lines (`cablelamp`) and hoists in five stretches a review found empty. The mains are the
  pipes he then called much too small: Open 5.
- THE MARKET'S FRONTS (`deeps-market.md`), and the windows of every cliff house, tower, hall and adobe as decals with frames.
- THE CLIFF TOWN: `cliffhouse` rebuilt (battered walls, buttresses, stepped parapets, terrace, gallery, lanterns); basalt in the
  walls with courses and lime-wash bands; its own material `lamplit` (baked lamp light, so the walls read by their own lamps
  from across the canyon); `overhang` and `hangrock` in `lakelit`.
- Rebuilt props: the far `volcano`, `slab`, `cord`, `firebowl`, the windsock, crystals as spars (`sparGeo`), `ribpair`,
  `hoodoo`, `rockarch`, `fissure`, `sled`, `titanegg`, the monolith as a shrine stone with a seam (`world/props/monoseam.js`),
  gliders as sailplanes (nine, one `gliderset`, the base world's), lakeside boulders as sawn geodes, the deck over the Drop on
  raked piers.
- THE GREAT WHEEL'S bright column seen face-on was its lava channel edge-on: the channel is an iron trough with crusted lava and
  the pours are ropier. Its face-on brightness is his to judge.

### Open, asked for by the owner (14 December unless said; the leads are the assistant's)
1. to 4. and 8.: BUILT on 15 December (volcano, rugs, the market's floor, the Firefall's seam, the cliff halls and towers): see
   "Changed on 15 December" below.
5. to 7. (pipes, awnings, poles): BUILT 16 December, seen on his card as stills by the helpers (d4, d6); his eyes not yet.
   - MAINS (`_mains`, `props/wallworks.js`): 14 runs, 2401 m, along both walls of every stretch, sounded at five heights (8-24 m)
     and 48 m past each stretch; parts at `MAINS.K` 1.35 (the live main 3.1 m across, the old pipes 0.7 m). A run begins at a
     boiler house on a battered plinth or comes out of the rock through collars (`pipestart`), and ends into the rock; supports
     let into the rock; valves, expansion loops. No part in the rock (every vertex tested on his card). EACH RUN IS ONE PROP
     (`_bakeMains`, `mainsline_<run>_<k>`): 1 to 6 draws a frame from the seats (16 to 35 as separate parts); compact vertices
     (33 bytes) and CPU copies freed after upload (`#keepgeo` keeps them: every audit tool passes it), so the heap is as before
     (229 vs 230 MB). The clamp lamps burn steady (they joined the world's light bake). `tools/mains-probe.mjs`.
   - AWNINGS: a real canvas awning (`awningBuild`, Narrows.js; sizes in `AWNING`): iron rail let into the wall, three arms and
     a front bar at about 32 degrees, two tie rods, striped canvas sewn from six widths with a sag and a scalloped valance that
     alone blows (`awn:<bar foot>`). One size, never stretched. Each build declares its own (`AWNING_BAYS`, keyed by build name,
     `_b` mirrored): a house one over each upper window, a hall two on the colonnade beam's foot in the window bays without
     lantern or door, a tower one over the first landing's door. 328 hung, 0 clipping, 0 hanging from nothing
     (`tools/awning-audit.mjs deeps`). About 100 k triangles in all; no draw added.
   - POLES: the masts of unstrung cloth lines removed; `tools/pole-audit.mjs deeps` lists none in the road (14 wall pilasters
     and terrace posts 0.5-0.7 m off the walls, by design).
   His words on each, kept below.
5. CANYON PIPES: "much too small, this is a big tall canyon and I am driving fast, they could be way larger and more important
   looking, given real space .. also they are clipping into the rock and poorly placed". Props `wallpipe`, `pipeclamp`,
   `pipevalve`, placed by `_works` (`K = 2`: 70 cm a pipe) at 3480 to 4060, 5000 to 5660, 6120 to 6300, 7140 to 7380 and 10380
   to 10740 m. His still is at 7168 m: a thin pair running down the wall, broken where the rock swallows it.
6. AWNINGS: "placed like shit, clipped into columns here and curtains here" (one through a pier, one through hung cloth). The
   base world hangs an `awning` on half the cliff houses at ONE fixed offset for each kind of house (`Narrows.js`, `_terraces`).
   Lead, by reading only: those offsets are older than the rebuilt `cliffhouse` (buttresses, gallery) and nothing asks what
   already hangs on the house.
7. POLES IN THE ROAD in the market near 6728 m: "just random poles in the middle of the road here wtf". A lead found by reading
   the code (the masts of two lines of cloth where street D runs into street B): `deeps-market.md`, Open 3.
9. THE BROWSER CLOSING in the free camera here, twice, in Firefox: the first in the market "looking at some pipes along the
   wall"; then "crashed again same map, while free roaming camera.. dif spot, we will need to try to understand what could cause
   firefox to crash ... and if it can be logged somehow". Not new: "no I had the game crash in the past infrequently it is not
   new". Measured in Chrome: flying over the whole circuit uploads every geometry (504 to 2177, 114 MB in all) and then the
   count, heap and nodes level off: not a leak that shows there. CAUSE NOT KNOWN. Waiting for the line the game shows after a
   cut-off session (`Game._blackBox`) and the top entry of his about:crashes page. Read `../shared/firefox.md` first.

### Changed on 15 December and not yet seen by him (looked at on his card in Chrome by the helpers, as stills)
- THE VOLCANO IS SOLID. His "I have xray vision up through it" was the crater's rock wound facing DOWN: it is drawn from its
  front only, so from outside its near half was never drawn and the pool showed through (what looked like a crater from above
  was the inside of its far half; the earlier note that the rock was two-sided was wrong). Measured: a ray from his camera
  through the patch passed the crater's back at 79 m and met the pool at 108 m. Now the crater faces out, its foot is sunk
  under the land AS DRAWN all the way round (it hung up to 7 m clear at two bearings, onto a hollow up to 56 m deep), the pool
  has a brim that goes into the rock, and its skirt is the colour of the rock it meets. From the road the mountain's top is now
  dark rock: the orange crown he used to see there WAS the fault. Rays from 270 cameras round it and on the roads: nothing
  seen through. Still left (assistant's list): the ten flows are open-edged sheets about 0.7 m off the steep wall; a side down
  to the rock would close them.
- THE FIREFALL IS ONE BODY OF LAVA. The seam was two patterns meeting: the flow drew its plates from its own fan and the fall
  from its own first row, and the fall's sheet came up through the flow two metres back from the lip. Now every flow and the
  fall share one pattern measured along the lip, the fall's first row IS the flow's last, the body turns over a rounded lip as
  thick as the flow, and the light is the same either side. `render/Lava.js` changed with it: Cinder's falls and crater were
  looked at before and after.
- THE CLIFF HALLS AND TOWERS rebuilt as the town's basalt (coursed and jointed in the surface, dressed stone only where a
  mason would put it, lit windows at the back of their reveals, cut geode), same footprints and places. They were plaster
  arcades with pink pilasters and a copper dome.
- THE RUGS and THE MARKET'S FLOOR: `deeps-market.md`.

### Changed on 14 December and not yet seen by him on his card
- In the market (details in `deeps-market.md`): the roof's beam is a plain girder, the bare terrace wall has fronts, the grilles
  are off the roof's boost pads, the big sign's back is its front, the haulers' cab glass no longer fights its frame.
- The glitch under the spotlights ("big glitched thing in the road here ... seems to be from the spotlights": not-a-number at a
  beam's far end, at Kiln Rollers 7968 m) is guarded. The cloud's renderer never showed it; his card does.
- Lit panes sit differently against walls, on every circuit (`glowMat` in `SceneryBase.js` has no slope factor). RISK: a lit
  pane in a wall's face may fight it at a grazing view: look.
- `cliffhouse` and `adobe` weathered: seen on the props sheet only, not from the seat (6200 m to 7800 m). The 23 piers.

### Headlamps by day: what was measured here (15 December; the mechanism is in `../shared/cars-and-driving.md`)
Lamps by day switch on measured brightness; nothing in the rule knows the circuit. This canyon reads dark nearly everywhere
(lamp off, a reading every 40 m: long stretches at 0.04 to 0.06, median 0.094; lamps light under 0.085, go out over 0.125). A
lap by the test driver on the side roads: ON at 111 m, OFF at 11,674 m, ON again at 12,521 m: lit for nearly the whole lap.
Stills with the lamp forced on and off at 600, 3800 and 9500 m differ little from the chase camera. His card, Chrome, High; not
Firefox; he has not seen it. If he finds it wrong, the lever is `LAMP.on` and `LAMP.off` in `Game.js`, NOT a rule about this
circuit (`../../issues/headlamps-by-brightness.md`).

### How it is built (where to look)
- FILES: layout `track/layouts/deeps.js`. Scenery `world/scenery/Deeps.js` (11,000 lines), which extends `Narrows.js` and
  borrows its props and wall finding. Kit `world/kits/deeps.js`. Show `world/shows/deeps.js`, which runs always (`always`): the
  Kings, the vents, the pour at the Elbow (`_smelter`, `foundry`; let go by the fall material's `uGain`), the Wheel, the sleds,
  the Blowhole, the Cauldron, the volcano, splashes at the foot of falls, the bowls of fire, the Cinderback, and which lamps are
  lit.
- THE SCENERY'S STEPS are named in order in `steps()`: the places in lap order, then `_seams`, `_highlines`, `_works`, `_titan`,
  `_volcano`, `_outcrop`, the market's two, `_floods`, `_settle` (after everything that places a house) and `_fire` (falls,
  smoke, the crystal lamps) last.
- LAND (`_land`): the canyon follows LINES (the circuit, every side road, blind side canyons); walls take the lowest of all
  lines, floors the highest; `_plan` places vents and falls beforehand. The land cannot rise within about 40 m of a road
  (`Occupancy.ceiling`), so THE COILS' WALLS ARE A BUILT SKIN (`_slotWalls`, `_slotAt`; mesh `the walls of the Coils`): 3.6 m
  from the kerb inside a bend, 9 m outside. Measured, not reasoned. `_hAt(x, z)` is the height of the solid world (land, built
  wall or the Cinderback's rock): `_wall` and the float audit ask it, and `_onWall` starts looking at the kerb in the Coils.
- THE SHAPE OF THE COILS WAS FOUND, NOT DRAWN: the bends were searched for (and the Long Wall's radius 261.371 and its 18.083 m
  of straight solved) so that the stretch ENDS WHERE THE OLD ONE DID. Any change there must do the same or the lap is pushed out
  through its flex straights. The last third was closed the same way (key points printed, `tools/plan2.mjs` after each try); the
  final straight's base is 310 minus `LINE`.
- THE MARKET (`BAZAAR` in the layout, `_bazaar`, `_marketFloor`, `_marketLines`): `deeps-market.md`. One thing to know from
  here: the walls a car hits there and the buildings drawn are made from the same `chains`, and `roadNear` does not know its
  streets.
- THE FIREFALL (`_firefall`: `topPts`, `landRel`, `nearRiver`, `FANW`): the cliff, the five flows and the fall are built
  together, station by station; its sheet is `this.firefall.mesh`.
- LIGHT AND HEAT: `heatGlow` on the land (`reach` 4.2, `far` 180 at 0.6, `grain`, `spots`) and on the props; seams of fire climb
  the walls (`_seams`); `lamplit` and `lakelit` are this world's own materials. TEN lamps at most light the land and the props
  (`this.spotU`, `uSpotN`): the four nearest floodlights and the six nearest roof crystals; the show picks them each frame. (A
  comment in `_floods` and one in `begin` still say six.)
- FIRE: the bowls are the show's particle fire (`S.fires`), the one fire in the game that still is (a note of 14 December lists
  the gate's torches among soft fire; the code does not bear that out).
- LEVERS IN THE LAYOUT'S `meta`: `extras.pier` (this world's own viaduct: `viapier`, `viahead`), `extras.noGap` (jumps that get
  no ring), `laps` (for a long lap). A route may say `hidden` or `tint`.
- COST LEVERS of this circuit's own (method and numbers: `../shared/performance.md`): a prop's `reach` (metres beyond which it
  is not drawn; `lights: true` keeps its lights); `this.sc.spreadCut = 700`; `farRoad: 1500` in the layout's `theme`; the cliff
  houses cast no shadow. Counts in old notes are of different days: measure again (`tools/prop-cost.mjs deeps <s>`).
- CHECKS: after changing a show, a route, or anything the frame loop runs: `tools/lap-test.mjs deeps` and `tools/show-stress.mjs
  deeps 0 lap`. `sim-test` drives eleven laps here (six ways round the circuit and the five side roads). `tools/tour.mjs` takes
  driver's-seat stills round the lap.

- The volcano (`_volcano`): the island's peak is a spike and the crater a drum set over it with a hollow under its skin, so
  three things must stay true: the skin is wound facing OUT; its lowest ring is under the land AS DRAWN (`G`, the drawn
  triangles, never `_hAt`, the land smoothed); the pool's brim goes into the rock. After changing anything there:
  `node tools/see-through-audit.mjs deeps ring 1985.1,162.7,-3059.5` and `... roads ...`.

### Traps (tried and thrown out, or learned the hard way)
- A SHOW THAT THROWS STOPS EVERY SHOW HERE: the Blowhole's `jet` was once used before the line that made it, on the first frame
  of the jump. `sim-test` and `race-test` do not run shows; only `lap-test` or `show-stress` finds this (`tools/tdz.mjs` lists
  such names).
- Editing `Deeps.js` by script: `const geo = yield* this._loftSteps(st, (i, s) => {` occurs twice; an edit anchored on the first
  once deleted 980 lines. Anchor inside the function.
- Tried and out, beyond what the sections above say: discs of cut geode in the stands' wall (from the road they read as
  balloons); spires (`hornito`) as vents in the Coils (fountains out of cones); two lamps a flood rig, and blue ones; the lava's
  falls drawn inside the water module.
- `_gantry()` scales across and up only (six-sided columns came out as slabs): `_rim` places the gate itself.
- A GREY FRAME in a still is not smoke: it is the heat haze (`HEAT`) of a vent or a fall's foot with the camera inside it, or
  the white flash of the player's own boost pad or launch, which the stills camera inherits.

### Not verified
- By the assistant, ever: anything here in motion or heard (cloth, the explosions' weight and sound, the Blowhole's timing,
  lamps coming and going). Stills and code only.
- Which side roads he has driven: no note says (he has driven the lap many times and spoken of the three landings). The Whorl,
  the Undertow, the Cut's causeway and the High Road's leap are known only from the simulator's driver.
- The shows of the side roads (the stress test carries its watcher down the main road only); each geode crown's place on its
  roof; the wheel's fangs against the flight, by a tool.
- Counts from notes, not recounted: flood rigs (13), crystal lamps (554), wall falls (about 36, and nine round the Cauldron).
- The cost of the rock's grain and of ten lamps by themselves. This circuit's timings on his card: `../shared/performance.md`.
- In Firefox, by the assistant: nothing. On his card: the two sections before How it is built, and all of the section Remade
  after his last words.
- An early-December line, that the mesa road no longer hangs over the canyon, was written for the lap before the rebuild: not
  kept.

### Questions the assistant would put to him (NOT his tasks)
- BALLOONS AND WIND are answered for this circuit by his own words above. He has not spoken of the windsocks (two placements in
  `Deeps.js`; 16 at the census of 11 December) or of the nine gliders over the Updraft. Whether his dislike of balloons reaches
  other circuits was never said: ask before carrying it.

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- The clear patch round the moon (e3, his) can read as a round hole with a crisp arc in a cloud bank (b5's strip-T7000-after.png).
- (Found 17 December by b3 while reading code, NOT checked on his card) Deeps.js may never apply `heatGlow(this.propMat, ...)`
  (about line 12564): its install exits early when the props' surface hook is already there, and it overwrites propMat's
  program cache key.
- `foundry` has two pairs of fighting lit faces (worst 0.69 m2; `tools/zfight.mjs`, 13 December, not re-measured).
- `tools/bury-audit.mjs` of 11 December left one cliff house 60 % in rock and one hoist 50 %.
- `hoist` and `monolith` have no cheaper far version: the near model is drawn at every distance (the kit's rule, no extra
  draws).
- The kit still defines `x_drake` (a six-legged water drake, rig `drake` in `world/Creatures.js`) but this layout lays none: by
  the layout, no animal walks here but the Cinderback.
- The market's own list (the street's fronts, far flicker, `mast`) is in `deeps-market.md`; the Cinderback's in
  `deeps-cinderback.md`.
