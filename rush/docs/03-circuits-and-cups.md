# Circuits and cups: how they are added, moved, deleted, and how a cup gets better

These were sections 4b, 4c and 4d of the old HANDOFF.md, written in early December. On 15 December 2026 every statement was
checked against `src/` and the newer documents and the file was rewritten so that it says what is true now. What could not be
checked by reading the source is marked as not verified. Each circuit's own account is in `circuits/<id>.md`; where one of those
says otherwise it is newer and wins.

## 1. What is in the game

Eight circuits in two cups. `src/track/cups.js` is the only place a cup is written down; `node tools/circuits.mjs` lists what
is in the game.

Each line: round, id, name, world file, set piece (`world/shows/<name>.js`), other routes. Checked against the layouts and
`cups.js` on 15 December.

CROSSROADS CUP (`crossroads-cup`, trophy `chalice`)
1. `solstice`, Solstice Circuit. `Solstice.js`. Show `serpent`. Routes: Over the Barrel, Lantern Cut (secret).
2. `frostbite`, Frostbite Peaks. `Frostbite.js`. Show `avalanche`. Routes: Under the Ice (under the lake), The Low Road, The
   Slot (secret).
3. `cinder`, Cinder Crown. `Cinder.js`. Show `dragon`. Routes: The Cutback (rough), Leap of Faith (secret).
4. `starfall`, Starfall Station. `Starfall.js`. Show `convoy`. Routes: The Twin, The Girder (secret).

FRONTIER CUP (`frontier-cup`, trophy `tworoads`)
1. `rapids`, Jade Rapids. `Rapids.js` extends `Monsoon.js`. Show `spouts`. Routes: The Shallows, The Sluice (secret).
2. `wake`, Leviathan's Wake. `Wake.js` extends `Leviathan.js`. Show `breach`. Routes: The Brink, Black Ice (secret).
3. `deeps`, Obsidian Deeps. `Deeps.js` extends `Narrows.js`. Show `deeps`. Routes: The High Road, The Cut, The Whorl, The
   Undertow, The Rooftops (hidden: not drawn as a road).
4. `dreadnought`, Dreadnought Run. `Dreadnought.js` extends `Broadside.js`. Show `broadside`. Routes: The Sump, The Furrow
   (secret).

The names Monsoon Falls, Leviathan Sound, Obsidian Narrows (or "The Narrows") and Broadside Belt belong to four circuits that
no longer exist (section 5). `Monsoon.js`, `Leviathan.js`, `Narrows.js` and `Broadside.js` remain only as the base classes
that the four Frontier worlds extend; they export no `WORLD` and are not worlds of their own.

## 2. Adding, moving, deleting

The owner intends to make many circuits, keep the favourites and throw the rest away, and to move them between cups often.
The code is arranged so that each of those is one small edit. Everything that belongs to one circuit is a file that the build
finds, and it goes when the file goes. Nothing lists them by hand.

What each thing is, where it lives, and what names it:
- A CIRCUIT: `src/track/layouts/<id>.js` (exports `meta`, `build()`, optionally `routes()`; also `layoutOpen()` and `FLEX` for
  the tools). Named by a cup's `tracks` in `track/cups.js`.
- A WORLD (sky, ground, road look, districts, labels, music, scenery class): `src/world/scenery/<Name>.js` exporting `WORLD`;
  its id is the file's name in lower case. Named by a layout's `meta.world`.
- A KIT (the props on routes, in gaps, on open stretches): `src/world/kits/<name>.js` (`props(def)`, `traits`). Named by
  `meta.theme.extras.kit`.
- A SHOW (the set piece): `src/world/shows/<name>.js` (exports `show`). Named by `meta.theme.extras.show`.

How to do each thing:
- **Add a circuit.** Put one file in `src/track/layouts/` (copy an existing one). The file name is the circuit's id. Build. It
  appears in Select Course at once, in a "More circuits" row until a cup names it. Then run `node tools/thumbs.mjs <id>` for
  its picture and build again (without one it gets a gradient in its colours).
- **Put it in a cup, move it, reorder.** Edit the `tracks` list of the cup in `src/track/cups.js`.
- **Delete a circuit.** Delete its file. Build. Cups that named it lose that round (console warning); a cup left empty is not
  shown; saved settings that pointed at it fall back to another circuit. Nothing else to touch.
- **Take a circuit out with everything only it used.** `node tools/retire.mjs <circuit>` MOVES its world, kit, show, the base
  world it grew from and helper modules to `attic/<date>-<id>/` at the same paths. `--dry` shows what would move;
  `--orphans` shelves leftovers after deleting by hand. Putting it back is moving it back and building.
- **Park a circuit without deleting it.** Rename the file to start with `_`.
- **Add, remove or rename a cup.** Edit `src/track/cups.js`. Keep a cup's `id` for as long as it is the same cup: results are
  saved under it. Cups may have any number of rounds.
- **Change a cup's trophy.** `trophy: 'chalice' | 'outlands' | 'tworoads'` in `cups.js`. Designs live in `render/Trophy.js`
  (`TROPHY_DESIGNS`), named for what they are, not for a cup. `outlands` is the one no cup uses now. A cup that names none
  gets the chalice.

**`meta`** (top of each layout file) is everything the game knows about a circuit besides its road:
`name, place, blurb, laps, colors, world, theme, rev, anchors`.
- `world` names the world file it is dressed in. Several circuits may share a world.
- `theme` is what this circuit changes or adds to that world (`extras` for the kit, the show and switches such as `noPiers`,
  `noSpouts`, `noGap`, `pier`; `haze`; `gapClear`; `farRoad`). `themeFor(track)` in `world/themes.js` merges the two.
- `rev`: bump it when the road changes enough that old lap times mean nothing; that circuit's records are cleared on next
  load (not verified by running). A new road should get a new file name rather than reuse an old id.
- `anchors`: `{ 'the name the world's scenery asks for': 'the name this road calls it' }`, for a road that has the landmark
  under another name. Leviathan's Wake uses it (`'Lighthouse Loop': 'The Jawbone'` and two more).

**Nothing compares a feature's name to a word.** Scenery, shows, districts and the road mesh find a set piece through
`featureOf`, `featuresOf`, `isFeature`, `roleOf` and `routeOf` in `track/Track.js`, and all of them honour `meta.anchors`. So a
second layout can wear a world made for the first by saying which of its places is which. A feature renamed for good stays
findable through `FEATURE_AKA` in the same file, or the scenery that dresses it goes missing.

**What survives something missing.** A circuit whose world does not exist is left out with a warning (`game/shared.js`). A cup
with no circuits is not shown. A missing kit or show is simply gone without. A missing prop is a console warning, not a failed
load (`Scatter._batch`). A world's scenery is built in steps round named parts of the road; on a road that lacks one, that step
is cut short with `[scenery] <step> cut short on this circuit: ...` and the load carries on, so a new road can be driven in an
existing world before any scenery is written for it. It looks bare until it supplies the landmarks, by name or through
`anchors`. This was tested in a scratch copy down to one circuit, and with a completely foreign road (early December; not
re-run).

**How it works.** `tools/registry.mjs`, run by the build, writes the four `index.js` files (layouts, scenery, kits, shows) from
what is in those folders, and drops what was kept for circuits that are gone (course pictures, `tools/thumbs.json`,
`tools/check-known.json`, fingerprints). The build prints a `note:` for anything asked for that does not exist and anything
nothing asks for. `track/tracks.js` builds `TRACKS`, `CUPS` and `TRACK_ORDER` (cup order, then circuits in no cup). Node tools
read the same registry. Per-kit behaviour is the kit's `traits` (`pier`, `hoop`, `spout`, `hot`, `coilDrop`), never a test on
its name. To change shared code without changing any world by accident: `node tools/fingerprint.mjs` compares what every
circuit's world is built of with a saved reference; `node tools/dead-code.mjs` lists functions no circuit ever runs.

Before taking a circuit out for good, run the checks with its file renamed to `_name.js`.

## 3. How a cup gets better: the checklist

The Crossroads Cup is the first four worlds rebuilt after a long run of play-testing; the Frontier Cup was then built from the
second four the same way. This is what changed, as a checklist for the next cup. Each line was asked for by the owner at least
once. His later words, where he has said more, are in `02-owner-rules.md` and override the line here.

**Layout**
1. **Wider everywhere, and not one width.** Base half-width 13 m (`W` in `layouts/kit.js`; narrow places 10.5), 17 to 22 on
   big corners, 40 to 46 in open areas, 8 to 8.5 on cannon run-ups and lift climbs.
2. **Each circuit has one open area with a story** (a parade, a frozen lake with a herd crossing, a nest cavern, a freight
   deck). Wide, long, curved, with slow large things moving in it that belong to that world, and boost strips that are
   deliberately off the safe line. THE EARLY TEXT ADDED that the ideal line be marked by studs in the road: he has since said
   the opposite for every circuit: "none of the maps with big open areas should be forcing ugly roads down the middle like this
   itr defeats the whole point, it should feel like a open area to drive and chose your own path". Doing that on every
   open area is open work of his (`NEXT.md`).
3. **Two or three other routes per circuit**, at least one of them hidden. They join and leave as one surface (lanes taper to
   a point, no rim, no white line), every fork has a straight before it and a gantry over it, and each is a different trade
   (shorter but rough, longer but boosted, a gamble). Route times should land within about three seconds of the circuit.
4. **Slaloms are long sweeps** (`snake: [1.5, 20, 22]` over 660 m), never tight flicks, and one a lap at most.
5. **Set-piece geometry is rationed.** At most one corkscrew in the cup's first circuit; pipes, loops and jumps are spread so
   no lap repeats a trick. A redraw is new set pieces, not the old ones in a new order.
6. **Boosts are aimed**, and in a full pipe they are on the walls and roof only (`pipePads` in `layouts/kit.js`).
7. **Bumps are uncovered and visible**; jump gaps have something worth looking at in them and landings show thickness.
8. **The first stretch after the grid is clear**: no obstacles until the field has sorted itself out.
9. **Long flex straights get dressed** (`dress()` in `layouts/kit.js` adds strips to anything of 170 m or more). Check the
   solved flex after any change of heading: `node tools/flex.mjs <id>` prints it.

**Reading the road**
10. **Boost strips are the only moving arrows on the road**, and they are light, never built objects. No painted centre line
    and no painted lane dashes at all (13 December: "more painted dashed lines are weird for a race track to have"); the
    centre is lights.
11. **Section names** show small at the left edge, the name only.
12. **Splits are announced** by structure (gantry, boards), never by paint that could be mistaken for a boost. Roads that
    leave the circuit at the same place share one gantry whose legs are outside all of them (`Extras.forksStep`).

**The world**
13. **Nothing clips the driving envelope.** `node tools/full-audit.mjs <id>` before saying a circuit is clear: rays on to the
    whole lap and every route, roads against roads as well as scenery against roads. `clip-audit` tests vertices only and
    misses big flat things; `ray-audit ... up` lists what hangs over a stretch.
14. **Nothing floats without a reason that can be seen** (`shared/general.md`; `tools/float-audit.mjs`).
15. **Obstacles are thematic and large.** Mammoths, lava crabs, dragons, haulers. If it would be at home in a pinball table
    or an Earth sports hall it does not belong.
16. **One set piece per circuit**, triggered by approach, different in kind from the others (`04b-set-pieces.md`).
    Bar: it has a modelled hero object or a dense simulated mass, it is timed to the player, and it costs nothing when they
    are elsewhere.
17. **Materials look like what they are**: fire, snow, water, lava and ice each have their own treatment
    (`shared/rendering-and-shaders.md`, `shared/water-lava-ice.md`). Nothing is a solid cone: not fire, not water, not exhaust.
18. **Creatures are rigs, not props.** A sliding prop with a bob on it is not acceptable. Since 14 December the bar is
    higher than a rig: animals move as animals, built from reference (`shared/animals.md`).
19. **Ships in space are spaceships.** No funnels, no waterlines, no smoke.
20. **A car's wake on water is two lines from its tyres** and a bow V, not a patch the size of the car.

**How a round goes**
- Build, then the checks in proportion to the change (`05-working-method.md`): for a new or redrawn road that means `sim-test`
  (every route is driven), `race-test`, `full-audit`, `route-gap` for each route, a `cup-test` of the cup, and stills of
  anything new. Stills do not show motion: say so.
- A circuit is not done until its autopilot laps all pass (`tools/sim-test.mjs`).

**Things learned that apply to any cup**
- **A secret line beside an S-bend overlaps the road.** A built route leaves on one side and runs straight; a full-cycle
  `snake` swings to both sides, so for half its length the main road lay on top of the secret one. The main road makes ONE
  bulge away from the route's side: `snake: [0.5, -60, -14]` (half a cycle; negative amplitude is left; negative bank leans
  it into the apex). Check every new route with `node tools/route-gap.mjs <id> <route>`: the worst gap must not be negative.
- **A secret line must be quicker.** `sim-test` prints the seconds by the route beside the seconds by the circuit.
- **An outside line round a bend is only ever further.** Lines that were announced as longer and boosted were 1.5 to 3 s slower; the
  boosted lines are inside lines now.
- **A world dressed for a narrower road needs scaling.** The four base worlds were dressed for a road 18 m wide and the
  roads are 26 m. Anything in a base class drawn to the old width has to be scaled (the frozen wave and the canyon floor were).
- **A road stood on edge reaches down.** At 80 degrees of bank a 26 m road's lower edge is 12.7 m below its centre line.
- **Water lies level, so no bend that is in a river is banked.** A banked river road dips its low kerb under the level river
  beside it. Bends in the water are flat and wide; anything banked, rolled or stood on end is dry and climbs out of the water
  before it rolls. The same goes for a level sea beside the inside of a banked bend.
- **A rotation built from (right, up, forward) is left-handed.** Use (up, right, forward).
- **Anything built after the planting must take its ground before the planting** (in Rapids, `_reserve` marks the occupancy
  grid right after `_land`): an aqueduct was once built through trees that were already there.
- **A cliff has to be the land.** A lofted slab of rock standing in front of a cliff was rejected by the owner as not
  believable (Rapids' Skyfall), and again on Deeps' Firefall ("this terrain is not cohesive with the map").
- **A lap's forks: alongside first, then taper.** On Deeps he said "the roads here do an abrupt taper .. coming in at angles
  just continued into 1 track, instead of going parallel and THEN tapering"; every route there now ends `b.exit(14, 130)`.
  That was said of Deeps; ask before treating it as a rule for other circuits.

## 4. The Frontier Cup (built December 2026)

**The owner's brief (early December, as recorded then; not direct quotations).** The second cup still had every flaw the
first cup had had. Build a new cup from the same four themes and palettes, improved the way the first cup was (the checklist
above), with creative freedom. No prototype work. Specific asks:
- **River:** the road must not be asphalt laid in the river: you drive IN the water, as you drive on the ice of the lake. A
  curtain of water hanging in the air made no sense: water falls. The water itself must wow: currents, particles, noise,
  waterfalls, spouts.
- **Sea ice:** boring; kites on an ice world and a lighthouse with no water make no sense. Complete creative redo of the theme.
- **Canyon:** loved driving into the canyon. But it did not feel like the lava planet: hot-air balloons and Christmas lights
  do not belong (and a balloon would not fly on a planet that hot). People live in the canyon to escape the heat. The canyon
  was not narrow enough. Stop sharing assets between worlds where they make no sense.
- **Battleship:** loved the idea; did not feel or hear the guns boom. Fix that, improve the course.

His verdict on the first version was "amateur hour" (so the old HANDOFF.md recorded it, in quotation marks, in the section
this file was made from; the two words are not in the day logs): the roads had kept the old laps corner for corner. All four
were redrawn, and several of the checklist lines above (one slalom a lap, nothing a cone, spaceships, rigs, a redraw is new
set pieces, roads audited against roads, the wake) came out of that.

**The four circuits as they stand in the layouts today** (lap lengths from `node tools/flex.mjs`):
- **Jade Rapids** (`rapids`, 9.0 km, anticlockwise): Floating Market straight off the line, Heron Bend, The Weir (a jump up a
  dam, against the current), Veil Wall, Lotus Loop into Mangrove Twist, Oxbow, Skyfall, Log Flume, Cloud Tarn, The Leap, then
  home up The Rapids and the Stepping Stones. The terrain fixes one thing: Skyfall, then tarn and flume, then the Leap back
  off the same escarpment. Details and the owner's words: `circuits/rapids.md`.
- **Leviathan's Wake** (`wake`, 10.3 km): Breach Bay's two hops first, The Great Wave (it must stay a right-hander: its
  profile is one-sided), The Colossus, The Tusks, The Pack (the open area), The Blowholes, Thin Ice, Floe Sweep, Tusk Twist,
  Berg Ramp, Crevasse Field, The Crevasse, The Jawbone, The Blue Room, The Icebreaker. `circuits/wake.md`.
- **Obsidian Deeps** (`deeps`, 12.5 km, clockwise): REBUILT FROM NOTHING on 9 December and reshaped several times since;
  nothing the early text said of its lap (Whirligig Hairpin, Hollowtown, Chain Loop, Slot Twist, Broken Span, the show
  `pour`, The Rimwalk, The Dry Wash) is in the game. Today: The Drop, Kings' Gate, Spitfire Coils, The Blowhole, The Weave, The
  Gorge, Cinder Steps, The Cauldron, The Firefall, The Bazaar, Smelter's Elbow, Kiln Rollers, The Great Wheel, The
  Sidewinder, The Cinderback, The Updraft, Homeward Bend. `circuits/deeps.md`.
- **Dreadnought Run** (`dreadnought`, 10.1 km, clockwise): Catapult off the carrier, Gun Deck (the open area; show
  `broadside`), Keelhaul (once round the hull, `b.orbit`), Conning Loop, Bow Gun on to the asteroid, The Borehole, Crater Rim,
  Impact Basin, The Auger (`b.helix`, once round a drill shaft), Regolith Rollers, Ejecta Field, Escape Velocity, Tractor
  Beam, Recovery Turn and on to the carrier's stern. `circuits/dreadnought.md`.
  THREE THINGS OLDER NOTES GET WRONG ABOUT IT (each checked in the code on 15 December): its other routes are The Sump
  (announced as tighter and boosted) and The Furrow (secret); there is no route called The Lip. Its carrier is NOT Broadside's model
  unchanged: `Dreadnought.js` defines its own `carrier`, which ends where her catapult does (Broadside Belt's ran on 140 m
  with a prow standing up into the flight). And the owner HAS driven this cup: he drove it in early December (his verdict
  and what came of it are below and in the circuit's file); what is true is that nothing of his about Dreadnought is on
  record since then but the choice of its picture. It is a night circuit (sky `armada`, `night: true`): an early note that
  none of the Frontier circuits is a night is wrong.

**One river (Jade Rapids).** The owner: the water driven on did not blend with the river round it, did not seem to flow the
same way, and strips and arrows were hard to see on it. As built:
- `FLAG.RIVER` rows of the road are drawn as water by `TrackMesh` with `render/Water.js`. The road's water and the scenery's
  river are the same shader with the same numbers (`look.river` in the world), the same clock (`RapidsScenery._oneClock`), the
  same light (`_lightRoad`) and the same coordinates: `riverCoord(track, look)` in `TrackMesh.js` gives metres along the lap.
  `look.river.flip = [feature, samples]` is where the current turns round: against the lap before it, with it after.
- The river is as wide as the road. `bankOff = 6` puts the terrain's banks 6 m outside the kerb.
- `RapidsScenery.riverPath` lays the river: the road's own surface where it is wet; under dry stretches at the level it had;
  straight under a loop; under a jump from the foot of the fall to the landing, at the lower level.
- On water a boost strip gets a dark mat under it (additive light on bright water is invisible), except a launcher's
  full-width runway, which is chevrons of light on the water with no mat (`addStrip(..., bare)` in `TrackMesh._buildPads`).
- The high river stands on something: at Skyfall the land itself comes up under the climb (`landLift` in `Rapids.js`, through
  the `lift` hook in `Terrain.js`); The Leap is a stone aqueduct on arches. `node tools/high-shot.mjs <id>` finds and
  photographs any river road high over the ground.
- The river road has a visible edge: a mossed stone weir along both kerbs with lantern stakes (`_weir`). Prayer flags hang
  from guyed masts stepped in the bank or the river bed (`_prayerline`). Boats use `float:<scale>` in the animation table (a
  few centimetres of heave) in place of `bob`, which lifted a big boat metres. The big trees are its own (`kapok`).

**Shared machinery the cup brought** (how each works is in the file named):
- Water, one system for every river, fall and spout: `render/Water.js` (`waterMaterial`, `fallMaterial`, `shoreMaterial`,
  `plungeMaterial`, and `WaterInteraction`, a map 144 m across that follows the camera and takes stamps from whatever goes
  through the water). Cars' wakes are written by `game/Wakes.js`. `shared/water-lava-ice.md`.
- Exhaust: `render/Plume.js`, every engine in a world as one instanced mesh.
- Creature rigs: `world/Creatures.js` (`turtle` on Jade Rapids, `fin` on Leviathan's Wake). An obstacle whose `kind` is one
  of these is handed to its rig instead of being drawn as a prop. The third rig in that file, `drake`, was made for the old
  Deeps' town square and NO LAYOUT HAS A `drake` OBSTACLE NOW (the rebuilt market was asked for with no people or animals:
  recorded on 9 December, not a quotation). `world/Crabs.js` is the older rig for Cinder's crabs; `world/Beasts.js` is the
  leviathan model. `node tools/beast-shot.mjs <track>` photographs them. All of them now fall under the animal rule and are
  to be assumed failing until he passes them; every animal in the game is listed in `shared/animals.md`.
- Rivals joining or leaving a side road keep their position and are steered in (`_wide` in `game/AI.js`);
  `node tools/jump-test.mjs <id>` watches for one-frame sideways jumps.
- Twisted road (a corkscrew): quads are cut along the valley diagonal so wheels do not sink into a ridge (`twistUp` in
  `TrackMesh`).

**Not verified, and known leftovers** (from the early December status; none re-checked on 15 December unless it says so)
- Route times, and the figures for how much quicker a route is, are the simulator's test driver's, not a person's.
- Jade Rapids and Dreadnought Run take their districts and loading labels unchanged from `Monsoon.js` and `Broadside.js`
  (checked in the source: their `WORLD` spreads the parent's). Parts new to those laps have no district text.
- The Shallows (Rapids) was about 1 s slower than the road for the test driver. A 0.4 m overlap of river water on The Sluice
  where it leaves the road. 0.6 m of the frozen wave over the outer 2 m of the Great Wave's last few metres.
- Falling water is still a surface, not a volume. The owner wanted ALL ice like the lake's: translucent, textured, cracked
  (where that stands for each circuit is in `circuits/wake.md` and `circuits/frostbite.md`).
- The early text described the Colossus on Leviathan's Wake as an animal the road climbs and drives along. The code today
  says otherwise: the road stands on its own piers and the animal lies woven under and beside it (`world/Colossus.js`).

## 5. History, kept because old names turn up

- The **Concord Cup** (the first four circuits as first drawn) was retired in December 2026: the Crossroads circuits replaced
  them and took their names and ids (`solstice2` became `solstice`, and so on), their cup moved to first place and took the
  chalice. `_migrateRecords` (`game/Loading.js`) moves each player's records across once. Old notes that say Solstice II,
  Frostbite II or `frostbite2` mean today's `solstice`, `frostbite`. Retiring them by hand took an hour of edits in a dozen
  files; that is why section 2 exists.
- The **Outlands Cup** (Monsoon Falls, Leviathan Sound, Obsidian Narrows, Broadside Belt) is gone: its four layout files are
  deleted and it is out of `cups.js`. The Frontier Cup is the second Grand Prix. The `outlands` trophy design stays in
  `render/Trophy.js`, unused. Every offer in older notes to carry a fix over to those four circuits is void.
- So first cup, second cup and third cup in old notes are not today's order: today the first is Crossroads and the second
  is Frontier, and there is no third.
- `README.md` in the project folder still says twelve circuits in three cups, says the Outlands Cup is kept, and lists the
  old ids in its checks. It is stale on those points and others (the full list is in `shared/tools-and-testing.md`).
