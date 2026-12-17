# Leviathan's Wake (id `wake`; world Boreas, the sea ice; a DAY circuit under a midnight sun)

## Now

This file says how the circuit stands NOW. It was brought up to date on 15 December 2026 from the old log, the cleanup
reports and the source (`src/` wins over any note). Edit it in place when the circuit changes. Second round of the Frontier
Cup. The raw notes by day are in `../archive/`.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Leviathan Sound"; names and details have moved since, so confirm with the
owner before leaning on it, then rewrite this paragraph.
- World: Boreas, the sea ice.
- Look: midnight sun: rose and apricot light, lilac ice, painted timber.
- Signature: a tube through a berg, hops over open water with whales going over the top, a frozen breaking wave ridden inside
  the curl, an icebreaker's deck.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or
dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.
What the code's own headers say of the place today (the assistant's words, not his): the same Sound in the week the ice goes
out; the pack is in pieces with black water between; the leviathans are up it, rolling in the leads and breathing through
the floe. Nobody has built a harbour here: no port, no kites, no bunting, no lighthouse.

### The lap, in order (10.3 km, 2 laps, layout `rev` 5; about 101 s a lap for the test driver on 11 December)
1. THE BONEYARD: the grid is under the ribs of a leviathan long dead (`ribarch`, `vertebra`, a jawbone for the `gantry`).
2. BREACH BAY: two hops of 150 m over open water (Breach I, Breach II). The set piece (`shows/breach.js`): a leviathan
   comes out of the sea beside each gap and goes over it ahead of the car. Since 16 December (a4) the breach is keyed from
   breach footage (`LIFE.levbreach`, `scenery/WakeLife.js`: steep exit, flippers spread, rolling, falls on its side) and
   goes as the car is 3.4-4.6 s out, so the car jumps through the crash. His eyes not yet.
3. THE GREAT WAVE: a frozen breaking wave ridden as a quarter-pipe 44 m across. Its inside edge lies flat on the floe and
   it curls up through 80 degrees to the foot of the wave; the strips are high on the wall. It must stay a right-hander:
   the wave's profile is one-sided.
4. THE COLOSSUS: three rollers on a viaduct, with a serpent a third of a mile long woven under and beside it. Tail on the
   left, a coil under the road between piers, a sailed coil on the right, and a head beside the launch that follows the
   cars, lifts and gapes. Then THE TUSKS, a 180 m jump down on to the pack.
5. THE PACK: the open area, 420 m of pack ice, with pressure ridges and the fins of calves coming up through it.
6. THE BLOWHOLES: rollers, dead straight, nothing over them. Then the bend south on the edge of the floe.
7. THIN ICE (the one set of esses), FLOE SWEEP (one long bulge to the left round a lead), TUSK TWIST (a corkscrew).
8. BERG RAMP: a long banked bend that climbs from the floe on to the Table, the top of the berg.
9. On the Table: CREVASSE FIELD, THE CREVASSE (a 130 m jump), THE JAWBONE (a loop standing inside a whole skeleton).
10. THE BLUE ROOM: a tube of clear blue ice down through the berg to the sea.
11. THE ICEBREAKER. The road swings out left and round a long banked right-hander on to the bow of THE STALWART, an
    icebreaker 270 m long that faces the traffic: in under her raised bow door, up over the deck under her bridge, out down
    the stern slipway. From 520 m out she sounds her horn (one long, one short; it is loud and turns the engine down under
    it) and sends up nine seconds of fireworks along her whole length, once a visit. Her deck has no boost strip, so there is
    time to look up; the strip is on the short straight before her bow.
Other routes: THE BRINK (the inside of the bend at the floe's edge, tighter, strips all the way; its lane opens 190 m before
the bend and takes 110 m to do it) and BLACK ICE (secret: where Floe Sweep swings wide, a ribbon of bare ice straight
across, no rails; the road is 12 m over the sea there).
Also on the lap: whalers' camps with masts and pennants, lookout towers, three crushed hulks, hoops of lashed rib, seals,
terns, bergs, hummocks of broken plate, the sawn berg with a timber stand on it.
From the flow report of 11 December (`REVIEW.md`; the test driver): the most time in the air of any circuit (twelve landings,
many small hops); a kilometre with nothing named after The Blowholes; speed falls by a third at The Pack and at Thin Ice.

### Settled by the owner
- THE BRIEF (early December; recorded then, not quotations): the old sea-ice circuit was boring; kites on an ice world and a
  lighthouse with no water made no sense; a complete creative redo of the theme. He asked to be able to drive up the wall of
  the wave, which is why it is a quarter-pipe and not a road stood on edge (the layout's own comment). All ice is to look
  like Frostbite's lake: translucent, textured, cracked.
- THE TUNNEL IS ICE, NOT GLASS, AND IT IS CLEAR FROM INSIDE as it is from outside: "from the outside it is translucent and I can
  see in, but from the inside it is solid opaque"; "there is no glass they are both ice, but for some reason solid opaque ice
  was used on the interior". Told to "just figure it out", the assistant found the wall and made it see-through. The solid
  patches that then showed ("why does the inside of the wake tunnel have liek.. cancerous blotches of blue on it") are
  hidden. Do not call it glass to him.
- THE TUNNEL'S ROAD IS DARK, not lit up by a general fill: "the wake tunnel makes no sense ... weirdly super bright". The fill
  on a pipe's road is 0.03 here (0.09 on the circuits he has not looked at).
- NO ROAD FORCED ON TO THE PACK ICE: no lane, windrows, lines, dashes or studs. "it feels like all the open areas of maps got
  roads forced into them, when I explicitly wanted open areas with no obvious road". The rule for every circuit is in
  `../02-owner-rules.md`.
- THE SAWN BERG STAYS: "ah how it is now is fine, the berg" (he had first said "I would need to see visually what you are
  talking about to commend on this", and was sent a still).
- THE SKY'S CLOUDS are few and wide because of his words on clouds in general ("larger wider clouds look better then tons of
  tiny clouds"; `../shared/sky-clouds-weather.md`).

### Open, asked for by the owner (in his order: 1 is among the first jobs)
1. THE SHIP'S BOW TIP: "has this weird really thin part and it flickers as I move.. the top used to look smoother it is the raised
   up front of the ship but it has liek weird jagged shapes now at the tip there"; "used to as in dozens of revisions ago so
   who knows what did it, just need it fixed". Rebuild the stem's top as a smooth sheer with real thickness, then take stills
   from his angles. Do not hunt the cause.
   LEADS: he sent five stills from the free camera. At the very stem a sliver of plate stands up past the deck edge, paper
   thin, in the hull's underside red on one face; from the side the stem's top ends in a hooked, jagged point where it was a
   smooth sheer. The log calls it the wrecked ship's raised bow. The red and the raised bow match the Stalwart (`RED`,
   `stem()`, `sheer()` and the bow door's shell in `world/Stalwart.js`); the three hulks are grey oak ribs
   (`props/floemarks.js`). The stills are not in the working copy: confirm which ship from them before rebuilding.
2. BUILT 16 December (e1), his eyes not yet: ONE centre line from the tail's root to the skull (`KN`, a curvature table
   measured from the head; heights one cosine wave through the coils; girth `rAt` kept through every bend); holes laid where
   the line crosses the ice; a slow wave runs tail to head (2 m lift, 1.3 m swing, nothing at the ice), the head riding on it.
   2 draws fewer than before. Road clearance at least 11.1 m. From the driver's seat the walls hide most of it, as before.
   THE SERPENT (the Colossus), as it was: "something is very wrong with his neck here"; "his body turns to abrutpy here,.. like it should be
   a more curvy transition"; "make it more smooth, curvy". He drew a red line over an overhead still. NOT STARTED: he said it
   was for the notes ("oh sorry nto now for your notes").
   WHAT IS WRONG, as the stills show it: where the raised neck comes down to the ice its tube pinches to a waist and flares
   into a separate wedge; the neck and the back meet in a sharp V at the hole in the ice; seen from above the whole animal
   is four straight lengths joined at near right angles. It must be ONE sinuous curve, each length that shows a real arc of
   it, the girth kept through the bend.
   WHERE (read, not edited): `world/Colossus.js`. `arch(P0, P1, peak, r)` at about line 229 lays each length as a straight
   line in plan and only lifts it. The three arches are placed at about lines 292 to 296 (`A0`; `A1` over the road; `A2` with
   the sail). The neck is its own curve (about 332 to 348), the tail another (from about 526). The way proposed by the
   assistant: choose one plan curve through all the holes first, give `arch` a sideways bow and end tangents from it, and
   start the neck and tail along it. Keep `skip` (no spines under the road) and the road's clearance over `A1`.
   It is also an ANIMAL and falls under the animal rule (`../shared/animals.md`). What moves today, by the code: the head
   turns to follow a car, lifts and gapes; the tail lifts and falls about every eleven seconds; its lights breathe. The
   body's lengths do not move.
3. BUILT 16 December (e2), his eyes not yet: `whaleback` (Leviathan.js, anim `whale`, table `WHALE`) swims: rounds of 58 s
   along a line of its own: a breath (blow as the blowholes clear, back rolling forward, fin highest, arch and under, about
   7 s), then a fluke dive further on (flukes up, pale undersides, water pouring off), then back a little to the side. From two
   humpback clips stepped at 0.25 s. Blow, foam and fluke water from the show's fx (`_whaleTick`). Placed only where its
   whole line is open water: one in the lead left of the ramp (line centred near s 1166), 26 in all. Not confirmed that the
   lead one is in view from the driver's seat.
   THE WHALE, as it was: "thsi whale is not moving like.. at all.. just kinda bobbing, may as well be dead". Breaks the animal rule.
   Reference footage of whales swimming and breaching, frame by frame, first.
   LEAD, not confirmed against his still: the thing that floats in place and heaves is most likely the prop `whaleback` (a
   back in the water, animation `bob`; `scenery/Leviathan.js`, placed by `Wake.js`).
4. BUILT 16 December (e3), his eyes not yet: the clouds no longer bend round the moon: `shared/sky-clouds-weather.md`. His
   follow-ups: "3 was about the clouds seemingly curving around the moon, there was a weird interaction there"; "and if some
   space is cut out near the moon, cut more beyond so it feel normal, moon only looks bizarre". Wake's twinkling ice glitter
   is kept off the moon (`skyMask`).
   THE MOON, as it was: "am I crazy or does it look liek the clouds are physically wrapping around the moon?" He is right. Draw the moon
   behind the clouds.
   LEAD, read in the sky's display shader (`render/Sky.js`, shared code): the clouds are laid first, then the moon's whole
   disc is mixed in over them by what the clouds leave, and since round 13 its dark side is painted the colour of clear
   sky (it had been a grey disc beside the crescent). Through thin cloud that is a round hole of sky cut in the cloud.
   Wake's moon is the sky preset's `planet` (`midnightsun`, no rings), the same body that draws Solstice's ringed planet.
   Frostbite and the Deeps have moons of the same kind: look at each, and do not restyle Solstice's (his call).
5. EVERY OPEN AREA, NO ROAD DOWN THE MIDDLE (his list for every circuit): done for The Pack in code (`iceRoad` is 0 in
   `render/TrackMesh.js`, and no studs are laid on any `_isLake` row, which takes in the pack). NOT LOOKED AT since.

Owed by the assistant because of a change he asked for (he did not ask for it in words on record; `NEXT.md` files it with his
list): DETAIL BACK IN THE CLEAR TUNNEL ICE. Making the wall see-through meant hiding what was painted in it (`inIce`: bubbles,
fractures, patches of light, and two frozen skeletons). To come back as things IN clear ice: fine bright cracks and bubbles
that add light, no filled patches.

### Day headlamps here
Lamps by day go by measured brightness (`../../issues/headlamps-by-brightness.md`; `../shared/cars-and-driving.md`).
Measured on his card on 15 December (Chrome, High), a reading every 40 m round the lap, lamp off: the darkest by day is
0.181, and the lamps switch on under 0.085. So they never light by day here (by that account not in the Blue Room
either: the rejected version lit them there because it is a tube). Not done: a driven lap here with the final build;
anything in Firefox.

### Looked at and judged NOT faults
- The breach's leviathans lie under the ice before they breach: intended (12 December).
- The 254-triangle `whale` the round 15 review found was placed nowhere. It was rebuilt anyway and is still placed nowhere.

### Cured since the review lists were written (do not chase; none seen by him)
- The pale straight band beside the road from about 5000 m to 6750 m: it was the land's own flat-shaded faces where the
  shelf under the road drops to the floe. The land uses its smooth normal where gentle now.
- The landing near 1150 m to 1200 m that came down on nothing: four landings have piers.
- The sparse stretch at 1200 m to 1250 m: two great bergs and a whale's back round the ramp's foot.
- Lines on the ice wall at 7744 m: the ground ice's texture smeared down the wall; steep faces take it from the side.
- Far bergs pale through the haze (`berghaze`); the blowhole dark (glossy dark water round a smaller head).
- On 12 December: hummocks buried in the floe, a blowhole's rim inside a seal, and a list of weak props (the seal, the
  pier, the quay stand, the berg stand, far bergs, the whale back). Hummocks are broken ice plates now; blowholes are never
  under road and never on a seal; all six props were rebuilt that day or the next (the quay stand's beams and the whale
  back's fin and flukes had been inside out).

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- Stretches still sparse from the seat near 3900 m and 4450 m (13 December; not looked at again).
- The open-water edge was stair-stepped in places. Round 13 added a shore fit for that (`fitShore` in `world/Terrain.js`);
  nobody has looked at whether it cured Wake's.
- A course creature dipped into the ground near x 146, y 10, z -1475 (12 December; never looked at in the world).
- Never judged by anyone: the Colossus as a model, the whalers' station, the hulks, the stand on the sawn berg (`icestand`),
  the bone pile after its two rebuilds. The leviathans in the leads swim with a bending spine since 16 December (a4,
  `levswim` in `scenery/WakeLife.js`, placed by `Wake._sea`): judged by the assistant from strips, not by him. Calves, seals and terns redone
  from footage on 17 December (a9): judged by the assistant from strips, not by him.
- The Table has a long straight before Crevasse Field (flex `D`, 225 m in early December; not re-measured) that wants a
  second set piece (the assistant's own note of early December).
- 0.6 m of the frozen wave stood over the outer 2 m of the Great Wave's last few metres (early December; not re-checked).
- Tusk Twist's far road is smeared into blades by motion blur: motion blur is his call.
- Stale in the code, harmless: the layout's comment still says the road climbs the Colossus's tail and runs along its back
  (`world/Colossus.js` says the road stands on its own piers); props `coleye` and `colfluke` are defined in `Wake.js` and
  placed by nothing.
- ONE SHARED-CODE TEST NAMES THIS CIRCUIT: `render/TrackMesh.js update()` sets the pipe road's fill to 0.03 where the id is
  `solstice` or `wake`. By his rule on shared code it should be a value in the circuit's own file (`../02-owner-rules.md`).
  Not to be changed unasked.
- This circuit's list in the round 17 review (`issues/r17-review.md`, its W-list) was never worked, and that file is not in
  the working copy: what is on it is not known here.
- ANIMALS HERE: the Colossus, whale backs, rolling leviathans, the breach's leviathans, fin calves on the Pack, seals,
  terns. Under the animal rule, assume they fail until he passes them.

### Built in review rounds, asked for by nobody by name (for him to judge)
- The log's own list for him: ice taking the sun's shadows; the whalers' fires as soft flames; the sawn berg (passed).
- Also from rounds 12 to 17 and not known to have been seen by him: the skeleton props (vertebra, ribs, skull, the jawbone
  gantry), blowholes, hummocks, the tusk in real ice, hoops of lashed rib, whalers' camps, lookout towers with planked
  decks, crushed hulks, pennant poles on the bank, the ship's slipway and containers, piers with ledges and rivets, far
  bergs, pressure ridges, the bone pile, lantern chains as cut-outs, the leviathan model rebuilt (`world/Beasts.js`), fin
  calves, the Colossus smoothed in round 13 with flukes rebuilt as wings.

### How it is built (where to look)
- Layout: `track/layouts/wake.js`. Its `anchors` map the old names the scenery asks for to this lap's (`The Slipway` to Thin
  Ice, `Geyser Flats` to The Blowholes, `Lighthouse Loop` to The Jawbone). Kit: `world/kits/wake.js`.
- Scenery: `world/scenery/Leviathan.js` is the base and `Wake.js` extends it. Steps in order: `_land`, `_stalwart`,
  `_colossus`, `_boneyard`, `_thin`, `_blowholes`, `_table`, `_blue` (in the base), `_packice`, `_breach`, `_verge`, `_wave`,
  `_tusk`, `_sea`, `_horizon`.
- THE LAND: `_land` installs `this.shape`, a hook the base world's height function calls. The ice sheet is broken into the
  strip of floe the road stands on, drifting floes and open water; where nothing needs the ice (`keep`), the leads run
  under the road and it crosses on its piers. The land has its own blend of smooth and faceted shading (it drops the shared
  `LAND_FACET_MIX`) and its own shader, not the shared surface texture.
- ICE: no plain smooth ice anywhere (`look.packIce`). Every icy row of the road is the lake's ice, and the Pack is that ice in
  plates with black water between (`uPack` in the ice-road shader, `render/TrackMesh.js`). `render/Ice.js iceLook()` gives the
  same look to the floe, the frozen wave and tube (`iceMat`) and every prop marked `mat: 'ice'`. Ice takes the sun's shadows.
- THE SHIP: `world/Stalwart.js`, placed by `_stalwart`, built to the road (the slot's floor is the road's underside).
  `Shell.quad(..., out)` turns every quad outward, so nothing in her can be inside out; anything whose edge shows has an inner
  skin (the bow door is 1.5 m thick). Her slipway is plated, framed, piped and lit; containers on deck. Her welcome is in
  `Wake.tick`: it arms again once the car is 900 m away; the horn is a boom marked `horn` that `Game.js` hands to
  `Audio.horn()` (how the horn sounds is in `../shared/ui-hud-audio.md`); the fireworks are a `Sparks` set.
- THE SERPENT: `world/Colossus.js` (`buildColossus`), ticked from `Wake.tick`. The road stands on its own piers and the
  animal lies through them; the pier where the coil crosses is cleared. Its hide is drawn from both sides.
- THE BLUE ROOM: `_blue` in `Leviathan.js`. The wall seen from inside is the mesh `inner`: the ice's colours at opacity 0.34,
  no depth write, its painted variation cut to a sixth. IF HE WANTS IT CLEARER OR BLUER, IT IS THAT ONE OPACITY. `inIce` is in
  the scene but not drawn. The road's own pipe glass here is the plain clear glass (the tinted moving field is Solstice's
  only; `../shared/road-pads-pipes.md`); it still thickens where it is seen at a glance (a fresnel term of 0.32 in
  `render/TrackMesh.js`), which is the next thing to look at if he finds the tube cloudy from inside.
- THE GREAT WAVE: `_wave` builds the frozen wave from the road's real raised edge (up the face, then over the road in a
  lip), so no part of it can stand in the road.
- THE SEA is under ice: no contact foam and no waves in `liquids()`. Leviathans roll in the leads near the road
  (`world/Beasts.js`, one model, also used by the show; up to sixteen runs at full density, `this.rollers`), and the sea
  is held flat along each run. Blowholes are never under road and never on a seal.
- SKY AND AIR: sky `midnightsun` with few wide banks of cloud; haze 0.0011 (`theme.haze` in the layout); two layers of
  falling snow and diamond dust; breath off every blowhole and every back in the water; smoke from the ship's two funnels.
- Props: `world/props/floemarks.js` (camps, lookouts, hulks, built with the whalers' gear in `whalers.js`), `pressridge.js`,
  `bergstand.js` (the sawn berg and its stand are `bergslab` and `icestand`, because the clash pass treats the word berg as
  rock), `icepier.js`. The whalers' fires are soft fire (sixteen flames). `props/iceberg.js` is Frostbite's, not used here.
- Menu picture (`tools/thumbs.json`): the Jawbone. Another shot liked when choosing: `The Icebreaker@0.2|-24,10,40|80,8,8|56`.

### Not verified on his card or in Firefox
The clear tunnel ice from inside in motion; the pack ice without road markings; the horn and the fireworks (never heard or
seen moving by the assistant); the cures listed above; anything at all in Firefox. Seen on his card only in the round 13
build, before the changes of 14 December: the Blue Room's road dark blue-grey.
