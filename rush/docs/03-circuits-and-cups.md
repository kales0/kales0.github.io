# Circuits and cups: how they are added, moved, deleted, and how a cup gets better

(Sections 4b, 4c, 4d of the old HANDOFF.md.)

## 4b. From Grand Prix 1 to Grand Prix 3: how a cup gets better

Grand Prix 1 (Concord) was the original; it has since been retired (see 4c) and Grand Prix 3 (Crossroads), the same four worlds rebuilt after a long run of play-testing, is now the first cup. This is what changed, as a checklist for redoing Grand Prix 2 (Outlands). Each line was asked for by the owner at least once.

**Layout**
1. **Wider everywhere, and not one width.** Base half-width 13 m (was 10.5), 17 to 22 on big corners, 40 to 46 in open areas, 8 to 8.5 on cannon run-ups and lift climbs.
2. **Each circuit has one open area with a story** (a parade, a frozen lake with a herd crossing, a nest cavern, a freight deck). Wide, long, curved, with the ideal line marked by studs in the road, slow large things moving in it that belong to that world, and boost strips that are deliberately *off* the safe line.
3. **Two or three other routes per circuit**, at least one of them hidden. They join and leave as one surface (lanes taper to a point, no rim, no white line), every fork has a straight before it and a gantry over it, and each is a different trade (shorter but rough, longer but boosted, a gamble). Route times should land within about three seconds of the circuit.
4. **Slaloms are long sweeps** (`snake: [1.5, 20, 22]` over 660 m), never tight flicks.
5. **Set-piece geometry is rationed.** At most one corkscrew in the cup's first circuit; pipes, loops and jumps are spread so no lap repeats a trick.
6. **Boosts are aimed**, and in a full pipe they are on the walls and roof only.
7. **Bumps are uncovered and visible**; jump gaps have something worth looking at in them and landings show thickness.
8. **The first stretch after the grid is clear**: no obstacles until the field has sorted itself out.
9. **Long flex straights get dressed** (`dress()` adds strips to anything over 170 m). Check `b.flex` after any change of heading: `node tools/lake-check.mjs <id>` prints it.

**Reading the road**
10. **Boost strips are the only moving arrows on the road.** Guidance is studs. No painted centre line, sparse faint dashes.
11. **Section names** show small at the left edge.
12. **Splits are announced** by structure (gantry, boards), never by paint that could be mistaken for a boost.

**The world**
13. **Nothing clips the driving envelope.** Run `tools/clip-audit.mjs` after any scenery or layout change; it misses long thin beams, so also look.
14. **Nothing floats without a reason** (flags have buoys, stands hover on visible engines).
15. **Obstacles are thematic and large.** Mammoths, lava crabs, dragons, haulers. If it would be at home in a pinball table or an Earth sports hall it does not belong.
16. **One set piece per circuit**, triggered by approach, different in kind from the other three (section 6, *Set pieces*). Bar: it has a modelled hero object or a dense simulated mass, it is timed to the player, and it costs nothing when they are elsewhere.
17. **Materials look like what they are**: fire, snow, water and ice each have their own treatment (section 6).

**How a round goes**
- Build, then `sim-test` (every route is driven), `race-test`, `clip-audit`, a `cup-test` of the cup, and stills of anything new. Stills do not show motion: say so.
- Keep a renamed feature findable (`FEATURE_AKA`) or the scenery that dresses it will go missing.
- When a replacement string in a one-line edit ends in a `//` comment, the rest of that line is commented out. This broke the particle uploads once and a trigger twice. Put comments on their own line.

## 4c. Circuits and cups: adding, moving, deleting

The owner intends to make many circuits, keep the favourites and throw the rest away, and to move them between cups often.
The code is arranged so that each of those is one small edit. **Nothing in the game names a circuit or a cup except the two
places below.**

| To do this | Do this |
|---|---|
| **Add a circuit** | Put one file in `src/track/layouts/` (copy an existing one). The file name is the circuit's id. It exports `meta`, `build()` and optionally `routes()`. Build. It appears in Select Course at once. |
| **Put it in a cup, move it, reorder** | Edit the `tracks` list of the cup in `src/track/cups.js`. |
| **Delete a circuit** | Delete its file. Build. Cups that named it lose that round (console warning); a cup left empty is not shown; saved settings that pointed at it fall back to the first circuit. Nothing else to touch. |
| **Park a circuit without deleting it** | Rename the file to start with `_`. |
| **Add / remove / rename a cup** | Edit `src/track/cups.js`. Keep a cup's `id` for as long as it is the same cup: results are saved under it. Cups may have any number of rounds. |
| **Change a cup's trophy** | `trophy: 'chalice' | 'outlands' | 'tworoads'` in `cups.js`. Designs live in `render/Trophy.js` (`TROPHY_DESIGNS`), named for what they are, not for a cup. `tworoads` is unused and in hand for the next cup. |
| **See what is in the game** | `node tools/circuits.mjs` |

**`meta`** (top of each layout file) is everything the game knows about a circuit besides its road:
`name, place, blurb, laps, colors, world, theme, rev, anchors`.
- `world` is the scenery and sky it is dressed in: a key of `THEMES` in `world/themes.js`. Several circuits may share a world.
- `theme` is what this circuit changes or adds to that world (`extras` for routes/obstacles/the set piece, `haze`, `gapClear`…). `themeFor(track)` merges the two; the game never reads `THEMES[id]` directly.
- `rev`: bump it when the road changes enough that old lap times mean nothing; that circuit's records are cleared on next load. **A new road should get a new file name rather than reuse an old id.**
- `anchors`: `{ 'Name the world's scenery asks for': 'Name this road calls it' }`, for a road that has the landmark under another name.

**Worlds and landmarks.** A world's scenery is built in districts round named parts of the road (the lake, the loop). On a
road that lacks one, that district is left out with a console warning (`[scenery] _lake left out…`) and the load carries
on, so a new road can be driven in an existing world before any scenery is written for it. It will look bare until it
either supplies the landmarks (by name or through `anchors`) or the world's scenery is taught about it. This was tested
with a completely foreign road: it loads and drives; it is not pretty.

**How it works.** `tools/registry.mjs` (run by the build) writes `layouts/index.js` from the folder's contents;
`track/tracks.js` builds `TRACKS`, `CUPS` and `TRACK_ORDER` from that and `cups.js` (cup order, then circuits in no cup).
`Game.js` drops any circuit whose world does not exist. Node tools read the same registry.

**History.** The Concord Cup (the first four circuits as first drawn) was retired in December 2026: the Crossroads
circuits replaced them, took their names and ids (`solstice2` became `solstice`, and so on), their cup moved to first
place and took the chalice. `Game._migrateRecords` moves each player's records across once. Notes below that say
"Solstice II", "Frostbite II" or `frostbite2` mean today's `solstice`, `frostbite`. The old layouts are only in source
archives from before that date. Retiring them by hand took an hour of edits in a dozen files; that is why the above exists.
Before taking a circuit out for good, run the tests in section 6.8 with its file renamed to `_name.js`.

## 4d. The Frontier Cup (built December 2026; not yet driven by the owner)

**Brief (owner, December 2026).** Outlands still has every flaw the first cup had. Keep Outlands as it is and build a new
cup in the third slot from the same four themes and palettes, improved the way Concord became Crossroads (checklist 4b),
with creative freedom. No prototype work. Specific asks:
- **River (Monsoon Falls):** the road must not be asphalt laid in the river: you drive *in the water*, as you drive on the
  ice of the lake. The "water curtain" made no sense, water hanging in the air: water falls. The water itself must wow:
  currents, particles, noise, waterfalls, spouts.
- **Sea ice (Leviathan Sound):** boring; kites on an ice world and a lighthouse with no water make no sense. Complete
  creative redo of the theme.
- **Canyon (Obsidian Narrows):** loved driving into the canyon. But it did not feel like the lava planet: hot-air balloons
  and Christmas lights do not belong (and a balloon would not fly on a planet that hot). People live in the canyon to
  escape the heat. The canyon was not narrow enough. **Stop sharing assets between worlds where they make no sense.**
- **Battleship (Broadside Belt):** loved the idea; did not feel or hear the guns boom. Fix that, improve the course.

**Design.**
| id | Name | World key | From | Hook | Set piece (`Shows.js`) |
|---|---|---|---|---|---|
| `rapids` | Jade Rapids | `rapids` | monsoon | you drive in the river | `spouts`: waterspouts along The Rapids; car spray on all water |
| `wake` | Leviathan's Wake | `wake` | leviathan | the sea ice is breaking up; leviathans under it | `breach`: a leviathan goes over each hop of Breach Bay ahead of the car |
| `deeps` | Obsidian Deeps | `deeps` | narrows | a river of fire in a slot canyon, a market where it widens, three ways on (twice) and the roofs: rebuilt from nothing, see 4o | `deeps`: the Kings open their eyes and pour, the vents throw boulders over the road, the furnace is tapped, the old bridge falls ahead of you, freight sleds cross over the market |
| `dreadnought` | Dreadnought Run | `dreadnought` | broadside | along a battleship as it fires | `broadside`: each turret fires as the car draws level |

Cup: `frontier-cup`, "Frontier Cup", trophy `tworoads`, third in `cups.js`. Each new world is a theme entry spread from
its Outlands world with its own Scenery subclass where the dressing changes, so Outlands is untouched. Each has an
extras kit in `Extras.js` named after the world.

**What was built, circuit by circuit.**
- **dreadnought** (`layouts/dreadnought.js`, world = Broadside's scenery unchanged): Gun Deck open area with the scenery's
  own twelve turrets as obstacles, The Lip (outer line), The Furrow (secret), kit `dreadnought`, show `broadside` (turrets
  hold fire, then fire as the car draws level; `booms` with `big` → `audio.broadside`, shake, flash).
- **rapids** (`RapidsScenery extends MonsoonScenery`): `FLAG.RIVER` rows are drawn as water by `TrackMesh` with
  `render/Water.js`; the river is at road level; the Veil is a real fall; reed and rock banks (each placed clear of the road
  by its own radius); Floating Market lagoon (sampans, shrine turtles), The Shallows, The Sluice; show `spouts`.
- **deeps** (`DeepsScenery extends NarrowsScenery`): `canyonHalf = 31` (the parent's canyon is 62, and now reads the width
  from `this.canyonHalf`); a `SWAP` table in `begin()` replaces what the Narrows hung in the air (lantern lines → one shade
  sail in three; balloon stands → scaffold tower stands; balloons → nothing); `_across` strings nothing over rollers;
  `_pyre` adds lava tubes breaking out of the canyon walls (the `lava` mode of `waterMaterial`) and smoking volcanoes on the
  horizon. Hollowtown square is the open area (cisterns, water drakes), The Rimwalk, The Dry Wash, show `pour`.
- **wake** (`WakeScenery extends LeviathanScenery`, a new theme on the old Sound): no port, kites, bunting or lighthouse.
  `_land` installs `this.shape` (a hook the parent's height function now calls): the ice sheet is broken into the strip
  of floe the road stands on, drifting floes and open water, and where nothing needs the ice (`keep[]`) the leads run
  under the road and it crosses on its piers. The grid is under the ribs of a skeleton (`ribarch`, `vertebra`, a jawbone
  `gantry`); the loop on the Table (now "The Jawbone") stands inside a whole one (`rib` rings either side of the loop's
  plane, spine over the top, neck down to a `skull`, tail down to the ice). Blowholes replace the geysers; leviathans
  (`world/Beasts.js`, one model, also used by the show) roll in the leads near the road; stands on pinnacle bergs replace
  the balloon floes. The Pack is the open area (sea ice: ridges, fins), The Brink, The Lead (a secret channel of open
  water, drawn with the river shader), show `breach`. The frozen wave is scaled to the road's width (`KW`), and the road
  climbs 4 m on to it so its lower edge clears the ice.

**Things learned here that apply to any cup.**
- **A secret line beside an S-bend overlaps the road.** A built route leaves on one side and runs straight; a full-cycle
  `snake` swings to both sides, so for half its length the main road lay on top of the secret one (found by
  `tools/clip-audit.mjs` as "road furniture" hits, measured by the new `tools/route-gap.mjs`). The main road now makes
  ONE bulge away from the route's side: `snake: [0.5, -60, -14]` (half a cycle; negative amplitude is left; negative bank
  leans it into the apex). Check every new route with `route-gap.mjs`: worst gap must not be negative.
- **A secret line must be quicker.** `sim-test` prints "N s by the route, M s by the circuit". With a 44 m bulge the secret
  lines were slower; at 60 m and with a second boost strip they are about half a second quicker.
- **The Outlands worlds were dressed for a road 18 m wide.** The Frontier roads are 26 m. Anything in a parent scenery
  class drawn to the old width needs scaling (the frozen wave did; the canyon floor did).
- **A road stood on edge reaches down.** At 80° of bank a 26 m road's lower edge is 12.7 m below its centre line.
- `tools/sim-test.mjs`: a lane that is carried into a side road now drives the middle of it (it used to hold its lane
  offset and drive off the edge of a 13 m road).

**Second pass (same day): the roads redrawn.** The owner drove the first version and said, rightly, that circuits 1 and 2
felt the same as their Outlands originals with new paint: the first pass had kept each Outlands road corner for corner and
added to it. All four were then redrawn (`rev: 2` on each, so old lap times are cleared):
- **rapids**: the other way round (anticlockwise). Market straight off the line, Heron Bend, the Weir (a jump *up* a dam,
  against the current), Veil Wall, a jink, Lotus Loop straight into Mangrove Twist, Oxbow, Skyfall, Log Flume, Cloud Tarn as a
  180° lake shore, a long run to the Leap, then home north up the Rapids and the Stepping Stones. The Monsoon terrain fixes
  one thing only: Skyfall, then tarn and flume in either order, then the Leap heading back off the same escarpment.
- **wake**: Breach Bay first, the Great Wave, Growler Alley (two chicanes), the Pack, the Blowholes, a flat bend with The
  Brink inside it, Thin Ice, Floe Sweep, Tusk Twist, the Berg Ramp (a climbing banked bend, 84 m up), Crevasse Field, The
  Crevasse (a jump; `WakeScenery` splits the berg under it), the Jawbone, the Blue Room down to the sea, the Icebreaker.
  The Great Wave must stay a right-hander (its profile is one-sided).
- **deeps**: clockwise. Whirligig Hairpin first (The Rimwalk inside it), Mesa Sweep, the Drop straight into the Chain Loop
  and Slot Twist, Lamplight Wall and the Overhang, Hollowtown, Smelter's Elbow, Kiln Rollers, the Aqueduct, Broken Span,
  the Updraft. Everything between the Drop and the Updraft is in the canyon and can be in any order.
- **dreadnought**: clockwise. The ship as before, then the Borehole, Crater Rim (The Sump inside it), Impact Basin, **The
  Auger** (`b.helix`, once round a drill shaft: `DreadnoughtScenery` builds the shaft and cuts the trench), rollers, Ejecta
  Field, Escape Velocity, a diagonal through the Tractor Beam, the Recovery Turn, and dead level on to the carrier's stern
  six metres up, over the tractor emitter that stands on her centre line.

**One river (rapids).** The owner: the water driven on did not blend with the river round it, did not seem to flow the
same way, and strips and arrows were hard to see on it. Now:
- The road's water and the scenery's river are the same shader with the same numbers (`look.river` in the theme), the
  same clock (`RapidsScenery._oneClock`), the same light (`_lightRoad`) and the same coordinates: `riverCoord(track, look)`
  in `TrackMesh.js` gives metres along the lap, and both meshes carry it in a `wp` attribute (`waterMaterial({ metres })`).
  `look.river.flip = [feature, samples]` is where the current turns round: against the lap before it, with it after.
- The river is as wide as the road. `bankOff = 6` puts the terrain's banks 6 m outside the kerb (the parent's river is 62 m
  wide whatever the road does); the scenery's ribbon is the road plus 10 m (1.5 m where a built route runs alongside).
- **Water lies level, so no bend that is in the river is banked.** A banked river road dips its low kerb under the level
  river beside it (this was most of the "clipping" on that circuit). Bends in the water are flat and wide; anything
  banked, rolled or stood on end is `dry` and climbs out of the water *before* it rolls.
- `RapidsScenery.riverPath` lays the river: the road's own surface where it is wet; under dry stretches at the level it
  had (lower if the road above comes down to it); straight under a loop; under a jump from the foot of the fall to the
  landing, at the lower level.
- On water a boost strip gets a dark mat under it (`_buildPads`: additive light on bright water is invisible) and the
  guide studs are half as big again and buoy orange (`_buildStuds`).

**`tools/full-audit.mjs <id>`: use this, not clip-audit, before saying a circuit is clear.** Rays on to the whole lap and
every route, face-accurate, 30 s a circuit. It found what the vertex audit and the eye had missed, in every circuit:
- things the parent world sized for a road 18 m wide (the canyon's roof and wall slabs, the icebreaker's bow and towers,
  the frozen wave's ends, the ice tube round a pipe that is opening out, dragonflies that circle 20 m from the centre line);
- a level sheet (river, sea) over the low side of a banked road, or over an *inside* line on a banked bend (The Brink was
  4 m under the sea: the bend is now all but flat);
- rock laid along the road's path where the road is rolling on to a wall, rather than along the wall;
- a carrier with a 4 m dome on the centre line of its stern, and a deck the road came up through from below;
- a rotation built from (right, up, forward), which is left-handed (use up, right, forward).
All four Frontier circuits now report nothing but their own obstacles. `ray-audit … up` over every jump and run of
rollers finds only the hoops in the jumps. **The four Outlands originals still have one intrusion each** (veil rock,
icebreaker bow, a roof slab, the carrier's emitter): they were left alone, as asked.

**Side lines.** An outside line round a bend is only ever further: every "Longer · boosted" line was 1.5 to 3 s slower.
They are now inside lines ("Tighter · boosted"): about level with the road for the test driver, which does not use the
strips. Secret lines are 0.2 to 0.7 s quicker.

**Status**
- [x] all four: `sim-test` 8/8 (every route), `full-audit` clear, nothing over rollers or jumps, `route-gap` ≥ 0,
  `cup-test` on all three cups, boot and menu checks.
- [ ] NOT seen in motion or on a real GPU. Flat river bends at speed, the Auger, the climbing bend on to the berg and the
  carrier approach are new shapes nobody has driven. Set pieces are judged from stills (the breach's spray was not visible
  in them).
- [ ] The Shallows (rapids) is still about 1 s slower than the road for the test driver.
- [ ] Rapids districts and loading labels are Monsoon's; the new parts (the Weir, Growler Alley, the Crevasse, the Auger,
  Recovery Turn) have no district text.
- [ ] Dreadnought's ship and carrier are Broadside's models unchanged.

### 4d-2. After the owner drove it (same month): what changed, and the rules that came out of it

The owner's verdict on the first Frontier Cup was "amateur hour". These are now rules for every world:

- **One slalom a lap, at most, and its curves wide.** They feel bad to drive. Everything else that was a chicane or an S is a straight with something on it, or a set piece.
- **Nothing is a solid cone.** Not fire, not water, not exhaust. Fire and water are shaders or particles that behave like the thing; see `render/Water.js` and `render/Plume.js`.
- **Ships in space are spaceships.** No funnels, no waterlines, no smoke. (Dreadnought Run has its own props for this; Broadside Belt still has the old ones, and the owner has not been asked about carrying it over.)
- **Creatures are rigs, not props.** The magma crabs were the standard; `world/Creatures.js` now holds three more (below). A sliding prop with a bob on it is not acceptable.
- **A redraw is new set pieces, not the old ones in a new order.**
- **The audit must look at roads against roads**, not only scenery against roads (`full-audit.mjs` does both now).
- **A car's wake is two lines from its tyres**, not a patch the size of the car.
- **A dash lies along its line.** Where the guide line crosses the road, each dash is turned to the line's own direction (`stud(…, slope)` in `TrackMesh._buildStuds`); dashes that all point down the road on a diagonal read as a staircase.

**Water (`src/render/Water.js`).** One system for every river, fall and spout. Two 256² tiling textures are baked on the CPU at start (normal + height + noise; foam web + caustics). The surface shader flow-maps the normals (two phases half a cycle apart, as Valve's flow maps do), lights them against the sky cube and the sun, shows a bed through the water by depth (Beer–Lambert, caustics, parallax), and puts foam where the foam map says and where the water is falling. `WaterInteraction` is a 512² map, 144 m across, that follows the camera: each frame it decays, spreads, and has stamps added to it (`world.waterStamps` / `scenery.waterStamps`, flat `[x, z, radius, strength]`). Cars write a line per tyre (Game.js); turtles, spouts and the Veil's foot write theirs. `fallMaterial` is the same water falling: strands, torn at the lip, for curtains (the Veil, Skyfall) and columns (spouts). The river on the road is opaque (it used to show the world through the pipe walls).

**Exhaust (`src/render/Plume.js`).** Every engine in a world as one instanced mesh: two thin shells per engine, additive, faded by facing so there is no outline, shock diamonds, flicker and breathing in the shaders. No `pow()` in the fragment shader: a zero base came back as NaN (black specks) in the headless renderer.

**Creatures (`src/world/Creatures.js`).** `drake` (Obsidian Deeps: six planted legs in two tripods, IK knees, swinging spine, tail, a head that watches cars), `turtle` (Jade Rapids: four rowing flippers driven by distance travelled, neck and head, a wake in the foam map), `fin` (Leviathan's Wake: a calf porpoising under the ice, fin, flukes, the plates round its hole shoved up ahead of it). An obstacle whose `kind` is one of these is handed to its rig instead of being drawn as a prop. `node tools/beast-shot.mjs <track>` photographs them (use `Q=med`: at high quality the headless renderer is too slow for the simulation to advance).

**Leviathan's Wake: the Colossus.** Growler Alley is gone. In its place the road climbs the tail of a sleeping bull leviathan, runs along its back over three knuckles of spine (rollers), and jumps 180 m off its brow between the tusks. The animal is lofted to the road (`_colossus` in `scenery/Wake.js`): its back is 1.5 m under the deck all the way, so it cannot clip or leave the road hanging. The floe is held at its own level round it (`shape` in `_land`), or the ice climbs with the road and buries it. Its eyes blink, its flank lights pulse, its flukes lift and fall. The lap is 9.59 km; flex D (the Table) is 310 m, which is long.

**Dreadnought Run.** The asteroid is round (`roundRock`): the top rolls to a waist, an underside on the same grid meets it there (`out`/`snap` in `Terrain.js` trim both along the outline, not the grid), and the ground level is every stretch of road weighed by nearness rather than the nearest one's (which left a cliff). Loaders and shells are off the gun deck; the jets beside jumps are off (`noSpouts`); the cannon sound was rebuilt (crack, bark, punch, sub, echoes).

**Other fixes.** AI rejoining from a side road used to jump 5 to 7 m forward (`AI.js` now locates itself on the main road exactly). The Jawbone loop no longer passes through its own way in. Obsidian Deeps' mesa road no longer hangs over the canyon.

**Status after this round**
- [x] all four: `sim-test` 8/8, `full-audit` (only obstacles reported, and one 0.4 m overlap of river water on The Sluice where it leaves the road), all three cups, boot, menu.
- [ ] NOT seen in motion or on a real GPU. The cannon sound cannot be heard here at all.
- [ ] Leviathan's Wake has one new set piece; the Table is now a long straight (flex D 310 m plus Crevasse Field) and wants a second.
- [ ] The Colossus is one piece: its body does not breathe (the road is on it).
- [ ] Broadside Belt (Outlands) still has the funnel, the cone flames and the slab asteroid.

### The Outlands Cup is going away

The owner will delete the Outlands Cup once the Frontier Cup replaces it. Do no work on its four circuits (Monsoon Falls, Leviathan Sound, The Narrows, Broadside Belt) for their own sake: no carrying fixes over, no asking whether to. Their scenery files are still the parents of the Frontier worlds, so a change to shared code there is fine when a Frontier circuit needs it, and they must go on building until they are deleted. The offers elsewhere in this document to carry things over to them (trees, funnels, cone flames, the slab asteroid, the objects left in their roads) are withdrawn.

### 4d-3. Third round the same day (the owner playing through and reporting as he went)

- **Floating things are checked for now.** `node tools/float-audit.mjs <id>` lists every placed prop whose lowest point is clear of ground, road and water. It did not exist before, which is why strings of flags, a mill hut on a slope and reeds beside a river carried in the air all got through. It reads props only (not one-off meshes) and cannot tell what is meant to be in the air: read its list.
- Prayer flags (Monsoon and Rapids) hang from guyed bamboo masts stepped in the bank or the river bed (`_prayerline`), and sag. Mill huts and stilt houses have stilts long enough for any slope. Quay stands stand on braced piles. Fork gantries' legs go down 16 m, not to road level.
- Boats: `float:<scale>` in LIFE (a few centimetres of heave, a little roll) in place of `bob`, which lifted a big boat metres.
- Jade Rapids' big trees are its own (`kapok` in Rapids.js): round trunk, buttresses, limbs, a crown of pads; `crown:<h>` moves only the crown. Monsoon Falls still has the old tree and the old sway: ask before carrying it over.
- The river road has a visible edge: a mossed stone weir along both kerbs with lantern stakes (`_weir`).
- Falling water: each strand has its own phase (no stripes), one speed down the whole slope, darker between strands. Still a surface, not a volume: that is owed.
- The sun's glint on water is capped and fades with distance (a guess at the "flickering blue lights": not reproduced here).
- Dashes on a guide line are turned to lie along the line.
- A car's wake: a line per tyre plus a bow V off the front tyres (the lines alone are behind the chase camera).
- Log Flume strips are only where there is wall (it is open above 100°).
- Leviathan's Wake: no plain smooth ice (`look.packIce`): every icy row is the lake's ice, and the Pack is that in plates with water between (`uPack` in LAKE_FRAG). The Great Wave is 44 m of wall (was 26). Scenery ice (bergs, hummocks, the wave itself) is still flat-shaded: the owner wants ALL ice like the lake's, translucent, textured, cracked. Owed.
- Twisted road (a corkscrew): quads are cut along the valley diagonal so wheels do not sink into a ridge (`twistUp` in TrackMesh).
- Rivals joining or leaving a side road keep their position and are steered in (`_wide` in AI.js); `node tools/jump-test.mjs <id>` watches for one-frame sideways jumps.
- Dreadnought Run: 200 m of level road before the Sump leaves and 200 more before the crater (a fork is seen coming). Cannons are silent while the scores are up.
- Obsidian Deeps' volcanoes erupt (ash column, fire fountain, crater glow).
- Trophy camera pulled back: tall trophies lost their tops.
- The high river on Jade Rapids stands on something. Skyfall: the land itself comes up under the climb (`landLift` in Rapids.js, through the new `lift` hook in Terrain.js; the ceiling grid keeps ground below the LOWEST road in a cell, which under a near-vertical road is its foot, so the cliff used to stop short and the river climbed through the air). A first try, a lofted slab of striped rock standing in front of the cliff, was rejected by the owner as not believable: a cliff has to be the land. All that is built now is a thin ragged rib of cliff-coloured rock under the water and boulders down both flanks (`_carry`). The Leap: from the lip to the foot of the landing it is a stone aqueduct, a trough on arches, two tiers where it is tall, with masonry down to the arch tops on the ramp. `node tools/high-shot.mjs <id>` finds and photographs any river road high over the ground.
- Two lessons from the aqueduct. (1) Its trough was built inside out (the ring of a `_loft` profile must go the same way round as the others: over the top left to right, back along the bottom) and nothing of it showed; I reported the wedges over the arches as filled from a small far still without seeing that. Look closely, from the side, before saying a thing is there (`free-shot.mjs` takes `r<right>,<up>,<forward>` offsets and `@n` look-ats for this). (2) Anything built after the planting must take its ground BEFORE the planting (`_reserve` marks the occupancy grid right after `_land`): the first aqueduct was built through the trees that were already there.
- The cliff at Skyfall is no longer one flat face: `landLift` puts the plateau back round the climb, leaves a chute where the river runs, and stands buttresses out from the wall in three benches. It only does this round the climb (`al < N + 50`): further on the road comes down again, and restoring the plateau there buried it (the audit caught that).
- Known and not fixed: 0.6 m of the frozen wave over the outer 2 m of the Great Wave's last few metres (full-audit, wake 1005:20); 0.4 m of river over The Sluice's junction.
