# Solstice Rush: review of every circuit (begun 11 December 2026)

The owner asked for six things, in this order. This is the FIRST PASS: what was looked at, what was found, what was put right
at once, and what is still to do, most important first in each part. Nothing here is claimed that was not measured or looked
at; where something was not, it says so.

1. coding and performance problems
2. props in places that make no sense for what they are
3. notes on where a lap flows oddly or is dull (notes only: nothing acted on)
4. every prop judged: a sketch or properly built; should it move, does it, is the movement any good; then work down the list
5. the menus on a phone and a tablet, upright and on their side
6. afterwards, everything's position checked again, moving things especially

Tools made for it (all in `tools/`): `prop-census` (every prop measured), `prop-sheet` (every prop drawn by itself, forty to a
sheet: `review/sheet-*.jpg`), `flow-notes` (a lap as numbers), `device-shot` (every menu at four sizes, photographed and
measured), `look-at` (a still of a place given in world coordinates), `profile-lap` (where script time goes at a place),
and `lap-test` now also prints script time a frame and what is held in memory at the start and end of a race.

---

## 1 · Code and performance

**Measured.** One frame at the start line, High quality (`frame-cost`):

| circuit | triangles | draw calls |
|---|---|---|
| Rapids | 2.79 M | 604 |
| Cinder | 2.23 M (was 2.08 M this morning: see part 4) | 413 |
| Deeps | 1.76 M | 504 |
| Frostbite | 1.44 M | 423 |
| Wake | 1.28 M | 308 |
| Solstice | 1.26 M (was 1.16 M) | 275 |
| Dreadnought | 1.08 M | 375 |
| Starfall | 0.89 M | 266 |

Script alone, nothing drawn, Low quality, a whole race (`lap-test`, run with nothing else on the machine): Starfall 0.20 ms a
frame, Frostbite 0.21, Wake 0.21, Dreadnought 0.23, Solstice 0.23, Cinder 0.28, Deeps 0.65, **Rapids 1.8 to 3.6** (three
runs): five to fifteen times any other circuit. Over a race nothing is leaked (measured on six of the eight): the count
of geometries and textures held and the size of the heap are the same at the end as at the start.

**Found and fixed.**
- Cinder's charred trees carried their embers as balls of 32 triangles each, about five thousand of them: more of that world's
  frame than its spires and vents together. They are small blocks on their corners now (12 triangles).
- (Earlier today, from his reports: the Blowhole's `jet` used before it was made; the frame guarded so that nothing that throws
  can stop the picture. `tools/tdz.mjs` over all of `src/`: nothing else of that kind. `lap-test`: 60 races on eight circuits,
  nothing threw.)

**Found, not yet acted on (in order).**
1. **Rapids is the heaviest circuit in the game twice over**: the most triangles and draws at the line (2.79 M, 604), and
   five to fifteen times the script of any other (profiled once: the HUD, the rivals' driving, particles and the river's
   spray lead, none of them alone). Nobody has looked at why. It is the first thing to do in this part.
2. **Cinder**: at the line its basalt `columns` are 313 k triangles, `chartree` 333 k with its glow, `geode` 243 k. Each is a
   candidate for a lighter far version.
3. **Far versions are only used by heavy batches** (a batch of sixty thousand triangles or more is cut into squares and the far
   squares drawn light). A prop spread thin over many districts never qualifies, however many of it are in view. Today a prop
   can carry a hand-made far version (`far:` in its options) and such a prop is cut from twelve thousand triangles; that
   helped less than making the props lighter did. Worth a proper look.
4. The HUD's update is the largest single thing in the script's frame on Rapids (7.5 %): it rewrites text every frame.
5. `lap-test`'s "worst stretch" figure is by the clock, so it is wrong whenever another job is running beside it (it said
   26 ms once on Rapids; profiled alone, the same stretch is 2.4 ms).
6. NOT MEASURED AT ALL: any of this on a real graphics card.

---

## 2 · Props in the wrong place

**Method.** `float-audit` (does it touch anything?) on Cinder, Dreadnought, Frostbite, Solstice and the Deeps; each finding
looked at as a still and judged by what the thing is. Rapids' run was killed for lack of memory and Starfall's and Wake's
had not finished: all three are still to do. `bury-audit` and `clash-audit` were not run again in this pass.

**Fixed.**
- Solstice: the ring of 120 harbour lamps stood on nothing, 3.4 m over the sea. Each stands on three lashed piles now
  (new prop `lamppile`).
- The Deeps (earlier today): the shop in the road moved to where it was marked and rebuilt as a market building.

**Found, to fix (in order).**
1. **Solstice: four palms 58 m in the air** at (−308, 58, −555). They are planted on top of a sea stack; the stack is not
   there (taken out after they were placed, or never the height assumed). Palms belong to their stack: make them part of it.
2. **Solstice: three palms and a flag pole standing in open sea** (near (−308, 0, −555) and (−13, 51, 786)): a tree does not
   grow out of deep water and a flag pole needs something to stand on.
3. **Cinder: a grandstand on a slab of rock 62 m in the air** at (−709, 237, −1683), beside the loop, with nothing holding it
   up. His rule: nothing hovers without a reason one can see. A column of basalt under it to the ground would do it.
4. **Cinder: five stunt hoops standing still in the air** (worst 99 m clear). On other circuits the hoops move; here they
   neither move nor show what holds them.
5. **Frostbite: the ends of the strings of lights** hang 10 to 13 m from anything on 23 of them.
6. **The Deeps**: one cliff house still 60 % inside the rock and one hoist 50 % (from this morning's bury check).
7. Space (Dreadnought, and Starfall when it is run): rocks, frigates and parts of ships are listed as touching nothing. That
   is what space is; they need their reason declared (`air:`) so that the check stops listing them and a real one shows.
8. Solstice: tower caps, sky bridges and billboards are listed hundreds of metres clear. Probably the towers they stand on
   are not counted as something to touch; NOT VERIFIED.
- Looked at and right as they are: Frostbite's ice spikes (they stand on the lake's ice, which the check does not count);
  Frostbite's stand under two balloons (it is hung from them); Solstice's jets (parked on an apron).

**Two questions only he can answer.** His standing rules include "no balloons" and "no wind-themed props". There are
balloons on Solstice (`balloonbunch` ×260, and the hot-air balloons), on Frostbite (the stand hung from two) and on Wake
(four on the floe stand), and a `windsock` ×16 on the Deeps. If those rules were for the Deeps only, the windsock is the one
thing against them; if for everywhere, all of these go. Nothing was removed.

---

## 3 · How the laps flow (notes; nothing was changed)

From `flow-notes` (the circuit driven by the test driver, boosting) and from reading the order of things.

- **Cinder** (10.0 km, 99 s). 402 m with nothing to do after Hellmouth (4270 to 4672 m), inside 1.09 km with nothing named:
  the longest dull stretch of the lap. Caldera Ring is one right-hand bend held for 8.4 s (132°): the same input for a long
  time. Speed falls by a third at Eruption, Glowstone Deep and Brimstone Vents: three hard stops in the second half, which
  may be what makes it feel stop-start. A car is lost in races after The Cutback and after Leap of Faith (lap-test).
- **The Deeps** (12.5 km, 120 s). No dull stretch by the numbers, but only 35 % of the lap is inside a named part, and there
  are two kilometres between Spitfire Coils and The Blowhole with nothing named: the Long Wall is in there and has no name
  on the HUD (which is why "Spitfire Coils" stays on the screen to the Blowhole). Hard landing after the Kiln Rollers
  (33 m/s). Speed falls by a third before The Bazaar and at The Updraft. Four jumps and two sets of rollers: plenty of air.
- **Dreadnought** (10.1 km, 94 s). The least turning of any circuit (29 %). A hard landing after Regolith Rollers (32 m/s,
  0.7 s of air: more of a thump than a jump). A car is lost on the second lap at sample 3310 in two races out of seven.
- **Frostbite** (10.7 km, 103 s). Half the lap is turning, the most of any. Summit Spiral is one right-hand bend for 8.5 s
  (a full circle). Three landings well off the middle (Blackice Bend 17 m, Mirror Lake 32 m, Powder Rollers 12 m): the car is
  thrown wide rather than set down. Two kilometres with nothing named after Avalanche Chute, and 1.1 km after Crevasse Leap.
- **Rapids** (9.0 km, 84 s). The shortest and the least eventful by the numbers: a quarter of it turning, a quarter rising or
  falling, four landings in the lap. Over a kilometre with nothing named after Stepping Stones and 930 m after The Leap.
- **Solstice** (15.0 km, 150 s). The longest by a quarter; half as long again as Rapids. Three loops one after another
  (Trinity I, II, III). The hardest landing in the game after The Rollers (44 m/s). At Lantern Parade speed falls from 117
  to 48 m/s: the biggest loss of speed anywhere.
- **Starfall** (10.8 km, 105 s). 380 m with nothing to do after the Zero-G Tube, inside 900 m with nothing named. Three
  jumps of one kind in a row (Solar Skip I, II, III). A car is lost weaving on the second lap (sample 4471).
- **Wake** (10.3 km, 101 s). The most time in the air (13 %, twelve landings, none longer than 1.9 s: many small hops and
  no big flight). A kilometre with nothing named after The Blowholes. Speed falls by a third at The Pack and at Thin Ice.

Across all eight: the circuits are 84 to 150 s a lap; if they are meant to be of a size, Solstice and Rapids are the two to
look at. Every circuit but the Deeps and Rapids has one place where a car is thrown down hard or wide.

---

## 4 · Every prop judged

366 kinds of placed prop on the eight circuits were drawn by themselves and looked at (`review/sheet-<circuit>-<n>.jpg`).
One-off meshes (set pieces built in code, creatures, crowds) are NOT in this pass.

**Rebuilt in this pass (15).**
- Solstice, the seven most seen of its sketches: `cypress` (a cone → three leaning tiers and tufts), `tree` (two balls on a
  stick → a forked trunk and a crown of five masses), `bush` (a ball → three mounds and stems), `house` (a box under a
  pyramid → plinth, eaves, tiled roof, chimney, porch, shuttered lit windows, water butt), `stall` (a box under a board →
  counter, posts, striped scalloped awning, lit sign, crates of goods, a lamp), `container` (a box → ribbed sides, frame,
  corner castings, doors with locking bars), `lamp` (a pole → footing, post, bracketed arm, caged lantern).
- Cinder: `spire` (six cones → blades of glass in two lengths with seams of fire and breakage at their feet), `fumarole`
  (a cone with a lit disc → a spatter cone with a ragged rim, a throat, glowing cracks; it breathes now), `geyser` (three
  cones of light → tongues of flame one inside another: his rule, "no fire as cones"), `obelisk` (a post with lit squares →
  stepped foot, three lifts with bands, a knocked cap, a chip gone, rows of burning marks), `lavafall` (two lit boxes → a
  sheet in seven ropes between buttresses).
- Frostbite: `bonfire` (two cones of light → tongues of flame, a pale heart, sparks, a stack of logs, an ember bed: the
  same rule), `lantern` (a pole and a lit box → a post in a cairn, a braced arm with snow on it, a caged lantern, icicles).
- A shape for fire that is not a cone, for any world: `flameGeo` in `world/Geo.js`.
- What it cost: Solstice's frame at the line +8 % triangles, Cinder's +7 % (after the embers were made cheaper), Frostbite's
  +2 %. Draw calls unchanged.

**Still sketches, worst first within each circuit** (how many there are in brackets).
- **Solstice** (the oldest world, and the most sketches left): `block` (a lit box for a building, 72), `floodlight` (a pole,
  46), `skybridge` (a bar, 26), `billboard` (a board on two legs, 23), `bunker` (a box with a lid, 16), `hangar` (a half
  pipe, 9), `carrier` (a bar, 2), `jet` (a wedge, 45), `cablecar` (a pole with a box, 16), `crane` (sticks, 14), `excavator`
  (60 triangles, 22), `radar` (a disc on a stick, 10), `pitbox`, `boat` (199: a hull, a box and a sail), `palm` (sticks,
  222), `windmill` (26), `pipes`, `searchlight` (a tub), `monolith`, `towercap`, `tank`, `barn`, `rock` (plain).
  Good as they are: coral, sunring, arch, floatrock, pier, grandstand, junk, turret, buoy, mushroom, airship, tent, coaster,
  fountain, rocket.
- **Cinder**: `idol` (a blocky statue, 12), `smelter` (two cylinders and a box, 12), `crane` (sticks, 6), `ziggurat` (flat
  orange steps, 1), `pier` and `x_pier` (planks), `ruin` (box pillars, 72), `brazier` (a tripod with a lit disc for fire,
  60), `lavapool` (a lit disc). Good: columns, ribs, chandeliers, skull, egg, stands, forge.
- **Frostbite**: `fishhut` (a box, 90), `chalet` (cute but 120 triangles, 190), `liftpylon` (a pole with a bar; nothing rides
  it, 18), `trestle` (a plank, 33), `gateflag` (a plain white flag, 312), `wreck` (rough, 3), `pine` (three cones; there are
  3159, so any rebuild must stay light). Good: ice palace, lodge, snowman, igloo, observatory, penguin.
- **Rapids**: `totem` (grey boxes, 34), `aqpier` (a slab, 17), `aqarch` (a plain arch, 21), `trestle`, `pier`, `pennant`
  (plain white, 97), `sampan` (rough, 12), `millhouse` (a hut on poles, 2). Good: mangrove, kapok, pagoda, the big sampan,
  mill wheel, stilt house, lily, bloom.
- **Dreadnought**: `beacon` (a pole, 118), `engine` (a drum with a white disc, 6), `radar` (a disc on a stick, 4), `casemate`
  (two barrels on a dome, 38), `fighter` (a paper plane, 32), `rig`. Good: frigate, carrier, turret, the mine.
- **Starfall**: `debris` (a plate, 238), `holo` (a blank lit panel, 33), `astronaut` (blocks, 133), `shuttle` (rough, 5),
  `spoke` (a disc, 6), `beacon` (536 of them), `deck`. Good: capital ship, dome, saucer, freighter, tank, module, crate.
- **Wake**: `vertebra` (a box with spikes, 125), `seal` (a blob, 235), `whaleback` (a lozenge, 37), `pier`. Good: floeberg,
  bone pile, ribs, blowhole, the stands, skull.
- **The Deeps** (the newest, and mostly properly built): `lampstick` (a pole with a lit box, 64), `mast` (a post of 12
  triangles, 32), `monolith` (48 triangles, 43), `chute` (60, 39), `hoist` (sticks, 54), `cliffhouse` (a box house on
  struts, 229), `firebowl` and `brazier` (fire as a flat lit disc, 13), `chimney`, `fissure`, `lampmast`.

**Movement.** What moves at all moves by one of a few shader motions (sway, flicker, throb, bob, flutter, stream, spin,
rise, fall, yaw, waddle): simple, and right for plants, flags, lamps and lights. Where it falls short:
- Things that should move and do not: Frostbite's `liftpylon` (a lift with nothing going up it; the gondolas elsewhere do
  move), Cinder's `crane` and Solstice's `crane` (a hanging load that never swings), Solstice's `windmill` turns but its
  `cablecar` hangs still, Dreadnought's `fighter` and Starfall's `shuttle` (parked: fine; but none ever flies), Solstice's
  `boat` bobs but `warship` does not, `searchlight` and `floodlight` never sweep, Rapids' `sampan` bobs but `pier` lamps do
  not flicker, Wake's `seal` only rocks (no head, no flipper).
- Things that move crudely: `penguin` (a waddle of the whole body: no feet or wings), `astronaut` (spins as a block),
  `seal` (swings as a block), every flag and pennant on Frostbite and Rapids is one plain white rectangle.
- Fire: wherever it is still a lit disc or a cone it should become `flameGeo` tongues with flicker (Cinder `brazier`, the
  Deeps' `firebowl` and `brazier`; any others found on the one-off meshes).

**Order from here.** Solstice's buildings and port (`block`, `bunker`, `hangar`, `billboard`, `floodlight`, `boat`, `jet`,
`palm`), then Frostbite's `fishhut`, `chalet`, `gateflag`, `liftpylon` with something riding it, then Starfall's `debris`,
`astronaut`, `holo`, then Wake's `seal` and `vertebra`, Rapids' `totem` and aqueduct, Dreadnought's `beacon`, `fighter`,
`engine`, then the Deeps' small ones. Then the one-off meshes and the creatures, which this pass did not look at.

---

## 5 · The menus on a phone and a tablet

`device-shot` opens every screen (main menu, cups, a cup, course select, garage, options, controls, podium, the HUD in a
race with touch controls, pause, result) at 390×844, 844×390, 820×1180 and 1180×820, photographs it and measures it.

**Found and fixed** (all in `src/ui/styles.css`, a block at the end):
- A screen taller than the glass could not be scrolled, so Back was out of reach: options, the result, the podium and the
  main menu's camera button on a phone on its side. Any screen that does not fit now scrolls from its top.
- Phone on its side: the main menu's camera button and car sit beside the list, not under it; options are in two columns
  and fit; the podium's and result's buttons are side by side and on the glass.
- Phone upright: the cup cards and the paints ran off the right edge (two columns each now); the result's times ran off
  the edge; the title's small line was under 7 px.
- The HUD with touch controls: the speed was under the BOOST button and BRK was on the map and the score. The speed is at
  the bottom middle (over the arrows when upright), the buttons are down where thumbs are, BRK is clear. Upright, the clock
  is under the place and lap, not across them.
- Controls screen: the words "Accelerates by itself" lay across the DRIFT button.

**Measured after: nothing off the glass, nothing unreachable, at all four sizes.** Tablet both ways needed nothing.

**Left as it is, for his eye.**
- On a phone on its side the cup screen and course select scroll a little (their cards are tall); they could be made to fit.
- On a tablet upright everything works but sits small in the left of a lot of empty glass.
- Buttons are 40 to 42 px high on a phone. The usual advice is 44.
- NOT CHECKED: a real phone or tablet (this is a desktop browser pretending); touch itself (taps, drags, the thumb reach).

---

## 6 · Positions checked again

Done after this pass's changes: `check quick` on Solstice, Cinder and Frostbite (clear); the float check on those three
again (results in the hand-over notes); `lap-test` (nothing throws with everything running).

**NOT DONE, and it is what he asked for:** a check that follows everything that MOVES through time (ships, sleds, hoops,
gondolas, creatures, gantries) and reports it entering rock, buildings, the road or each other. No such tool exists yet;
`float-audit` only lists the movers "for a person to judge". It is the next tool to write, and then bury, clash and float
on all eight circuits once the prop work of part 4 has gone further.

> CHECKPOINT 12 December: unpublished work and the order of what is next are in NEXT.md. Read it first.

# Second sitting (12 December): what changed, what was checked, what is left

The owner raised the bar mid-review (near photo-real, textures, no basic shapes, nothing floating or seen through,
mechanisms that look as if they work, lighting worked into designs). HANDOFF.md section 4ak describes the systems;
NEXT.md lists what is still to do. In short:

**Part 1 (code, performance).** Rapids: hand-made far versions for kapok, palm, fern (start frame 2.43 M -> 1.97 M
triangles). The "script cost" finding above was a test artifact (GL uploads backing up when frames are stepped faster
than real time): Rapids' script is 0.7-0.8 ms a frame. Cinder: columns, charred trees, geodes lightened (3.05 M -> 2.2 M).
HUD writes only what changed. Frame cost at the start line now, High: cinder 2.21 M / 405 draws, frostbite 1.72 M / 432,
solstice 1.50 M / 262 (frostbite and solstice are up a fifth for the detail added; the others to be measured).

**Part 2 (positions).** Float audit clean on Solstice, Cinder, Frostbite after: sky bridges between real towers, jets on
wheels, sea buoys that are buoys, rocks no longer removed from under what stands on them, hover stands on columns /
trestles / ice (no balloons), ice piers under arch feet, a continuous spine on the Wake skeletons, hull radars on the
hull, Rapids strewing only on land that is drawn, space circuits saying what each free-flyer is.

**Part 4 (props).** About 75 props rebuilt across the eight circuits, each rendered and looked at (three helpers did the
looking for seven circuits and found and fixed real faults in what had been built blind: an upside-down tripod, a
backwards radar dish, a crane arm tilted the wrong way, stairs ten metres above their terraces, parts stretched into
walls by height scaling). On top of that every prop and the land now has a SURFACE (texture with relief by material),
shade where parts meet, and lit windows that differ. The house roof the owner caught (skewed) is a true hip roof and
its tiles lie level on every pitch.

**Part 6 (motion).** `tools/motion-audit.mjs` written and run on all eight. Fixed from it: the Frostbite lift (cars went
through the tower arms on an undrawn cable: the cable is drawn on the sheaves, the car hangs on a hanger that clears the
tower; towers now evenly spaced on one gentle arc and turned to the line, as the owner asked), a Solstice balloon
drifting inside the mesa, airships flying through the city. STILL TO JUDGE: see NEXT.md.

**Known gaps against the owner's bar.** The rebuilt props are far better than they were but are not photo-real: most
are still assemblies of simple solids, now textured. The one-off meshes and creatures have not been judged. Triangle
counts over the guide: ziggurat, ruin, brazier, chalet, sampan, totem, hoist, crane, radar. The prop sheet tool draws
without a depth buffer (the game's canvas has none): fix it before trusting a sheet again.
