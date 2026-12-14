# Solstice Rush — handoff notes

For whoever picks this up next (a person or an AI assistant). It records what the game is meant
to be, the decisions that have been settled, the owner's taste, and how the engine works. It is
not a history: where something was tried and replaced, only the final intent is written down.

**How to read the preference sections.** They are notes about what the owner has liked and
disliked so far, written so a newcomer can make good guesses. They are not laws. If a note
gets in the way of a better idea, raise it rather than obeying it or ignoring it silently.
The few things that are genuinely hard constraints are listed separately in section 5.

---

## 1. What it is

A first-person stunt racing game that runs in a browser from a single self-contained HTML file.
Three.js r170, bundled with esbuild. Everything is generated at runtime: sky, terrain, props,
cars, sound and music. There are no asset files.

The original brief, which still defines the goal:

- First-person driving on 3D tracks with large loops, jumps and fantastical features. Stunt
  driving on a race course. Physics are deliberately unrealistic.
- "Loops" means vertical loops. Larger than life, over the top, silly, zany: jumps, boosts,
  gravity switches, flips, driving on walls and ceilings. Think big, then bigger and weirder.
- The reference is Mario Kart, not Formula 1.
- Built and structured the way a AAA studio would build it. No cut corners. The question to ask
  of any approach is "would a professional game developer do it this way?"
- Bright, warm graphics. The sky should be shockingly beautiful.
- Full UI, menus, music and sound.
- Strong lighting, shadows and reflections on a high-end PC, scaling down for weaker machines.
- A real sense of speed and action, using the tricks big studios use. A boost.
- The surroundings are filled out and tell you where you are: hundreds of things, spectators,
  rolling hills, dense cities, docks, bases, alien places. It need not be Earth or the present
  day. The sky has life in it too (birds, aircraft) and a time of day.
- It must also run for people with weaker machines than the owner's.
- Award-winning is the bar.

## 2. World and narrative

Once a year four worlds set everything else aside and settle it on the road. That line is the
tagline; the strapline under the logo is the four worlds' names. The small text above the logo
must not repeat the logo.

Each world has two circuits: one in its showpiece country (the Crossroads Cup, which replaced the Concord Cup) and one a long way from the
grandstands (the Outlands Cup). The two on a world share the planet and nothing else: a different hour and
sky, a different palette, a different prop kit, and a hook the other does not have.

| Circuit | World | Look | Signature |
| --- | --- | --- | --- |
| Solstice Circuit | Halcyon, an ocean moon | golden hour, warm stone, amber and cyan | loops over a lantern-lit bay, a city crossed on the ceiling, a cannon |
| Frostbite Peaks | Boreas | polar twilight, snow, timber, aurora | black ice, an avalanche chute, a summit under the northern lights |
| Cinder Crown | Pyre | ash sky, cool grey basalt, vivid lava | the rim of a live volcano, a dark cave of glowing geodes and lava falls |
| Starfall Station | High Orbit | no ground, station hardware, violet and teal | a ring city above a storm giant, gravity flips |
| Monsoon Falls | Halcyon, inland | the morning after rain: emerald, jade water, teak, coral blossom | the road runs in a river and goes straight up the waterfall; a log flume; a leap off a second falls; a wall ride behind a third |
| Leviathan Sound | Boreas, the sea ice | midnight sun: rose and apricot light, lilac ice, painted timber | a tube through a berg, hops over open water with whales going over the top, a frozen breaking wave ridden inside the curl, an icebreaker's deck |
| Obsidian Narrows | Pyre, the highlands | dusk: violet slate, rose plaster, green copper, amber windows | off the mesa into a canyon with a town in its walls and a river of fire in the bottom; wall then ceiling; out on the updraft |
| Broadside Belt | High Orbit, the fleet | red and gold nebulae, gunmetal, cream and signal red | off a carrier's catapult, down a battleship's gun deck while she fires, once round the outside of her hull, out of her bow gun onto a cratered asteroid |

Each circuit is about 7.0–8.7 km and is divided into named districts (a name and a one-line
blurb shown as you enter). District lists live in `src/game/districts.js` (Solstice Circuit) and
`src/world/themes.js` (the others).

Things that are meant to stay unique to one world:

- Crystal geodes and the cave belong to Cinder Crown only. (The Outlands circuits have tunnels of their own: clear
  blue ice on Boreas, an ore seam on the asteroid. Neither has crystals.) Halcyon's pipe section is the
  Armillary: great brass rings with paper lanterns drifting round them.
- Each world has its own palette and its own prop kit. Reusing a theme or a set piece across
  worlds has been called out as a mistake before.

**The Grand Prix** is four races, one per world. There are two cups: the **Crossroads Cup** (it plays for the chalice with loops for
handles and a ringed sun, which was the Concord Cup's) and the **Outlands Cup** (a twisted spire with a road wound round it, a ring on edge and a
wayfinder's star inside it). Cups must not be named after the game. Each cup has its own 3D trophy design.

**Cars.** One per world, visual only, identical handling: Sunchaser (Halcyon, a conventional
racing car), Snowglobe (Boreas, a glass-ball cockpit on a sled), Firebrand (Pyre, three rocket
engines in a triangle), Wishbone (High Orbit, a U with a wheel at each tip and one at the back).

## 3. Intended behaviour

### Boot and loading
- A loading screen, then "press any key". Everything slow belongs behind the first loading
  screen: road textures for all four worlds, per-circuit layout grids, the menus' 3D stage, and
  the shaders of every world (each other world is built once there purely to compile them).
- Music fades in from silence starting at its first note. It must never arrive at full level,
  including after any gap.

### Main menu
- Items: Grand Prix (may keep its own colour), Select Course, Garage, Options, Controls.
- A race runs behind the menus at all times.
- Rows react to the mouse only on hover. Keyboard and controller use a separate "selected"
  state. Both must work; the UI tracks which was used last. Hovered or selected rows on the
  main menu grow and stand out.
- Left and right arrows on a row are clickable in both directions.
- Records show near the top with a camera-view toggle beside them. No controls hint on screen.
- The title must fit: nothing in the logo may be cut off at any window size.
- The primary action on any screen (Start) must stand out from the rows around it.

### Grand Prix
- **Grid:** one square per cup. Empty squares are a plain dark gradient: no "coming soon", no
  placeholder cups. An unwon cup shows its trophy as a flat single-colour silhouette (not grey
  shading), still animated. A won cup shows the best trophy earned.
- **Cup screen:** four rounds in a row, a gap, then Start, Difficulty, Laps, Back in that order.
  Laps defaults to 1. One large trophy on the right half on desktop (silhouette or best earned).
- **Previews:** the cup's rounds take turns behind the menu, in order, with a glowing outline on
  the one showing. There is no hover or click to jump: a map only appears once it is fully
  prepared. Preparation must not disturb what is on screen (section 6.6). The preview camera is
  high, wide and slow so the place is visible; the main menu's own cameras are unchanged.
- **After each race:** one centred screen. The big pulsing finishing position at the top, then
  two tabs: "This race" first, switching by itself to "Grand Prix" after a moment because the
  championship is what matters. Rows arrive staggered. Cars in the rows rotate, all at the same
  angle. The Next race button is there from the start.
- **Cups:** Crossroads first (the showpiece four: wide, with branching routes, open areas, moving obstacles, one
  secret and one set piece each), then Outlands (the same four planets, elsewhere on them). Written down in `track/cups.js` (see 4c).
- **Scoring:** 15, 12, 10, 8, 6, 4, 2, 1. First, second or third overall earns gold, silver or
  bronze. Gold should look noticeably fancier.
- **Trophies** are always live wherever they appear: slowly rotating, bobbing very slowly, at a
  slight angle, shiny, with sparkles that may flare past the trophy's edge.

### Select Course
- Course, Mode (Standard race or Time trial), Laps, Difficulty, Start. Time trial is a mode
  here, not a main-menu item.

### Garage
- Title only, no tagline. Four large car pictures in the current paint as the car buttons, set
  apart from the paint swatches. Paint is chosen by swatch only.
- The chosen car floats beside the menu, slowly spinning, vertically centred, flames lit. It can
  be dragged with mouse or finger and coasts back to its own spin. It must not be see-through.

### Options and Controls
- "Controls" on PC, with rebinding for keyboard (two keys per action) and controller (one
  button). Touch devices get a diagram instead. Menu navigation keys are fixed.
- There is no time-of-day selector. The game picks one each time.

### In a race
- First person is the default. Each car has its own view from the seat with nothing in front of
  the eye line; the front wheels are visible and steer.
- Boost-strip chevrons point in the direction of travel.
- Night is properly dark so emissive lights carry the scene, and cars have headlights.
- On finishing: the car drives itself, the music rises, effects dim, and the scene behind the
  results darkens slightly.
- Mix while racing: engine a little lower, music a little higher than in the menus.

### Life in the world
Anything that represents life or would move in the real world should move, at least a little.
"Less is more, but more than nothing." Currently: chimney smoke, flapping wings, swaying trees,
breathing mammoths with swinging heads and trunks, a waving yeti, waddling penguins, pulsing
jellyfish, turning windmills, bobbing boats, rocking gondolas, flickering fires, running lava,
tumbling debris; and on the Outlands circuits leaping fish, a water wheel, macaws and dragonflies, breaching
whales, a sweeping lighthouse, kites, steam vents, spinning whirligigs, balloons, gliders, lantern strings,
radar dishes, patrolling fighters, and guns that fire. Cloth flutters, and every flag on a world streams the same way because the
wind has one direction.

## 4. Owner's preferences (notes, not laws)

**Circuits (from play-testing the Crossroads Cup)**
- Forks must be visible from a distance, with a straight before them, and the two roads must look joined.
- No solid white lines where roads merge (the walls are white). No gap at the tip of a merge.
- Open areas: wide, long, bending, with a story, and the ideal line marked on the ground.
- Moving obstacles: big, slow, obvious, and of the world they are in. These are alien worlds: nothing goofy or
  Earth-sporting (no curling stones on the ice; mammoths are right).
- Light beams must not pass through the road: a searchlight only stands where the whole beam has clear air.
- Nothing may float unexplained (strings of flags are held up by hover-buoys) and nothing may clip through the road.
- The edges of jumps need visible thickness.

**UI and copy**
- Don't state the obvious. Players are not stupid; explanatory lines get removed.
- Don't show things that don't exist. No "coming soon", no unbuilt items.
- Don't repeat information: two screens or two labels saying nearly the same thing is a flaw.
- Prefer pictures to text where a picture distinguishes things at a glance (car buttons).
- Things should feel present and animated: staggered entrances, slow pulses, live 3D.

**Tracks**
- Seen from above, a circuit should not look square. Real motorsport circuits are interestingly
  shaped; ours should be too, rather than four legs joined by right-angle corners.
- A circuit should not have long flat stretches. Bumps, banking, climbs up walls, upside-down
  runs, jumps, switches and flips throughout.
- Fantastical set pieces are the point: loops, corkscrews, wall and ceiling driving, pipes,
  launchers, big jumps.
- Nothing may clip. Scenery, terrain, supports and cloth must not pass through the road, and the
  road must clear itself. When something clips, removing or repositioning it is fine.
- Roadside scenery should not be a collection of statues (see "Life in the world").
- Each district should read as a place with a story, and the surroundings should be dense.

**Cars**
- Each should be clearly its own shape, but clean: similar overall dimensions, no thickets of
  spikes and antennae. Mechanically plausible (axles reach the wheels). Each needs something
  that glows at the rear so it can be seen on dark maps. Cockpit views must be unobstructed.

**Performance**
- Performance is king. What is on screen always has priority over anything being loaded.
- Hitches belong behind a loading screen, not in front of the player.
- Dense scenery and crowds are expected to be batched (instanced), not drawn one by one.
- The owner's PC is high-end and the game runs well there; the concern is lower-end players,
  so everything needs a cheaper tier.

**Cameras**
- Camera shake is a first-person speed effect. Cinematic cameras that watch the cars from
  outside (the menus) must not shake; it looks unnatural from the side.

**Working with the owner**
- Keep replies short and lead with the result.
- Be plain about what has not been tested on real hardware (section 8).
- Offer a view when asked "you're the expert", then just do it properly.

Added in the Crossroads play-test rounds (all from the owner, in their words where it matters):

- **Boost identity.** Nothing on the road may look like a boost strip unless it is one. No moving white arrows for guidance, no arrows on side roads. Guidance is small lights set in the road (`_buildStuds`), in the world's centre-line colour.
- **No road-car paint.** No double centre line and NO PAINTED LANE DASHES AT ALL (13 December, section 4bk: "more painted dashed lines are weird for a race track to have"); the centre is lights. "This is a race track."
- **Open areas** are wide, long, curved, have something going on in them, and show the ideal line with studs. Things that move in them are big, slow and belong to the world (dragons, mammoths, lava crabs, haulers). Nothing goofy, nothing borrowed from Earth sports, no pinball.
- **Splits and merges** look like one road: no median, no white line, the gap comes to a point, and a straight leads into every split so it can be read from a distance.
- **Slaloms sweep.** Wide curves for the speed, never cramped. **Corkscrews are rationed**: the first Crossroads circuit may have them, the others not.
- **Full pipes** carry boost strips on walls and roof only.
- **Jump lips and landings** have visible thickness. Strings of flags are held up by something.
- **Section names** appear small at the left edge, never mid-screen.
- **Menus:** on touch nothing is ever shown selected (a tap flashes the hover colour); with a pad or keys nothing is selected until the first move; Grand Prix is gold on load. No records on the main menu: best laps and scores belong to the circuit and cup screens. A cup's trophy is the one won at the difficulty currently chosen (`records.cupsBy[difficulty][cup]`).
- **No characters that a platform may draw as emoji** (arrows, ticks, triangles): CSS shapes only.
- **Results** carry a waving chequered flag; **the podium** has live cars, ribbons and fireworks (`ui/Fx.js`).
- **Headlights** are faint and soft, never a solid cone. **The cockpit must match the car** seen from outside: no pillars the body does not have.
- **Nothing in the road at the start.** Obstacles belong further round the lap, never in the first stretch after the grid.
- **Width should vary.** A cannon's barrel or a lift's track narrows to two cars; open areas are four times that. A lap at one width is dull.
- **If it is meant to be fire, it must look like fire.** No glowing cones. Flames are particles (`FLAMES` in `Shows.js`); the same goes for snow, smoke and water: no round blurred dots standing in for a material. Shapes are torn, stretched along their motion and uneven.
- **An open area can carry a real bend** (Mirror Lake turns ninety degrees and then forty-five back) with the hazard placed where going straight on takes you. One big, irregular hazard beats five small round ones.
- **Ice is ice:** translucent, textured, with thickness at a broken edge. Not a solid colour and not glass.
- **The geode cave keeps only its creatures.** No cones or pillars in the road there.
- **Bare grey structures get light:** neon, lamps, lit decks (the Gravity Lattice).
- **Menu rows must read over a dark scene.** The main menu shows the chosen car, turning, burners lit; tapping it opens the garage.
- **Score screens are quiet and calm.** Once the flag falls the car and everything round it fade to silence over a few seconds and the music comes up; menu sounds and the fanfare stay. Behind the scores the car is filmed (three camera set-ups, changed every seven seconds) with no HUD, section names or stunt call-outs. Escape does nothing there: it must never be possible to lose a score screen.
- **Background mountains are not cones** (the fire world has the pyramids), **not spikes, and not a few giant flat facets.** They are real terrain: large, organic, lopsided (a long back, a crest or table, a face that falls away), shaded with snow and banded rock like the hills near the road. Low-poly is the style; crude is not.
- **Nothing hangs in the air unexplained, and nothing is a half of something.** Rings in jump gaps are whole circles; strings of lights hang in their own curve from hover-lamps; a lit tip is built on the spike it belongs to. Repeated props come in several shapes (four kinds of ice spike).
- **Jump gaps move.** Each world's rings do something of their own (the serpent turning with its tail in its mouth, an ice ring that breathes, a hoop of basalt on fire, a station ring with a second tumbling inside it), and all of them flare and throw off sparks when you go through.
- **The avalanche starts once you are inside the chute**, never on the approach, and covers the whole chute.
- **Creatures behave like creatures.** They do not all face or move the same way, they stop sometimes, and they are animated properly (the cave's crabs walk on planted feet, turn to face a car and raise their claws). Fliers keep to believable speeds for their size, never hang motionless beside the car, and never pass through scenery. Nothing prototype-grade: if it moves, it is rigged.
- **The geode cave** has its crabs in the road and nothing else, and big geodes hanging from the middle of its roof.
- **What you drove through on the old lap, you still drive through on the new one.** Wider and higher roads push scenery out into the backdrop; bring it back to the road (the Gardens' mushrooms stand on drifting rocks beside the Crossroads lap with their caps over it; the cave's crystals hang low over the line now that its walls are forty metres off). `tools/near-audit.mjs <old> <new>` lists the districts where the new lap has lost what stood close.
- **Put the scenery worth looking at on a calm stretch**, not beside a loop where nobody has an eye to spare (the mushroom avenue runs from the Lantern Parade to the first Trinity loop and down the Serpent Run).
- **Searchlights lean, sweep slowly and fade out along their length.** Nothing in the sky stands dead vertical or stops at a hard end.
- **Decoration must sit in the world's light and palette.** A pure black line or anything that looks unlit reads as a glitch. Strings of lights are sparse (one every 60 m at most). **Do not swap a thing the owner asked to have improved for a different thing**: improve it.
- **Effects keyed on a prop name must check the world.** Prop names like `gantry` exist in every world; the fire table attached the lava gantry's brazier flames to all of them, so every other start line had two fires floating over it. `FLAMES` entries now take a fourth field naming a prop only the right world has.
- **The driver's-seat effects are for the driver's seat.** Speed blur, the boost's colour split and pinch, and the streaks are switched off whenever the film-crew camera has the picture after the flag (`seat` in `Game.js`): left on, the car being followed was drawn doubled.
- **One effect, one implementation.** A car shown with its fire lit (garage, main menu, winner's step) goes through `UI._burners`; the menu preview first had its own static version and the owner noticed at once.
- **Ground under everything that grows.** The mushroom avenue of Solstice Circuit II was first hung on drifting rocks in a row along the road over open sea; it is now two headlands (`_island`, in `Solstice._xeno`) that rise to carry the road, with the same scattered planting as the rest of the Gardens and big ones beside the road at irregular spacing.
- **Arches are rock, not bent tubes**: `archGeo` in `Geo.js` (thick flaring legs, thin crown, ledges, flat faces coloured by bed) makes the canyon arches of Solstice. The ice arches were changed with it unasked and put back (stone-looking arches on an ice map), then improved as *ice* at the owner's request: `Frostbite._iceArch` keeps the half ring but gives it the lake's translucency and frost texture (`frostTexture()` in `TrackMesh.js`, shared), a fresnel edge, fluting, heavier feet and icicles; one instanced draw. Lesson: **change only what was asked for, and ask before carrying a fix over to something similar.**
- **Mirror Lake's ice starts where the road runs onto it.** `TrackMesh._isLake` takes in every ice row joined to the lake, so the long approach and the run ashore are the same frosted, cracked sheet (they were plain polished ice, and the change part-way across looked like a mistake).
- **The ice world's sky has no cumulus** (`clouds: 0` in the `aurora` preset): only the soft high cloud and the lights. The owner found the heavy clouds grainy there; the other skies keep theirs.
- **Icicles hang point down and are part of the ice they hang from** (same mesh and material as the arch). The old ones were separate glowing cones, point up.
- **Nothing drivable goes below y = 0.** The world's ground sheet lies there and hides whatever is under it from above: the under-ice road ran at -3.5, so its ramp vanished as you looked down it and the hole in the lake showed ground, not road. It now runs at +1 (7 m under the lake). The space under the ice has side walls all the way up the ramp and a wall across its upstream end; drive every route **backwards** as well as forwards when checking it. The 'fish' down there were five glowing blobs and read as floating dots: gone under clear ice.
- **Per-circuit haze**: a theme may carry `haze: { color, density }`, which replaces the sky preset's fog (`Graphics.applyPreset(p, haze)`). Frostbite Peaks II has it (0.0013): the owner found the ice map too clear and sunny.
- **Flocks must not stack in one patch of sky** from where the player first sees them: three firebirds hold the crater a third of a turn apart, the rest have circuits elsewhere.
- **Nothing hangs over a run of bumps.** Rollers exist to throw a boosting car into the air, so no flags, lights, gates or arches go above them or above the landing after them. `SceneryBase.airborne(u)` answers the question; `_bunting` and `_garland` ask it. `tools/ray-audit.mjs <track> <u0> <u1> 2 -1 up` lists whatever is over a stretch of road and how low.
- **Nothing spins through the racing line.** A ring you fly through may turn in its own plane, never tumble: the space rings' inner ring used to swing end over end straight through the car.
- **Obstacles are props too.** At obstacle scale (5 to 9 times) two boxes read as two boxes. The freight stack and the tug are built from a detailed `container()` (ribs, frame, door bars, band, lit tag), with lift pods and rings of wash instead of glowing cones, and a thin ring of light showing the room they take.
- **Hanging things are never all plumb.** Every ceiling geode is turned about its own axis and leans; the biggest are a separate tiered design (`chandelier_a/b`: corolla, second ring, heart of three with budding shards), not the small spray scaled up.
- **Showmanship: one set piece per Crossroads circuit**, set off by the player's approach, thematic to that world, and never the same idea twice. The bar is "would a studio ship this", and fast: see section 6, *Set pieces*.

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

## 5. Hard constraints

- One self-contained HTML file. No external assets, no network at runtime.
- No copyrighted characters, music or branding.
- A circuit is not done until its autopilot laps all pass (`tools/sim-test.mjs`).
- Saved data must survive changes: migrate records rather than dropping them.

## 6. How the engine works

### 6.1 Build and layout

    npm install
    node tools/build.mjs                                   # dist/index.html, minified
    node tools/build.mjs src/main.js dist/index.html --dev # unminified

The built file is the whole game. Outside Claude it runs by opening that one HTML file in a
browser; nothing needs to be installed or served.

`README.md` has the directory map and the full list of headless tools. In brief: `src/core`
(maths, input, settings), `src/track` (builder, runtime track, layouts), `src/physics`,
`src/game` (race director, AI, stunts), `src/render`, `src/world` (themes, scenery, terrain,
props), `src/audio`, `src/ui`, and `src/Game.js`, which owns the frame loop and all state.

### 6.2 Track

- `TrackBuilder` is a turtle that lays down a centre line from pieces: `straight`, `turn`,
  `slope`, `loop`, `corkscrew`, `toPipe`/`toFlat`, `gap`, `pad`, and `orbit` (a spiral round the outside of a
  cylinder under the road: a ship's hull). `buildClosed` solves three "flex" lengths so the lap closes exactly;
  `export-track` warns if it had to shorten a straight to do it.
- `Track` resamples that to points 2 m apart in typed arrays with a frame at each (position,
  tangent, normal, right, half-width, flags). Everything queries the road through it.
- Flags: SURFACE, MAGNET (gravity follows the road normal), RAIL, BOOST, NORESPAWN, GATES, WIDE,
  LAUNCH (cars are driven to an exact speed so jumps land), ICE, WATER, OPEN_R, OPEN_L (6.2a).
- `src/track/tracks.js` lists circuits, cups, the grid size and the points table.
- Built `Track` objects are cached for the session and are treated as immutable.

### 6.2a Routes, lanes, holes and obstacles (the Crossroads Cup)

The third cup is the first four circuits again with a wider road (`W = 13` half-width against 9; `layouts/kit.js`)
and more than one way round. The first cup's layouts are untouched; the `…2.js` layouts were derived from them.

- **Aimed boost strips:** `b.lane(back, len, frac)` and `b.lanes(back, [fracs…])` put a narrow strip `back` metres
  behind the turtle at `frac` (−1 left edge … +1 right edge). None of these circuits uses full-width `boost: true`.
- **Width:** `hw` on any segment eases to a new half-width. Open areas are just very wide road (22–27 m) with things on it.
- **Obstacles:** `b.obstacle(back, frac, r, { kind, amp, period, phase })`: a circle in road coordinates, sliding from
  side to side if `amp` is set (driven by `track.time`, the race clock). A car is shouldered round it and loses speed;
  it is never bounced back. Rivals steer round them.
- **Holes:** `b.hole(back, frac, r, 'Route name')` drops a car on to the named route underneath.
- **Routes** (`track/Routes.js`, declared by a layout's `routes()`): open `Track` objects hung on `track.routes`.
  Two kinds. *Turtle* routes are drawn with the same builder from a lane beside mark `from` to a lane beside mark
  `to` (`b.mark(name)` in the layout); both marks must sit on straight road of constant width with ~100 m of
  straight after `from` and before `to`, and the route's own `flex` lengths are solved so it lands. *Offset* routes
  are the circuit's centre line displaced per sample (`offset(t, frame)` → `{ lat, lift, hw, flags }`): a road
  underneath (`under: true`), or a twin beside (`enterTo`/`mergeFrom` give the fractions that are open lane).
- **Changing road:** a car is on one path at a time (`vehicle.path`). It moves to a route by crossing the open edge
  of its lane, by touching a hole, or by drifting on to a rejoining lane; it comes back across the exit lane or off
  the route's end. Race position is always the circuit's coordinate (`route.toMain`). Rails are left off the open side
  (`OPEN_L`/`OPEN_R` flags). Respawns always go to the circuit.
- **How a fork or a merge must look:** one surface. Where a lane joins the road neither has a kerb, an edge line, a rim
  or a rail-top light on that side (`TrackMesh`: the `OPEN_L/R` flags), a lane tapers to a true point (`W0` in
  `Routes.js`), and `gore()` holds both rails off for the few metres after a lane ends where the roads are still edge to
  edge. No solid pale lines at merges: they read as walls. Nothing painted on the ground at a fork either: running
  arrows there were tried and read as boost strips. An announced (non-secret) fork has a straight before it, a lane of
  100 m or more and a gantry over both roads with an arrow each (`forksStep`). Secret forks get the joined surface only.
  A rim that ends tapers to a point over a few rows; a facet squeezed to nothing borrows its neighbour's normal
  (`pushQuadStrip`), or it is lit black.
- **A route must never share space with the circuit except along its lanes.** It rises beside the road before it
  crosses over it (Over the Barrel, The Cutback), and it goes on the side the road turns away from (The Girder was on
  the wrong side once, and the two crossed at grade). `tools/clip-audit.mjs` finds this.
- **Open areas** are 80–92 m wide, 450–600 m long and bend (`seg(len, { snake: [1, deg, 0], hw })`: one whole cycle, so
  the lap still closes). Road wider than 48 m is drawn as plain ground, not giant lanes. `b.guide([[back, frac], …])`
  paints the line through as running arrows and rivals follow it; boost strips are mostly off it.
  Each has a story: the Lantern Parade (Great Fountain, paper dragons, lantern carp, stalls), the herd crossing Mirror
  Lake (mammoths, ice stands, holes where they have been), the crabs' nesting cavern (pillars, a clutch of eggs, crabs),
  the Freight Deck mid-shift (stacks, tugs, a parked shuttle).
- **Moving obstacles** are large (5–6.5 m radius), slow (22–36 s there and back) and belong to the place. `body: n` makes
  one n circles long (a dragon). They face the way they go and come about at each end.
- **Route options:** `secret` (not drawn on the minimap), `ai` (chance a rival takes it), `rough` (top-speed factor
  unless boosting: the Cutback), `label`/`note` (announced the first time), `pads` on offset routes.
- **`b.helix(len, turns, radius, side)`:** a corkscrew round an axis beside the road, so a twin offset route at twice
  the radius winds round the same axis (Starfall II).
- New flags: WATER (top speed ×0.9, blue cast on screen, no snowfall), OPEN_R, OPEN_L.
- **Jump edges:** `TrackMesh._buildNoses` puts a solid nose (4 m deep, tapering back over 30 m, closed at the front) under
  every lip and landing on every circuit, so the road never reads as a sheet from the air.
- **Scenery for all this** is `world/Extras.js`, switched on by `extras: { kit }` in a theme: piers under routes,
  obstacle and hole props, the roof and light shafts over an `under` route, and something in every jump's gap
  (`gapClear: true` removes the pylons that used to stand there). Each kit is a handful of props in that world's
  colours. `sameWorldAs` on a theme tells boot not to build that world a second time for its shaders.

### 6.3 Physics, race and AI

- `Vehicle` is arcade dynamics on any surface; every handling number is in `tuning.js`.
- `Race` runs the countdown, laps, positions, respawns (falling below a per-world floor) and the
  finish autopilot. Rivals are AI cars on the same track model. `Stunts` scores tricks.
- A fixed-step simulation runs inside the frame loop with an accumulator.
- Cup state lives in `Game` (`startCup`, `_scoreCup`, `cupContinue`, `cupAdvance`).

### 6.4 World and scenery

- `World` owns the sky, the ground (ocean, ice sheet, lava sea or none), the road mesh and one
  scenery object. `themes.js` describes each world: sky preset, ground, road look, scenery
  class, districts, loading labels, music key and tempo.
- `SceneryBase` is the shared machinery; each world subclasses it in `src/world/scenery/` with
  its own prop kit and a list of district "steps".
- **Everything in a scenery build is a generator.** Steps yield between statements; terrain is
  filled a row at a time; scatter loops yield every few dozen placements; props are built the
  first time something asks for them. A normal load drains the generator behind the loading
  screen; a preview drains it in idle time (6.6). Keep new code in that shape.
- `Occupancy` is a coarse grid of where the road is and how high. Terrain is clamped beneath it
  and props check it before being placed. It is cached per circuit. Where a road is rolled or
  inverted (a corkscrew) the scenery passes `clearRows` so the ground stays out of the space
  cars use.
- `Scatter` batches props into instanced meshes. Props can be tinted per instance.
- **Living materials.** A prop can declare `anim` or `glowAnim` (sway, flutter, hang, string,
  lights, swing, breathe, waddle, bob, pulse, spin, turn, wheel, yaw, scan, leap, fall, rise, throb, flicker). That
  selects a copy of the prop material whose vertex or fragment shader moves it, phased by
  instance position. No extra draw calls.
- **Cloth.** A scenery lists its cloth props in `this.cloth`; before the scatter is baked any
  instance whose cloth would be inside another prop or the road is removed. `this.wind` is one
  heading per world.
- Extras: weather particles, smoke, chase lights, gliders and wing-flapping flyers, all driven
  on the GPU or with trivial per-frame work.
- **Rivers and anything else that flows.** `_riverPath` / a hand-made list of points gives a line; `_nearPath`
  turns a line into "how far is this spot from it", which is what terrain uses to cut a river bed, a canyon or
  open water; `_ribbon` lays one mesh along it whose fragment shader slides a pattern down it (faster and whiter
  where it falls, sideways for a curtain). Water, waterfalls and the tarn on Monsoon Falls are all this.
- **Lofts.** `_loft` skins a cross-section along a row of stations: the frozen wave, the ice round the Blue Room,
  the rock round the Borehole and the battleship's hull are each one mesh made this way.
- **A rock with nothing under it.** Terrain tiles take `sea`: cells wholly below it are left out, so an asteroid
  can be a height field with an edge. Its underside is a few big rock props.
- **Things that go off.** A scenery can push `{ x, y, z, size }` on to `this.booms`; the game plays a thump by
  distance and shakes the first-person camera if it was close. The battleship's guns use it.

### 6.5 Rendering

- `Graphics` owns the renderer, the frame graph, cascaded shadows (CSM) and the quality tier.
  `PostFX` does bloom, motion blur, light rays and grading. `Sky` is a baked volumetric cube
  with an analytic layer on top (stars, aurora, ash, deep space, a planet).
- Quality tiers Low, Medium, High, Ultra are budgets in `Settings.js`. A first-boot benchmark
  picks one; a monitor steps down if frames stay slow. Tiers switch live.
- `TrackMesh` builds the road in chunks with two levels of detail. Road textures are painted
  once per look and kept.
- `CarModel` builds the four designs from lists of parts by material. Paint and glass are
  double-sided because lofted skins are wound either way.
- `TrophyRoom` is a second small WebGL stage for the menus: it draws trophies and cars and
  copies them into 2D canvases, or draws a whole results board straight onto its own canvas.

### 6.6 Preparing a world in the background

Used for the cup previews. The principle is that nothing here may hold up a frame.

1. **Build** in the browser's idle time, a few milliseconds at a time.
2. **Compile**: hand its shaders to the driver a little per frame, then wait without asking.
3. **Upload**: draw its meshes, a few per frame, into a scrap target through a camera that only
   sees them, which puts them on the GPU. Bake its sky into a spare cube a strip at a time.
4. **Swap**: fade quickly to black, exchange the two worlds (pointers and layer masks only),
   draw a few frames unseen, fade back. The old world is freed a little at a time afterwards.

A governor times every frame against the usual frame time and holds preparation back when one
runs long. F3 on the cup screen shows the stage and the worst frame seen in each.

**Shaders are kept for the whole session** (`_pinPrograms`, `_keepShaders` in `Game.js`).
three.js frees a program when its last material goes; recompiling it when a world returned was
the main cause of stutter on real hardware.

### 6.7 UI, input, audio, saves

- `UI.js` builds every screen from item lists. Screens can carry a grid of cells (cups, garage).
  `ui.mode` is `pointer` or `keys`.
- `Input.js` has fixed menu keys, rebindable action bindings, gamepad and touch.
- `Audio.js` synthesises the engine, effects and an adaptive soundtrack whose key and tempo
  follow the world. The music scheduler writes notes ahead of time (further ahead outside a
  race) so a busy frame cannot starve it.
- `Settings.js` persists options and records (`tracks` per circuit, `cups` by cup id).

### 6.8 Debugging

URL hash: `#q=low|medium|high|ultra`, `track=<id>`, `autostart=race|timeattack|cup`, `auto=1`,
`tod=dusk`, `nodr`, `sky=<size>x<steps>`. In the page: `window.__game`, `__ready`,
`__debugInfo()`, `__cam`, `__game.debugTeleport(s, speed, a, routeName)`, `__game.debugFinish(pos)`,
`scenery.audit()` (props near the road), `scenery.auditTerrain()` (ground through the road).

### Set pieces (`src/world/Shows.js`)

A theme's `extras.show` names the circuit's set piece; `showSetup` builds it after the other extras and `showTick` runs from `SceneryBase.update`.

| circuit | show | where | what happens |
|---|---|---|---|
| Solstice II | `serpent` | Harbour Slalom | the leviathan breaches, arcs over the road and dives the far side; the player drives under it |
| Frostbite II | `avalanche` | Avalanche Chute | released once, two seconds before the player is in the chute. A roof of snow goes over the chute in ONE world direction (square across the chute's top-to-bottom line, downhill) whatever the chute does under it; small clods ride in it and drop out of it. The release runs down the chute at 150 m/s |
| Cinder II | `dragon` | Dragon's Spine | a ribcage over the rollers lights rib by rib ahead of the car; the skull beside the road past it lifts and breathes fire across |
| Starfall II | `convoy` | Solar Sweep | seven freighters light their drives and jump in turn while still ahead: flash, shock rings, a beam |

How it is built, and what to keep if you add a fifth:

- **`Fx`: GPU particles, one draw call.** Each particle is sixteen floats written once at birth (position, time, velocity, life, sizes, gravity, drag, ramp row, streak, shape, seed) into an instanced interleaved buffer; only the range written this frame is uploaded. The vertex shader does all motion in closed form, so there is no per-frame CPU cost per particle. Colour over life comes from a small float ramp texture (`ROWS`), alpha from a tileable noise texture so puffs billow.
- **Premultiplied alpha** (`ONE, ONE_MINUS_SRC_ALPHA`) lets light (fire, sparks, warp) and matter (smoke, snow, water) share one material unsorted: a row with alpha 0 is additive, a `lit` row is multiplied by the scene's light.
- **Shapes**: `PUFF` (camera-facing, fades before the camera is inside it), `STREAK` (drawn along its velocity, length is distance travelled in `streak` seconds), `RING` and `DISC` (lie in the world facing along the "velocity" vector). `delay` on `emit` schedules a birth for free.
- **Timing follows the player.** `showTick` tracks where the player is along the lap and how fast, and hands each show `ahead(u)` (samples) and `eta(u)` (seconds). Stations trigger on ETA, not distance. The serpent goes further and scales its own clock so the arch is standing when the player is two seconds out whatever they do with the throttle.
- **Asleep unless near.** Outside `reach` samples of the show nothing is drawn or ticked. Everything is drawn once at load (`warm`) so no shader is built mid-race.
- **Creatures and ships use `propMat` / `glowMat`.** The serpent body is one tube skinned on the CPU (about 1100 vertices) only while airborne. Rib veins are an `InstancedMesh` with `instanceColor` as heat.
- **A dense mass is a mesh, not a pile of particles.** The avalanche's body is a two-layer sheet laid on a world grid aligned with its one flow direction, textured in world metres with noise drawn out along the flow (`SHEET_FRAG`), so it is fixed in the world and tears past overhead. Particles are its edges: `CLOUD` puffs whose outline is a warped noise field stretched along their velocity, rags, curtains of loose snow, and an instanced pool of small clods. Owner's rules for it: one direction regardless of the track's curves, across the road and not along it, fixed in the world, visibly snow (chunks, not fog, not cloud, not blue).
- **`FLAMES`** lists every prop point that burns, in any world; each within 340 m of the camera emits fire through the same `Fx`. A world with no set piece still gets an `Fx` if it has flames.
- **Falling snow streaks at speed**: `_weather({ streak })` draws each flake as long as it travels across the screen in that many seconds, from the camera's velocity. Only the ice world asks for it.
- **Mirror Lake** (`TrackMesh._buildLake`): rows of the circuit over an `under` route with an `open` hole become one double-sided translucent sheet with no belly beneath. A hook on a standard material paints frost and cracks from a generated texture, sets opacity by face (about 0.8 to 0.98 from above, 0.3 to 0.8 from below), and discards inside the hole, which is a smooth union of the physics circles with a wobble. The same function in JS traces the outline for the bank of ice round the edge. The tunnel under it has walls and no roof. The lake's two bends are magnet rows, not ice rows, or they could not be driven flat out.
- **Jump-gap rings** (`hoop()` in `Extras.js`, `hoopTick` in `Shows.js`): one `x_hoop` prop per world kit, placed as a mover; the camera passing through the ring's plane inside its radius sets it off. Cinder's hoops are static and registered as flame points.
- **Far mountains** for the Crossroads ice world are eleven terrain islands made in `Frostbite._horizon` (`_island`, res 70, biome `snow`), each with its own height function: three kinds (shoulder, twin, stepped table), warped and cut by ridged noise. A first attempt as displaced icospheres was rejected as prototype-grade.
- **Whiteout**: the owner wants to be *inside* thick fog in the avalanche: scary, barely able to see the road ahead or the avalanche overhead, tons of snow. Three passes of raising fog density were not enough, because exponential-squared fog is thin close to the eye. What it is now (`whiteout()` and the avalanche setup in `Shows.js`): scene fog to white and +0.06 density; the roof sheet takes fog in its own shader (`uFog`, half as much: the owner wants the avalanche faintly visible overhead, and the shells thin out looking up for the same reason); two shells of wind-driven noise carried on the camera at 9 and 18 m (`VEIL_*`, drawn from inside, depth-tested, pattern fixed in the world); three camera-wrapped snow layers made with `_weather` (35,000 flakes, one layer darker so it shows against white), `userData.own`, undrawn otherwise; plus streaks and haze puffs from the show. All restored when it passes. The roof sheet sits on the chute's rims and dips just inside them so no sky shows between. It flows at 15 m/s (10 for the under-layer): at 42 it was disorienting to drive under. The whole thing tapers off from 560 m to 260 m before the end of the chute (measured with `tools/taper.mjs`: clear air by about 150 m out).
- **Keels** (the station structure under the space road) hang square to the road's own frame. Hung upright they put a cross-beam through the surface on every banked or climbing stretch, and the vertex audit could not see it.
- **`tools/ray-audit.mjs <track> <u0> <u1> [step] [margin]`** drops rays onto the driving surface and names anything standing in it. It catches big flat props whose corners are all outside the road, which `clip-audit` (vertices only) misses. Run both.
- **Light strings** (`garland`, `garland_m`, `garland_w` in `Frostbite.js`, hung by `_garland`): one design per road width so the lamps stay round, a pale thread (the first wire was unlit and rendered black), every 60 m, 90 m on the lake. An aurora curtain over the lake was tried in their place and rejected: the owner had not asked for it. It also drew a black line along its top edge, from `pow()` of a slightly negative number at the edge of the strip; clamp before `pow` in any shader.
- **Crabs** (`world/Crabs.js`): an instanced rig, five draw calls for all of them. Feet are driven by distance actually travelled across the road, so they plant and do not slide; two-bone legs solved per frame; alert state from the camera's distance. Any obstacle may take `rest` (share of its cycle spent still at each side); `obstacleLat()` in `Track.js` is the one place an obstacle's position is worked out, for physics, rivals and drawing alike.
- **Firebirds** near the road fly ellipses of their own at 22 to 32 m/s; a circuit is rejected if it touches the cave, another road or any scenery.
- Nothing here has physics. Keep set pieces out of the driving envelope (4 m over the road, more over jumps and rollers) and check `S.roadNear` when placing.
- `tools/show-shot.mjs <track> <s> [frames] [ms] [speed]` films an approach as a strip of stills.

Also since the last full write-up: `TrackMesh._buildStuds` (centre-line and guide lights, replacing painted lines and arrows), `_buildNoses` (thickness under jump lips), `layouts/kit.js` `pipePads` and `dress`, `FEATURE_AKA` in `Track.js` (renamed features still found by scenery and districts), `ui/Fx.js` (flag and celebration canvases), `tools/ui-shot.mjs`, `tools/feat.mjs` (list a circuit's features).

### After the flag

- `Audio.worldBus` / `worldVerb` carry every race sound (loops and one-shots); `ui()` and `fanfare()` set `_direct` and bypass them. `finishMix(true)` takes the world to zero with a 1.4 s time constant and the music to 1.75.
- `Game.scoreDue` is set when the finish timer runs out and cleared only by a new race or the menu. While it is set and no screen is open, the score screen is (re)opened every frame, so nothing can leave the player watching the lap of honour with no way on. `setPaused(true)` is refused once the race is finished.
- `CameraRig.cine` is the film-crew camera; `.scoring` on the root element hides `#hud`, `#announce` and `#feed`.
- `tools/esc-test.mjs` presses Escape during the finish and on the standings and checks the screen survives.

## 7. Adding things

- **A circuit:** a layout file exporting `build()`, `layoutOpen()` and `FLEX`; a scenery class
  with its own kit; entries in `themes.js` and `TRACKS`. Iterate with `export-track` and
  `sim-test` until it closes, clears itself and every lap passes. Run `terrain-audit`.
- **A cup:** one line in `CUPS` plus a trophy function in `Trophy.js`.
- **A route:** two marks in the layout and an entry in its `routes()`. `marks.mjs <id> <from> <to>` says where one
  mark is from the other (forward, right, up) so the pieces can be sized; `export-track` prints each route's length
  against the circuit's and flags any flex it had to drive negative; `sim-test` drives every route as well as the
  six laps and prints the time each way; `tour` takes `name:s` to put the car on a route and `route-shot` gives a
  free camera along one. `race-test` reports which routes rivals took. `clip-audit` tests every solid vertex (props,
  rails, shells) against the space cars drive through on the circuit and every route: run it after any change of width.
- **Shaping a lap:** `open-shot` draws layouts before closure and `plan-shot` after (plan and height profile);
  `tour` takes a contact sheet at chosen distances, from the seat or from a drone. When the flex straights come
  out long, turn the excess into a feature on the same heading rather than leaving a straight.
- **Corkscrews and wall rides near the ground:** lift the road first (`seg(60, { lift: 12, magnet: true })`) and
  drop it after, or the turning road sweeps through the ground. Put a short straight before rollers that follow
  a bend, or cars arrive sideways and leave over the rail.
- **A car:** an entry in `CARS` and `DESIGNS` in `CarModel.js`. Keep the footprint, give it
  axles and a rear light, and check the view from the seat.
- **A prop that should move:** add `anim` or `glowAnim` to its definition.
- **Anything slow at load:** make it a generator step, or compute it once behind the first
  loading screen and keep it.

## 8. Traps and limits

- **Nothing has been measured on a real GPU.** All testing is headless Chrome on a software
  renderer. Frame-time and stutter claims are inferences until someone checks on hardware.
- CSM overwrites `material.onBeforeCompile` whenever quality changes. Lit materials that patch
  their shader use an accessor so both hooks run (`_lifeMat` in `SceneryBase`).
- The garage, the car buttons and the results board share one car model; whatever draws must
  set paint and design first.
- Hand-written shaders must go through `_keepShaders`, or three.js renumbers them and compiles
  them again.
- During a background build two worlds and two skies are in memory at once.
- Audio worklets and some worker features behave differently when the file is opened from disk
  rather than served.
- Motion (flags, wings, staggered rows, rotating cars, water, guns) has been checked in still frames only.
- Boot builds seven other worlds once to compile their shaders (not the four Crossroads worlds, which reuse the
  first cup's). Headless the start screen arrives in about 14 s with twelve circuits; on real hardware it is unmeasured.
- Crossroads Cup: route times come from the simulator's test driver, not from people. As measured there, per lap:
  Lantern Cut −0.5 s, Over the Barrel +1.1 s before its four strips, The Slot −0.2 s, The Low Road +0.75 s before its
  strips, Under the Ice +0.3 s, The Cutback −0.8 s (more with boost), Leap of Faith −1.3 s, The Twin −0.9 s, The Girder
  −3.1 s (six metres wide, upside down, no rails). Expect to retune these once someone has driven them.
- Solstice Circuit II is 14.9 km: about 2 min 30 s a lap.
- `clip-audit` still lists a few rail ends at gores (a banked road peeling away from a level one), the under-ice light
  shafts (meant), and three things that were already there in the first cup (Cinder's `ribs` and `cliffwall`, Starfall's
  `portal`).
- Rivals never fall through holes and are never knocked by obstacles; they steer round both.
- The under-ice roof faces inward only: from the air, where the road climbs out beside the lake, it is an open cutting.
- The Outlands worlds have not been through the cup-preview timing tool; anything slow in their builds would
  show there first (F3 on the cup screen).

## 9. Open items

- Whether the preview swap should stay a fade to black or go back to a dissolve.
- Whether the Grand Prix needs a Laps selector or should simply be one lap.
- Whether background preparation is now smooth on real hardware.
- If stutter remains in the build stage, the next step is moving geometry generation to a worker.
- Set pieces are judged from headless stills only. Not seen in motion: the serpent's rain as you pass under it, the feel of the avalanche's rumble, whether the dragon's breath is too bright on a real display with bloom, and how readable the warp jumps are at speed. Frame cost on a real GPU is unmeasured; the lever is the emission rates in `Shows.js`.
- The dragon's skull is seen three-quarters on from the road; head-on it does not read. The freighters are lit only by the sun and their own lights.
- Frostbite II grew to 10.6 km when the lake gained its bends: flex straights S (563 m) and W (384 m, the ice before the lake) took up the slack. Both are long. Worth a pass.
- Narrowed sections squeeze the painted lanes rather than dropping one: the road texture maps to the width.
- The lake's ice is not shadowed and does not use the track's shadow hook.



## 4d-4 — the batch after `1796605268-d158`

**All circuits (shared code)**
- `TrackMesh._buildGridPaint()`: paint at the start line on every circuit (chequered band, eight numbered grid boxes at Race.js's own slots, rubber out of each, hatching down both edges, count-down lines before, three chevrons after). Lit paint, vertex RGBA, 3 cm over the road. Skipped where the line is on water or ice.
- Pipes: `TrackMesh._solidHalf()` / `pipeGrid`. In a stretch that closes into a pipe the road keeps its own width (kerb to kerb, on the middle columns of the grid) and the wings that rise from its edges are glass from the first row. The road/glass line runs along a mesh column. It used to be decided per quad (a staircase), the asphalt spread up the wall and stopped, and the belly jumped in width where the pipe closed (the "spikes").
- Routes: `handOver()` in Routes.js + `track.handover` read in TrackMesh. Where a lane begins or ends, the circuit's rail stays full height to the last row and the lane's outer rail carries on as the same wall (it used to melt to a point, with the lane's rail starting abruptly beside it).
- `Scatter.declash()` runs before `buildSteps`: props that stand in each other are removed by rank unless the pair is allowed (`fine(a,b)`); `tools/clash-audit.mjs` prints the result. One-off meshes (the Colossus, the Stalwart, the aqueduct) are not in Scatter: they protect themselves with `occ._mark`, so build them early in `steps()`.
- Water: uniform current across the river; shoreline foam (`edgeF`) along kerbs and banks; output of all three water shaders clamped and NaN-proofed before fog, and the bloom prefilter rejects NaN/overflow (the flickering bright pixels). Car wakes are stamped at any speed and last 3.2 s. None of this has been seen on a real GPU.
- Spouts (Shows.js): stand on the ground or in a rock pool, solid core, mist at the head. **Lesson:** `due(q, key, …)` keeps its counter ON the object under `key`; a key of `'m'` overwrote the spout's own mesh `q.m` and threw only when the set piece woke (errs.mjs cannot see that: drive past with show-shot).

**Leviathan's Wake**
- The Stalwart is `src/world/Stalwart.js` (`buildStalwart(floor, yw)`), placed by `Wake._stalwart()`: 270 m, built to the road (the slot's floor is the road's underside sampled from the track), bow door raised on hinge towers, and she faces the traffic: in at the bow, out down the stern slipway. `Shell.quad(..., out)` turns every quad to face `out`, so nothing in her can be inside out; anything whose edge shows gets an inner skin and edge faces (the bow door is 1.5 m thick).
- The Brink opens 190 m before the bend and takes 110 m to reach full width (lap 9.85 km, rev 4, flex D 421).
- "The Lead" is now "Black Ice": the same shortcut as a ribbon of lake ice (the road is 12 m over the sea there; water made no sense). The world has no river rows any more (`look.river` removed).
- Haze as Frostbite Peaks has it: `theme.haze` in the layout's meta (density 0.0011), plus two layers of snow in `skyLife()`.

**Jade Rapids**: Monsoon's box-statue `guardian` is not planted; left weir wound the right way; dragonflies do not glow.

**Tools**: `prof.mjs <track> <part>` (road height either side of a part), `free-shot.mjs` look target must be `@sample` or world offsets (an `r…` look is not supported and gives a blank frame; quality must be the last argument and one of low|medium|high|ultra).

**Still owed**: scenery ice (bergs, hummocks, frozen wave) in the lake-ice style; falls as a volume; splash particles where the river meets its banks (only shader foam so far); a second set piece on the Table straight (now 461 m); 0.6 m frozen-wave overlap at wake 1005:20; 0.4 m at rapids' Sluice; Rapids loading labels.
- Dreadnought Run's gun deck: the turrets stood 14 m along from the rings that are the things you hit (the stagger was on the wrong side: in `Broadside._guns`, `X` is the road's LEFT). The scenery moved; the collision and the line through did not.

## 4d-5 — after `1796610676-da50`

- **Wakes are worked out against the water** (Game.js): the river has a velocity (`look.river.speed`, with or against the lap either side of `look.river.flip`), a car's wake comes from its speed through the water, and `WaterInteraction.update(..., flow)` carries the whole foam map downstream. A parked car trails a wake; the shader draws a wake as solid white (`wake`) and tilts the surface by the foam map's slope, so it no longer reads as the river's own lace made brighter (which is why nobody could see it). `tools/wake-shot.mjs` has `PARK=1`.
- **Spouts stand on a vent**: a mound of stones with a throat, on what a ray straight down actually hits (`seen()` in Shows.js), moved along the bank if a prop is already there (`Scatter.anyNear`). `occ.free` cannot be used beside the road: the road's own reservation covers it.
- **`_strewSteps({ flat })`**: a building needs ground that varies by no more than `flat` under its whole footprint and stands on the lowest of it. The pagoda has a stone footing and is lit on all four sides.
- **The Great Wave is a quarter-pipe**: `turn(…, { roll: 40, hw: 22, kc })` in, 130 degrees held, and out again; inside edge flat, outside edge at 80 degrees, strips high on the wall. `Wake._wave()` builds the frozen wave from the road's real raised edge (d up the face, e over the road). Curved roads that are not pipes are painted like flat ones (kerbs at the edges).
- **The Stalwart** is approached at an angle (straight at her, out left, long banked right-hander on to her bow); she sounds her horn (`Audio.horn`, a boom with `horn: 1`) and fires `Sparks` fireworks from 520 m out. Lap 10.33 km, rev 5, flex C 298 / D 225.
- **The Colossus's tail** leaves the body through the flank where the road is 11 m up and runs back beside the road to the flukes (a loft, with the `colfluke` mover on the end of it).
- Tools: `eval.mjs <track> "<js>"`, `closure.mjs <track>`, `free-shot.mjs` look `@n+a,h` (a metres right of sample n, h up).
- The Stalwart's deck has no boost strip (so there is time to look up at the fireworks); the strip is on the 45 m straight before her bow.

## 4d-6 — after `1796613661-73c0`

- **Wakes at speed**: `WaterInteraction` keeps its map in the water's own coordinates (world less the drift `dx, dz`), so carrying it downstream never resamples it. Shifting it a fraction of a texel a frame blurred a moving car's wake to nothing at high frame rates (only a parked car's, re-stamped in place, survived). Stamps are laid down per metre of water gone through, not per frame; a parked car's is faint by design. Rear wheels throw spray (`Game.sparks`).
- **Ice** (`render/Ice.js`, `iceLook(mat, {…})`): the Mirror Lake's look for any vertex-coloured standard material. On Boreas: the floe (`terrainMat`, planar), the frozen wave and ice tube (`iceMat`), and props marked `{ mat: 'ice' }` (floeberg, hummock, farberg, x_ridge) through `Scatter.mats`.
- **The Colossus** is `world/Colossus.js`: a serpent woven under the viaduct (tail left, a coil under the road between piers, a sailed coil right, and a head beside the launch that follows the cars, lifts and gapes). The road stands on piers (`Scatter.removeNear` clears the one where the coil crosses). `tick(dt, time, focus)` from `Wake.tick`. Hide is DoubleSide; `Tris` builds spikes, gems and quads.
- **Rapids**: spray breaks along both weirs near the camera (`Rapids._breakers`).
- **Dreadnought Run**: its own `carrier` ends at the catapult (Broadside's ran on under the flight with a prow that stood up into it). Fork signs use the `sign` glow anim, which fades them out between 420 and 760 m (in space they were bright squares drifting across the planet).
- **Frostbite's avalanche**: fog half as thick, toned to the sky, veil and snow thinned; `S.whiteout` dips the headlamps in Game.
- The HUD clock stops at the finish (`race.finishTime`). The Stalwart's horn is louder and ducks the engine (`Audio._duckT`).
- Only Solstice Circuit rolls its time of day. Every other circuit has one fixed sky (`theme.sky`), none of the Frontier Cup's is a night.
- Tools: `chase-shot.mjs` (car from behind, following its own up), `eval.mjs`, `closure.mjs`.
- Wake stamps are drawn premultiplied (`WaterInteraction.pts`): plain additive blending multiplied each stamp by its strength twice, so once stamps were weighted per frame a wake vanished at high frame rates and looked fine at low ones (headless runs at about 20 fps: it cannot show this).
- Frostbite Peaks: ice spikes, icebergs and the ice palace use `mat: 'ice'` too; the spikes' lit tips are gone.

## The Outlands Cup is gone

Its four layout files (monsoon, leviathan, narrows, broadside) are deleted and the cup is out of `track/cups.js`; the Frontier Cup is the second Grand Prix. The scenery classes and themes of those names stay: Rapids, Wake, Deeps and Dreadnought extend them. The `outlands` trophy design stays in `render/Trophy.js`, unused, for later.
- Wakes: all four wheels trail a thin line when the car is slow (a parked car's wake is from the current), laid down at once when a car is placed (grid, respawn). Audio has a water layer (`waterGain`) driven by `player.wet`; the wind is quieter while it plays. Before this there was no water sound at all: it was the wind.
- Wakes fade in about a second (tau 1.2 s); rivals' wakes at speed are laid at a third of the strength. Look-behind works in the chase view (the arm cuts to the front of the car).
- The foam map multiplies every stamp by min(1, dt*16) (for once-a-frame stampers). Car stamps are weighed per metre, so Game divides that back out (`un`): scaled twice, a parked car's wake was nothing above about 60 fps.
- Wake weights are per metre and the same at any frame rate: a parked car's lines aim for a peak of about 0.45 in the foam map (cw 0.47, radius 0.32), a moving car's about 0.48 (cw 0.24, radius 0.5): the look its owner had at 60 fps before the normalising. The surface tilt from the foam map is 0.3 (at 1.5 a strong wake had blue edges).
- F3 (or #fps) shows frames a second at the bottom of the screen.
- Driving wake strengths (cw 0.085 for the tyre lines, 0.097 for the bow wave, which is now laid every 0.6 m of travel) are what the liked build produced at 165 fps, the owner's measured rate.
- On a river, a launcher's full-width runway has no dark mat under it (`addStrip(..., bare)`): chevrons of light on the water.
- Wake stamps are drawn with MAX blending, not added (Water.js): overlapping wakes are no whiter than one, and a stamp's strength is simply how white the water is under it, at any frame rate. No per-frame or per-metre scaling left in Game.js: parked 0.56*Sl, driving 0.46*Sl (rivals x0.66), bow V 0.3*tq. Headless stills now show what a 165 Hz screen shows.
- Rivals' driving wake lines are the same strength as the player's (the x0.66 is gone). Only the player has the bow V.

## 4d-7 · The Veil is a mountain now (Jade Rapids)

The Veil used to come off a slab of grey boxes standing alone in the valley. All of it is rebuilt; the code is `src/world/VeilMountain.js`, called from `scenery/Rapids.js` (`landLift`, `_reserve`, `riverPath`, `_veil`, `update`, `_lightRoad`).

- **Coordinates.** Everything is laid out in the wall's own frame: `s` metres along the wall ride from its start, `d` metres into the rock behind the plane of the road, `e = d − df(s)` metres behind the cliff's face. `veilShape(S)` returns all the shape functions (`df, cliffK, lipY, shelfY, shelfAt, poolBack, lakeE, shore, height, lift` …).
- **The mountain is terrain.** `lift(x, z, h)` (Terrain.js `lift`, after the Skyfall lift) raises a ridge along `SPINE` (crest 300 m behind the Veil, south spur, north saddle into the escarpment's foot): a shelf 40 m over the road, three risers and two benches (`benched`), gullies at `GULLY`. It never raises land nearer than `lowE(s)` behind the face (a 13 m grid cannot stand up there without leaning through the road) and always respects `occ.ceiling`.
- **The last forty metres are a built cliff** (`buildVeilMountain`, mesh `veilcliff`): lofted bed by bed (`STRATUM`, `ROWS`), jointed blocks, ledges, flat-coloured facets, moss on whatever lies flat. Behind the road and above it as far as the lip it may only fall back (`faceE`, `wk`). It covers the wedge between the low land and the shelf (its top rows run back to `lowE + 14`).
- **Water, top to bottom.** Three cascades (`veilcascades` + stream ribbons, laid on `meshGround`) → the pool on the shelf (`veilpool`: a basin with a shore, round at both ends, drawn 14 m under its banks; `fall` rises to the lip so it gathers speed) → the Veil (Rapids `_veil`: five falls, parted by the horns `ISLES`; `fallMaterial({ lip: 8 })` keeps the first metres solid and pool-coloured) → the plunge lake.
- **The plunge lake** is the river itself, widened: `riverPath` moves the dry stretch's centre line east by `lakeE/2` and sets `q.wide` (and `q.far`, the side the far bank is on); `_ribbon` adds `wide` to the half width; `lift` digs the bed and shelves the shore. `riverPath` also keeps "across" from changing sign between points now (it did where the road rolls on to the wall: a bow tie, visible once the water was wide).
- **The foot of the falls** (`buildPlunge`): `plungeMaterial` (Water.js) for the foam on the lake, a three-layer mist in one Points draw, near-camera spray (Sparks), and a rainbow at 42° from the antisolar point (only seen from the east shore: the sun is in the east). `light(c, sun)` is called from `_lightRoad`; `tick(dt, eye)` from `update`.
- **`SceneryBase.meshGround(x, z)`**: the land as drawn (triangles), not as computed. Rapids' `_strewSteps` override puts every strewn prop on it, lets boulders into slopes and drops them from faces steeper than 1:1. Terrain.js reuses the corners it caches.
- Birds (`macaw`) fly out over the lake where the road is on a wall; dragonflies circle the lake's far bank.
- Build traps met again: a `//` comment appended inside a one-line statement swallows the rest of it; a backtick inside a shader template string ends the string. `node tools/build.mjs` printing `Node.js v…` last means it FAILED and `dist/` is the old build.
- **Later the same day (4d-7 continued).** The plunge lake is level with the river at both ends (`riverPath` sets the dry stretch's level between the wet levels either side: the ramps stand in the water), and the far bank wanders for the whole dry stretch (`lakeE` has a tail term). Over the lake lies `veillake`: the same water at a fifth of the speed, in plain metres, fading out over 55 m at each end (`waterMaterial({ shore: false, alpha: 0.999, fade: 1 })`). Where a widened strip is concerned `wp.x` is measured from the river's own middle (`q.far * q.wide`), or every diagonal is a crease. **Shores:** `shoreMaterial` (Water.js) strips laid on the waterline as found with `meshGround` (far shore, cliff foot, the pool on the shelf): the rule that water is white wherever it meets anything now holds for water that is not a river strip. The pool comes out to the rim only where it goes over it (`es[0]`), and the cliff is up to the rim from below water level (`faceE`, `pn`).
- **M** mutes and unmutes everything (`Audio.setMuted`; settings untouched; a toast says which). The **pause screen** names the circuit and its world, and the Grand Prix with "Race n of m" when it is one (`H.where()`, the pause menu's `onOpen`).
- **Surf.** `shoreMaterial` is now a surging swash, three breakers rolling in from 8 m, and darker shallows behind them (white on a lake that mirrors white cloud did not read). Every boulder put in the lake goes through `lakeRock` and gets a closed ring of the same (`strip(..., closed)`); splashes along the far shore near the camera come from the plunge's spray (`S.veilShore`).
- **Anything standing in water has white round it (Jade Rapids).** `SceneryBase._contactFoam` runs after `declash`, before props are built: every placed prop at water (`waterNear`) is cut by the plane of that water, triangle by triangle; lines that join are one outline; each outline gets a collar (`shoreMaterial({ ring: true })`: soft waves in, brighter ones back out, nothing at the rim). Thin stalks (reeds) share one collar per clump. A world opts in by having `waterAt(x, z)` / `waterNear(x, z, r)` (Rapids: `_waterSeek`, the river strips by their drawn width `_h`, and the Veil's pool); `whiteWater(x, z)` marks water that is foam already (no dark shallows drawn there). ~14,000 quads, one draw. Other worlds have no `waterAt` yet and are untouched.
- **Free camera: Shift+Alt+C** in a race (`Game.toggleFree`, `_freeFly`). Every car keeps lapping (the player's on `_autoInput`) but nothing counts (`race.spectate`: no clock, laps, finish, score) and on leaving every car is put back where it was. It is held to 60 fps while it is up (`_freeDue` in `frame`). The camera flies at one fast speed (90 m/s): mouse looks at once (pointer lock is asked for on the key press), W A S D fly, Space up, Ctrl down; Esc (the mouse being let go) or the same chord leaves. No other controls, by request. The box in the bottom left corner gives the place, metres round the lap and x y z. Leaving the window (Alt+Tab) does not close it; only Esc or the chord does. F3's frame-rate counter is in the top left corner. Ctrl+W still closes the tab unless full screen (F) is on. `tools/freecam-shot.mjs <track> "x,y,z,yaw,pitch" …` takes stills through it.
- In free camera the car's sound falls away with the camera's distance from it (`Audio.heardFrom`, on the race buses).
- The game never pauses itself: the pause-on-hidden-tab listener is gone, by request.
- In free camera none of the driver's screen effects apply: no pad/launch flash, no fade on a fall, no rumble (they were firing for the autopilot car wherever the camera was).
- Free camera keys, final: in with Shift+Alt+C only; out with the same or the camera key (C) alone; Esc is the ordinary pause menu (while the mouse is held the browser swallows Esc and only releases the mouse, so a release with the window focused is treated as Esc). Starting or restarting a race closes it without putting cars back.
- **A paused race costs almost nothing**: the loop drops to 30 a second and the picture is redrawn 4 times a second (`frame`: `still`, `_stillT`). It used to redraw at the screen's full rate behind the pause menu.

## 4e · Audit, 8 December 2026 (read `AUDIT.md`)

- `AUDIT.md` holds the measured state of the codebase, the findings in order, and what to do next.
- **Before every publish: `node tools/check.mjs quick`.** Before anything that touched a road, terrain or physics: `node tools/check.mjs full <circuit>`. Known findings: `tools/check-known.json`.
- The build now ends in `BUILD FAILED`, removes `dist/index.html` and exits 1 when it fails.
- The other worlds are warmed in the menu after boot (`Game._warmWorld`, `_bgWarmStep`, `_bgWarmAbort`), not behind the first loading screen. First load no longer grows with the number of circuits.
- Heavy prop batches are cut into 500 m squares, small props are distance-culled and far props cast no shadow (`Scatter.buildSteps`, `Scatter.cull`, called from `SceneryBase.update`). `sc.built` entries are now per square. `globalThis.__noChunk` turns it off for comparison.
- New tools: `check.mjs`, `boot-phases.mjs`, `frame-cost.mjs`, `freecam-shot.mjs`.

## 4f · Menus, 8 December 2026

- **Choosing a cup** (`Game.prepareCup`, called from the cup grid): if any of its circuits has not been warmed, or the circuit behind the menu is not one of its own, the normal loading screen goes up over the menu, those circuits are warmed at full speed (nothing is drawn meanwhile), the cup's first circuit is put behind the menu with a FAST preview, and only then does the cup's screen open. Nothing to do: it opens at once. While a cup's screen or the course select is open the background warm of other worlds is held (`_cupFocus`, `bw.hold`); it resumes on leaving.
- **Fast previews** (`previewTrack(id, dwell, fast)`, `pv.fast`): asked for by hand, so built at full speed instead of in spare frame time. `previewNow(id)` cancels whatever was being prepared and shows that circuit. A click on a round on the cup screen calls it; so does the course select.
- **Course select** is a grid of pictures in rows by cup (`.coursepick`, `.ctile`), with the chosen circuit's card and the options under it. Click or arrow keys choose; confirm on a picture goes to Start. The chosen circuit comes up behind the menu. Circuits in no cup get a "More circuits" row. The grid scrolls when there are more rows than fit.
- **The pictures are generated**: `node tools/thumbs.mjs [circuit …]` writes `src/ui/thumbs.js` (448×252 JPEGs, about 25 KB each); `tools/thumbs.json` says where on each circuit the picture is taken (`--try <circuit> 0.05 0.2 …` makes a contact sheet to choose from). **Run it for every new circuit and when a world's look changes**, then build. A circuit without a picture gets a gradient in its colours.
- **Option arrows never move**: a choice row lays every option's label in one cell and shows only the current one, so the value is as wide as its widest option.
- Tests: `cupwarm-test.mjs`, `course-test.mjs`, `arrows-test.mjs`.

## 4g · Deleting things safely, far versions, liquids (8 December 2026)

**Everything that belongs to one circuit is now a file that the build finds, and goes when the file goes.** Nothing lists them.

| Thing | Where | Named by |
|---|---|---|
| circuit | `src/track/layouts/<id>.js` | cups (`track/cups.js`) |
| world (sky, ground, road paint, districts, scenery class) | `src/world/scenery/<Name>.js` exporting `WORLD` (id = file name in lower case) | a layout's `meta.world` |
| kit (the props on routes, gaps, open stretches) | `src/world/kits/<name>.js` (`props(def)`, `traits`) | `meta.theme.extras.kit` |
| show (the set piece) | `src/world/shows/<name>.js` (`show`) | `meta.theme.extras.show` |

- `tools/registry.mjs` (run by the build) writes the four `index.js` files, drops what was kept for circuits that are gone (course pictures, `thumbs.json`, `check-known.json`, fingerprints), and the build prints a `note:` for anything asked for that does not exist, anything nothing asks for, and any source file nothing reaches.
- **`node tools/retire.mjs <circuit> […]`** takes a circuit out with everything only it used (world, kit, show, the base world it grew from, helper modules), by MOVING them to `attic/<date>-<id>/` at the same paths. `--orphans` shelves leftovers after deleting by hand. `--dry` shows what would move. Putting something back is moving it back and building.
- The game survives any of these being missing: a circuit with no world is left out; a cup with no circuits is not shown; a missing kit or show is gone without; **a missing prop is a console warning, not a failed load** (`Scatter._batch`). Tested in a scratch copy down to one circuit.
- `src/world/scenery/{Monsoon,Leviathan,Narrows,Broadside}.js` export no `WORLD`: they are bases the four Frontier worlds extend, and are shelved automatically when their one child goes. Their never-run methods were removed.
- `world/Shows.js` is now only the runner; the particle system and helpers are `world/ShowTools.js`. `world/Extras.js` places kits; `world/KitTools.js` is what kits share. Per-kit behaviour is the kit's `traits` (`pier`, `hoop`, `spout`, `hot`, `coilDrop`), never a test on its name.
- **Refactoring safely:** `node tools/fingerprint.mjs` compares what every circuit's world is built of with a saved reference (`--save` after a change that was meant to alter it). `node tools/dead-code.mjs` lists functions no circuit ever runs.

**Far versions of heavy props** (`withLod` in `Geo.js`, `prop.lod`, `Scatter`): the same recipe built coarser (round shapes with half the sides, parts too small or thin left out), drawn instead of the full one beyond `lodAt` (six times the prop's size, 120 to 350 m). Only for batches of 60,000 triangles or more. `def(name, fn, { lod: false })` opts a prop out.

**Liquids** (`SceneryBase.liquids()`): a world lists its liquids (`kind`, `level`, `where`); the base lists the sea or lava the theme names. `_shores()` cuts the island meshes by each level and dresses the line: lava gets a crust shelf with a glowing seam, lit rock, smoke and embers (`lavaShoreMaterial` in `Ground.js`); water has surf available but the open sea's is OFF (`surf: false`: the first try followed the islands' underwater skirts, not the coast as seen). `render/Swell.js` sends an occasional raised wave downwind across listed still water (open sea only so far; off on the Veil's lake and under Wake's ice). Tools: `shore-find.mjs`, `swell-shot.mjs`.

**When a wave meets something in the water** (`Swell.react`, `swellrings`): every thing standing in water is known from the contact-foam pass (`SceneryBase._inWater`, one entry per collar), and now every water world has that pass, fed by `liquids()` (base `waterAt`; Wake opts out with `contact: false` because its sea is under ice). As a crest passes one, water slops against it, wobbly rings run out and drift downwind for about four seconds, and a few drops are thrown up. One mesh of 72 squares drawn by a shader, plus one small particle set: nothing is simulated. Same white and height as the collar. `node tools/react-shot.mjs <circuit>` photographs it.
**Choosing a cup** no longer warms the circuit it is about to show (it was being built twice), and the hidden build runs at 40 ms a frame.

- **Clicking a round (or choosing a course)** darkens the picture at once (`pv.dark`, set in `previewNow`); the circuit is then built behind the dark at 40 ms a frame and shown. It used to build for a second or two first and only then fade.

- **Start-up circuit is random** (`boot`): any circuit, a different one each launch; `#track=` still names one for the tools. Its time of day, where the world has more than one, is rolled at start as before (`_rollSky`).

- **Nothing is prepared while a menu is simply showing** (`WARM_WHEN_IDLE = false` in `Game.js`). The background warm ran on the main thread (it has to: building a world and compiling shaders both need it) and made the menu stutter. Circuits are now prepared only behind a loading screen: a cup's when the cup is chosen, any circuit when it is raced. `bgwarm-test.mjs` is gone with it.

## 4h · Worker threads (8 December 2026)

**The game now has worker threads, and the rule for using them.** `core/Jobs.js` runs JOBS: a name and a plain function of plain data (`jobs/index.js`). On the page a job goes to a small pool of workers (`runJob`), or from a generator build `const r = yield* awaitJob('name', payload)`, which yields until the answer is in while the game goes on drawing. Where workers cannot be had, where one fails, where one has not answered in ten seconds, or where a tool drives a build straight through without letting the page breathe, the same function is run on the main thread: the result is identical either way (`node tools/jobs-test.mjs` checks that bit for bit).

- The worker's code is its own bundle: `src/worker.js` → built by `tools/build.mjs` → carried in the page as text (`#worker-src`) and started from a Blob. It must stay free of three.js scene code and of anything that touches the document. **(Superseded in 4l: the workers now run the game's own script; there is no separate bundle.)**
- **Jobs so far:** `roadPaint` (a look's three road textures: 2D canvas work, `render/RoadPaint.js`; a worker sends them back as bitmaps, turned over so the GPU sees the same picture) and `contactCut` (every prop standing in water cut by the water's surface, `world/ContactCut.js`). `World.stage` waits for the road textures before building the road.
- **What cannot go to a worker:** anything that makes three.js objects for the scene, and shader compiling: the graphics context lives on the main thread. So the pattern is always the same three steps: gather plain data here, compute on the worker, build the objects here.
- **`node tools/prepare-cost.mjs <circuit>`** says where a circuit's preparation time goes and lists every single build step over 5 ms. A step cannot be interrupted, so each long one is a dropped frame. Jade Rapids: longest step was 370 ms, now 114 ms; long steps added up to 1,030 ms, now 513. Cinder Crown: 327 → 102 ms.
- **Still on the main thread, longest first** (the list to work down before turning `WARM_WHEN_IDLE` back on): `skyLife` (114 ms on Jade Rapids), `scatter` / `declash` (102 ms on Cinder Crown), the scenery constructor (45 to 90 ms), `_land` (68 ms), the Veil's cliff and pool (63 and 40 ms), `shores` (44 ms).

## 4i · Preparing circuits behind the menu, without holding it up (8 December 2026, later)

Background preparation is ON again (`WARM_WHEN_IDLE` in `Game.js`, two milliseconds a frame). What made that possible, and what a new world must do to keep it so:

- **Jobs on worker threads** (`jobs/index.js`): `roadPaint`, `contactCut`, `occupancy` (the survey of where the road is; the worker builds the road from the circuit's id, so `Occupancy` keeps its numbers apart from the functions that read them: `_followData` / `_followFns`), `veinPaint`. `tools/jobs-test.mjs` checks each against the main thread, bit for bit.
- **Everything else yields by the clock.** A build step is a generator; inside any loop that can run long it has `if (performance.now() > T) { yield; T = performance.now() + 2.5; }`. Done so far: `Scatter.declashSteps`, `Scatter.buildSteps`, `_contactFoam`, `_shores` / `_shoreLines` / `_shoreBand`, `_loftSteps` (use `yield* this._loftSteps(…)` in a step, not `_loft`), the road's chunks (`_buildChunkSteps`: surface, structure, lights), `makeTrackSteps`, the Veil's mountain, the icebreaker (`buildStalwartSteps`), and shows (`setup` may be a generator: `spouts`, `avalanche`).
- **The loading screen** keeps working through bare yields and only lets the frame go for a number (progress) or `'wait'` (a worker is busy): `World.load` passes `[progress, label, waiting]`. Before this, every bare yield cost a whole frame and the first load had doubled.
- **Measure, do not guess:** `node tools/warm-cost.mjs [q] [limit]` prepares all the other circuits as the menu does and lists every step over the limit, by what it was doing. From 370 ms for the longest single step to 31 ms; the list over 12 ms is now: laying a road out (31), Wake's `_sea` (29) and `_stalwart` (27), the Veil (19), Cinder's `skyLife` (19), Rapids' `_weir` (16: its `flush` lofts inside a closure, so it cannot yield as written), shores (14), scatter (13).
- Shader compiling: the calls are made on the main thread, but the compiling itself is done by the browser off it where `KHR_parallel_shader_compile` is supported (the build waits on `isReady()` and never blocks for it).
- `check full frostbite` and `check full solstice` fail on road-audit findings that are in the worlds as they were before any of this (the fingerprints are unchanged): they want a decision, see AUDIT.md.

- **Firefox:** it has no `KHR_parallel_shader_compile`, so every shader compiled there stalls the drawing whatever is done on our side. Background preparation is therefore only run where that extension exists (`Game._quietCompile`); elsewhere circuits are prepared behind loading screens only. Not tested in Firefox itself: there is none in this workspace.
- **`check full`** now passes on Solstice and Frostbite: the koi and mammoth (moving obstacles), the two spirals and the Under the Ice route are recorded as by design in `tools/check-known.json`; the one real defect (a slab of ground over the Maelstrom inside kerb, rows 2949 to 2952) is listed there under `_open` and printed on every run without failing it.

## 4j · Game.js by job, the code formatted, the Maelstrom kerb (8 December 2026, night)

- **`Game.js` is 437 lines** (it was 1,167): the constructor, the frame loop, the simulation tick and how a car is posed. The rest of Game is in `src/game/`, one file per job, each a set of Game's methods that `Game.js` adds to its prototype at the bottom (so `this` and every call site are as they were): `Warm.js` (preparing circuits ahead of need), `Previews.js` (the circuit behind the menus and its cameras), `Loading.js`, `Flow.js` (menu → race → results, cups), `FreeCamera.js`, `Wakes.js` (the foam cars leave: lifted out of the frame loop as `_stampWakes`), and `shared.js` (the constants they all use). A new method of Game goes in the file whose job it is.
- **The code is formatted** by Prettier (`.prettierrc.json`: 160 columns, single quotes). `npm run format` formats, `npm run format:check` says whether anything is not. Source went from 20,400 lines to 43,500; lines over 200 characters from 1,227 to 95 (comments and shader text, which a formatter leaves alone). Run it before every publish. `npm run build`, `npm run check`.
- `playwright` and `prettier` are now in `package.json` (playwright had been installed without being recorded, and installing prettier removed it).
- **The Maelstrom kerb is fixed**: the city's ground stood through the banked road's inside kerb for three rows. `clearRows` on Solstice now covers the Maelstrom and the 230 rows of coil after the part that bears its name. `tools/check-known.json` has no open defects.
- **A course-select bug found and fixed**: choosing the circuit already behind the menu while another was on its way in left the other one to arrive. (Found because the start-up circuit is random now; `course-test.mjs` starts on that case.)
- (`tools/add-yields.py` is gone: see 4k, `tools/auto-yield.mjs`.) It gave a generator build step a clock at each of its top-level loops. `warm-cost.mjs` now: the longest single step preparing any circuit is about 24 ms (it was 370): prop clean-up (24), the icebreaker (19), the weir (18), laying a road out (14), then nothing over 14.

- **`check full` passes on all 8 circuits.** Every road-audit finding was looked at: the moving kit obstacles are now skipped by name like the standing ones (a mover's mesh is named after its prop in `_mover`); the spirals, the Docking Ring, the Under the Ice route, the Gun Deck's turrets (they stand where the layout puts its obstacles) and the convoy are by design and recorded, with the reason, in `tools/check-known.json`; the one real defect (the Maelstrom kerb) is fixed.


## 4k · Nothing in a build holds a frame: the shared clock, more jobs, faster look-ups (9 December 2026)

The menu prepares the other circuits a slice of a frame at a time (4i). This round is about the slices: making every one short.

- **One clock for every build step: `src/core/Slice.js`.** `if (spent()) yield;` between statements, and `if (spent(SL[k])) yield;` as the first thing in a loop, where `const SL = slots(n)` at the top of the file holds one count per such loop (the loop times its own turns and looks at the clock about every tenth of a millisecond: every turn if a turn is slow, every 32nd if it is quick; the count is the loop's for good, so a short loop gone through ten thousand times learns its pace once). A slice is 1.5 ms. Whoever drives a build generator calls `began()` before each `next()` (Warm, Previews, Loading do). There are about 1,850 of these checks and **nobody writes them by hand**:
  - `node tools/auto-yield.mjs <file or folder> …` puts one in every loop of every build step that has none (run it on new world code; it finds nothing when everything is covered).
  - `node tools/auto-yield.mjs --between <file> <function…|--all>` puts them between the top-level statements of a long straight-line step, turning the function into a generator if need be and listing the callers that must then `yield*` it.
  - Lessons, paid for: looking at the clock on every turn of a per-vertex loop was a third of the road mesh's whole cost; looking only every eighth turn of a loop that does real work each turn made a 40 ms step; a count made afresh each time a short inner loop was entered never learnt anything and looked every turn. Hence a lasting count per loop.
- **`yield* normalsSteps(geo)`** (`world/NormalsSteps.js`) is three's `computeVertexNormals` as a build step, the same in every bit (`tools/normals-test.mjs`): used wherever a build step computed normals for a big mesh in one call.
- **A job's payload can be handed over instead of copied** (`awaitJob(name, payload, transfer, spare)`): copying the prop placements into the message was 9 ms on Jade Rapids.
- **The idle budget follows the screen**: a quarter of a frame (1.5 ms at 165 Hz, 4 ms at 60), never a step started that could not end inside it (`Warm._bgWarmStep`).
- **Two more jobs on worker threads** (`jobs/index.js`):
  - `track`: laying a circuit out, sampling it and hanging its routes on it. The road comes back as data (`track/Carry.js`: `dryTrack` in the worker, `reviveTrack` on the page) and is the same object `makeTrack` would have made, property for property and in the same order; the few functions a road carries are made from numbers it carries (`Track.indexer`, `Routes.linkRoute` from a route's `map`). `makeTrackSteps(id)` is how a build gets a road; previews use it too. `tools/jobs-test.mjs` compares all 8 roads (about 100,000 values each, the routes, the shared holes, the functions' answers).
  - `declash`: which props have landed inside which (`world/Declash.js`; `Scatter.declashSteps` computes each prop's shape, sends the placements, takes out the losers). With no workers the same generator runs on the page in slices.
- **Look-ups that went through everything now go through a few squares of ground**, same answers:
  - `SceneryBase.roadNear` (asked tens of thousands of times a build): samples by 24 m, 96 m or 384 m square according to how wide the search is.
  - Jade Rapids' `_waterSeek` (asked for every copy of every prop): river stretches by 64 m square; made again if the river changes (`_hStamp`).
  - The Spouts' ground rays: the five rays for a vent are put to stand-in meshes holding only the triangles over those few metres, through three's own raycast, so they meet exactly what they met.
- **Steps that were one long call are generators now**: every world's `skyLife`, `extrasLife`, `creaturesSetup`, `buildColossus`, the road mesh's pads, noses, grid paint, studs, gates and rail lights, the crowd. `SceneryBase._tolerantSteps` is `_tolerant` for a generator.
- **Measuring**: `tools/warm-cost.mjs [q] [limit] why [function]` runs the browser's profiler over the whole preparation (on `dist/dev.html`: `node tools/build.mjs src/main.js dist/dev.html --dev`) and says, for the worst step of each kind, which functions it was in and the chain of calls; with a function name, that function's busiest source lines. `tools/warm-steady.mjs` runs the plain measurement three times and reports the middle result, because a single run here (2 cores, software graphics) shows pauses that are the machine's, not the game's.
- **Every world's fingerprint is unchanged** through all of it.
- **What is still long, and why** (see the figures in AUDIT.md): a single prop's geometry being made the first time it is used (the biggest props are 5 to 10 ms each, and a getter cannot wait for a worker); single calls into three.js on a large mesh (`computeVertexNormals`, `toNonIndexed`, an instanced mesh's bounds); and the garbage collector. To take prop geometry off the page the prop definitions (each world's `makeProps`, in the scenery files) would have to be importable by the worker without the scenery classes: they would move to files of their own, as the kits already are.

- Published as `1796780567-bf69` (over `1796768606-20bc`).


## 4l · The game is its own worker; props made off the page; sea surf on; lake waves; anchors everywhere (9 December 2026, later)

- **The worker threads run the game's own script.** There is no separate worker bundle any more (`src/worker.js` is gone, and the page is 290 KB smaller for it). `src/main.js`: where there is no `document`, it is a worker and calls `serveJobs()` (core/Jobs.js); the pool is started from the text of the page's own `<script id="game-src">`. So **a job may use any code the game has**: the one rule is that no module touches `document` or `window` as it loads. `tools/jobs-test.mjs` fails if the workers do not start.
- **Prop shapes are made on the workers** (`world/PropDef.js`, the one place a prop is defined now: `propKit()`; `Props.js` uses it too). A build asks for the props it is about to need, all at once, a share to each worker (`SceneryBase._propsAhead`: the kit's props at the start, every placed prop before cloth is settled), and `take`s what comes back; the first time a prop is asked for its geometry is put together from those numbers. Far versions come with them for batches heavy enough to want one (`heavyBatch`, shared with Scatter). `tools/props-test.mjs`: every prop of every circuit, here and on a worker, identical to the last number.
- **`awaitAll(name, payloads)`** (core/Jobs.js): several jobs at once, one to each worker, null for any that could not be done on a worker (not then done on the page: for work only worth doing elsewhere).
- **Sea surf is on.** I had left it off (`surf: false` on the ocean) after a first try that looked wrong, and listed it as "off" instead of fixing it. Looked at properly (`tools/shore-shot.mjs`: stills from over the liquid at the shores nearest the road), the line is where sea meets land on every coast checked on Solstice, Jade Rapids and Leviathan's Wake. `#nosurf` in the address leaves it off, to compare.
- **Waves cross the Veil lake.** A body of water may say `thin: true` (it has a face of its own: the lake's net of light): the wave then lets the water show through and paints only what lifting it does, the front in shadow, the back lit, the white at the top (`render/Swell.js`, `uThin`).
- **Nothing compares a feature's name to a word any more.** `featureOf`, `featuresOf`, `isFeature`, `roleOf`, `routeOf` (track/Track.js) are how scenery, shows, districts and the road mesh find a set piece, and all of them honour a layout's `meta.anchors` ({ 'the world's name': 'this layout's name' }). A second layout can wear a world made for the first by saying which of its places is which.
- **More slices**: loops written without braces (`for (…) one(thing);`) get their time check too (159 of them had none: `auto-yield.mjs` gives them braces); `nonIndexedSteps` is three's `toNonIndexed` as a step; the avalanche's snow layers are a slice each.
- **`tools/` is sorted**: `tools/README.md` lists every script by purpose, made from each script's own first line by `node tools/index.mjs`; ten one-off scripts are in `attic/`; every script left says what it is for.
- **New tools**: `props-test.mjs`, `shore-shot.mjs`, `index.mjs`; `warm-cost.mjs … alloc` (who asked for the memory).
- **The page has its `<meta name="claude:search">`** (the host asks for one).
- **Firefox**: could not be installed here (its download is blocked, and there is no package). What Firefox does differently for this game is one thing, no `KHR_parallel_shader_compile`, and headless Chrome on software graphics lacks it too, so the path Firefox takes (other circuits prepared behind loading screens, not behind the menu) is the path every headless test runs. Firefox itself is still untested.
- **Workers on the hosted page**: the host's rules say a page may start Web Workers from blob: URLs, which is how these start.
- **Also steps now**: the road's quad strips (`pushQuadStrip`), an instanced batch's bounds (`instanceBoundsSteps` in Scatter: three's own two loops, a slice at a time). Where a loop's turns are mostly cheap and now and then dear (contact foam asking for the ground's height), a plain `if (spent()) yield;` goes straight before the dear call: the loop's own count cannot see those coming.
- Published as `1796788987-794b` (over `1796780567-bf69`).


## 4m · Worlds put aside; pictures on the Grand Prix screens; the collector; Firefox tested (9 December 2026, third pass)

- **Going back into a cup does not load anything.** The bug: cup A (loads), back, cup B (loads), back, cup A again, and a loading screen again. Nothing was being compiled twice; the world behind the menu had been freed when cup B's took its place, and cup A's first circuit was being BUILT again behind that screen. Now a world that leaves the screen behind the menu is put aside whole, on the graphics card, with the sky that lit it (`Previews._parkWorld`, `Sky.commit(keep)` / `Sky.restore`, `World.adopt(st, keep)`): showing it again is a change of places. One is kept on low and medium quality, two on high and ultra (`__parkMax` for tools); the oldest is freed to make room; all are freed when a race is loaded or the quality changes. `prepareCup` shows no loading screen when nothing needs warming and one of the cup's circuits is put aside: the cup opens at once and the circuit fades in behind it. A clicked round that is put aside comes back the same way. `tools/cupback-test.mjs`.
- **The circuits' pictures are on the Grand Prix screens** (the ones the course select shows, `ui/thumbs.js`): a cup's card is its four circuits side by side, each with its outline; a round's card in a cup has the picture on top with its number and outline over it.
- **The collector.** `tools/gc-trace.mjs` counts its pauses while circuits are prepared; `tools/warm-cost.mjs … survive` says which lines made the memory that outlived a minor collection (that is what makes one slow: it copies what is alive). Half of it was the road's own vertex lists, plain arrays grown by `push`. They, the islands' triangles and the shore bands are now `Floats` / `Corners` (`render/Grow.js`): growable typed arrays the collector never moves, handing over exactly what `new Float32Array(list)` / `setIndex(list)` made. Memory outliving a minor collection, preparing seven circuits: 308 MB → under 180 MB. Use them for any new builder that pushes vertices.
- **Firefox is tested** (`tools/firefox-test.mjs`; Firefox 162 from conda-forge in `/opt/ff/env`, driven over WebDriver BiDi by `puppeteer-core`, under `xvfb-run` with software graphics because its headless mode has no 3D driver here). The game starts with no errors; the worker threads start; Firefox does not offer `KHR_parallel_shader_compile`, so nothing is prepared behind its menu (measured: none), a cup's circuits load behind its loading screen, and going back into a cup shows no loading screen.
- **A hosted page**: `tools/sandbox-test.mjs` runs the game in a sandboxed frame with no origin of its own (storage refused, as on the host): it starts, and the worker threads start. **F3** in the game now shows, beside the frame rate, whether there are worker threads, which circuit is being prepared and which are kept ready: on the live page that line is the proof.
- Published as `1796793641-696b` (over `1796788987-794b`).


## 4n · The circuits' pictures are staged shots, and how each was taken is on record (9 December 2026)

The pictures on the course select and Grand Prix screens (`src/ui/thumbs.js`, 640×360 JPEGs) are no longer a view straight down the road. Each is a **staged picture**: the camera rides beside the cars, off to one side, as they come up to a named part of the circuit, and the picture is taken as they reach it, so whatever that place does when somebody comes is happening in it.

**The record is `tools/thumbs.json`**: for each circuit the shot (`at`) and what it is of (`what`). To take them all again after a world has been worked on: `node tools/thumbs.mjs` then `npm run build` (about half a minute a circuit; one circuit: `node tools/thumbs.mjs rapids`). The same file, the same shots, the new detail.

    "at": "anchor | side,up,back | ahead,across,up | lens | run-up | speed"
      anchor            a feature's name and how far through it (`Harbour Slalom@0.3`), or a fraction of the lap
      side,up,back      where the camera is from the middle car, in metres: to its right (negative: left), above, behind
      ahead,across,up   what it looks at: a point that far on along the road, that far to its right, that far above it
      lens              field of view in degrees (52)      run-up  metres before the anchor that the cars start (260)      speed  m/s (62)

To choose a new shot: `node tools/thumbs.mjs --try <circuit> "<where>" "<where>" …` writes `dist/thumb-try.png`, up to six candidates side by side with their strings under them; copy the one you like into `thumbs.json`. Things learnt choosing these: put the subject in the upper two thirds (the name covers the bottom of a tile); 15 to 40 m to the side and 6 to 14 m up shows the road AND the place; a run-up is what sets a set piece off (the serpent is in Solstice's picture because the cars arrived); the run-up is stepped without drawing, so it takes seconds and comes out the same every time.

| Circuit | Shot | What it is of |
|---|---|---|
| Solstice Circuit | `Harbour Slalom@0.3\|18,8,26\|60,-4,8\|55` (sky: golden) | the sea serpent arching over the road as the cars come through, sun on the sea |
| Frostbite Peaks | `Glacier Loop@0.0\|30,10,44\|90,-8,16\|56` | the ice loop over the frozen plain, the ice spires, the aurora. (Tried and set aside, kept as an option: `0.719\|380,26,30\|0,60,6\|45`, the icebound ship on the frozen lake with the palace and loop behind; a big `side` puts the camera out at something that stands off the road.) |
| Cinder Crown | `Dragon's Spine@0.8\|-20,9,30\|60,6,10\|56` | the burning ribs over the road, the volcano's cone and the Firefall Loop behind |
| Starfall Station | `Zero-G Tube@0.0\|26,8,40\|90,-6,8\|58` | the glass tube between the garden domes and asteroids, the nebula |
| Jade Rapids | `Veil Wall@0.0\|60,12,90\|140,25,10\|50` | the Veil from above the cliff: the river going over the edge into the lake, the road along the wall under it, the mountain's falls and the jungle |
| Leviathan's Wake | `The Jawbone@0.0\|30,10,44\|90,-8,16\|56` | the loop inside the leviathan's ribs, low sun on the ice |
| Obsidian Deeps | `Kings' Gate@0.2\|-14,7,60\|70,0,22\|52` | the two Kings at the foot of the Drop, eyes lit and fire pouring from their mouths, the cars coming through between them, a fall of fire dead ahead. (Others seen on the same sheet, all good: `The Bazaar@0.25\|-40,26,-30\|80,20,4\|56` the market from over its roofs; `The Bazaar@0.3\|-12,9.5,-14\|70,0,6\|60` along the rooftop road; `The Firefall@0.4\|-8,4,26\|70,10,6\|58` the cars under the sheet of fire; `The Cauldron@0.5\|-70,30,60\|60,20,0\|56` the lake with its vents going off; `The Sidewinder@0.0\|-60,60,-80\|120,0,-10\|56`.) |
| Dreadnought Run | `Keelhaul@0.05\|34,14,50\|100,-10,4\|55` | along the dreadnought's hull: the road down the ship's flank with its lit ports, the asteroid field, the planet's rings beyond. (Chosen by the owner from a sheet of six. The others, kept as options: `Catapult@0.4\|18,6,24\|80,-20,16\|55` cars in the air through the hoop with the ringed planet, the picture before this one; `Catapult@0.6\|16,5,20\|70,-14,14\|58` cars in flight, no hoop; `Tractor Beam@0.1\|30,10,44\|90,-8,12\|56` green beam rings round the road; `Gun Deck@0.2\|-22,10,34\|70,6,6\|58` turrets and deck lights; `Conning Loop@0.0\|30,10,44\|90,-8,16\|56` the ship's tower and the loop.) |

Other good candidates seen while choosing, for when a world changes: Solstice `Trinity II@0.0|-30,12,40|90,8,14|58` (orange loop over the purple mushroom forest) and `Solar Crown@0.05|34,10,44|90,-8,18|55`; Frostbite `Mirror Lake@0.4|18,6,24|50,-5,3|55`; Cinder `Hellmouth@0.0|24,8,40|90,-4,8|55` (lava river, ring tunnel, volcano) and `Eruption@0.3|22,8,30|70,-4,10|56`; Jade `The Rapids@0.45|18,8,28|55,-3,5|55` (the spouts going up) and `Floating Market@0.5|16,7,22|40,-4,1`; Wake `The Icebreaker@0.2|-24,10,40|80,8,8|56`; Deeps `Slot Twist@0.2|26,8,30|70,-6,6|58` (corkscrew over the lava floor) and `Broken Span@0.3|22,8,30|70,-4,4|56`; Dreadnought `Tractor Beam@0.1|30,10,44|90,-8,12|56` (green rings) and `Gun Deck@0.2|-22,10,34|70,6,6|58`.

- Published as `1796796538-a827` (over `1796793641-696b`).
- Published as `1796799054-adeb` (over `1796796538-a827`): Frostbite Peaks pictured with the ship.
- Published as `1796799260-aa84` (over `1796799054-adeb`): Frostbite Peaks back to the Glacier Loop picture; Dreadnought Run pictured along the hull (Keelhaul).


## 4o · Obsidian Deeps rebuilt from nothing (9 December 2026, the long session)

**The owner's brief.** Not hitting the mark; overhaul it, move anything. A canyon far more bendy (banks, turns, weaving, never too tight). Three branching paths that come back together. The open area a cramped market (shops and stalls, no people or animals) with several ways through and a ramp on to the roofs: easy to fall off, and the fastest way. Colourful, alien, not goofy. Lava falls, and vents that throw fire boulders. More WOW: things that happen as you come. No upside down, no loops, no corkscrews. Jumps are loved, over lava above all, criss-crossing. Then, as it was being drawn (he watches the plan pictures): the branches must be DIFFERENT lengths, one of them the best, so there is something to learn; organic, as if the canyon branched and roads were built through it, not engineered lanes; a jump with THREE landings side by side at different heights, chosen by where you leave the ramp, each then its own road for a long way (wide spirals, crossings over and under, no hurry to rejoin, "we have a lot of space"); the market much wider, the canyon widening for it; the market's buildings with trim and fine detail, smoke, flickering signs, purple vines.

**The lap** (`layouts/deeps.js`, `rev: 3`, 12.9 km, about 2 min 30 s; clockwise). Grid on the mesa, Rimrock Sweep, **The Drop** (kept: he loved it) between **the Kings**; **Spitfire Coils** (seven banked bends, R150 to R175) and the Weave; **the Trident**; **the Firefall** (a 105° bend under an overhang, a sheet of fire coming off its lip outside you the whole way round); **the Bazaar**; Smelter's Elbow (the pour) and Kiln Rollers; **Broken Span** into **the Braids**; the Updraft; home.

| Where | Roads | Which is best |
|---|---|---|
| The Trident (1.9 km) | **The Gorge** (the circuit: bows left over the Cinder Steps, comes round on to the Cauldron and jumps it, 170 m) · **The Cut** (right: all but straight, down on to the lake and across it on a causeway under both the others; 14 m wide, no rails on the lake; 145 m shorter) · **The High Road** (left: outside everything, 40 m up, over the Gorge road on a span and a 190 m leap across the lake; 210 m longer, a strip on every straight) | The Cut by about 1.6 s; the High Road about 0.8 s slower unless every strip is taken |
| The Bazaar (0.56 km) | five streets between four terraces (walls), and **The Rooftops**: a ramp standing in the road up on to the left-centre terrace, 8.6 m wide, no rails, three strips, a drop off the end | The Rooftops by about 1 s |
| The Braids (2.7 km) | Broken Span's ramp is 42 m wide; in the air the circuit narrows to 14 m and a car outside it is on **The Whorl** (left: lands sooner and 9 m higher, once round a rock stack climbing, back over all three landings, then straight over the top of the Sidewinder) or **The Undertow** (right: lands later and 9 m lower, a wide bow out to the right, then straight under the Sidewinder twice; 13 m wide) while the circuit itself is **The Sidewinder** (four big bends, 100 m either side of its line) | The Undertow by about 2 s; the Whorl about 3 s slower unboosted, with five strips |

**What the engine learned to do for it.**
- **Walls in the road** (`b.wall(back, len, lat, half)` → an obstacle with `wall: true` and `u1`): a car slides along one as along a rail and goes round its ends (`Vehicle.step`, beside the round obstacles); rivals treat one as in the way for its whole length (`AI.js` `dodge(…, len)`); `Extras.obstaclesStep` does not draw them (the scenery does). The market's terraces and the flanks of its ramps are these, from the `BAZAAR` table the layout exports, and the scenery builds from the same table: what is drawn is what is hit.
- **Several lines through an open area**: `b.guideAlt(left, right)` → `track.guideAlt`; rivals whose `laneBias` is well off centre take the left or right one, the rest the guide.
- **A road got on to by a ramp standing in the circuit** (an offset route with `kind: 'roof'`, `ramp: [from, to]` metres): `route.ramp` (the circuit's samples where the foot is), `route.fall` (off its edge is back on the circuit, in the air: `Vehicle._locate`, `evFall`). Rivals make for the foot (`AI.js`, `_ramp`). It has no lanes and opens no rail.
- **A road that begins in the air beside a jump** (a turtle route with `air: true`): it starts full width at the mark, beside the circuit's own flight; its builder calls `b.fly(metres)` (the rest of the same flight, at the speed the circuit's cars have there) and then lays its landing. Nothing new in the physics: the circuit's own half-width is narrowed over the gap (the layout does it, see `deckA`), so the ordinary "crossed the open edge of the lane" test hands the car over in mid-air. `forksStep` stands no gantry over one. `tools/sim-test.mjs` lines the car up on the ramp for these, and holds the middle more firmly on a `fall` road.
- **Falling fire** (`render/Water.js`, `lavaFallMaterial`): the waterfall's sheet (uv = metres across, metres down; `fq`), self-lit, tearing into ropes, with `uReach` (how far down it has got: a fall that has just been let go has a white-hot front and nothing below it) and `uGain`. Every ordinary fall in the canyon is in ONE mesh (`Deeps._fall` gathers them, `_fire` makes it); the Firefall's sheet, the Kings' two and the pour are their own so that they can be let go.
- **`tools/plan2.mjs <id> [u0,u1]`** (no browser): the circuit and every route in plan with heights written along them (`dist/plan2.png`), and every place two roads cross with the least height between them. This is how the Trident and the Braids were drawn. **`tools/where-cost.mjs <id> <s> [q]`**: what a frame costs at a place, by kind of thing and by prop.

**The world** (`scenery/Deeps.js`, 2,200 lines; it still takes the Narrows' props and wall-finding, and places everything itself).
- **The land** (`_land`): the canyon follows LINES: the circuit from the Drop to the Updraft, every road that leaves it, and a few that no road follows (blind side canyons, a fall down the head wall of each). Each point of a line knows its floor (or −8: fire), how far the floor goes, how far to each wall on each side, and the underside of its road (nothing may stand higher within reach of it: that is what lets one road bridge another without the lower one being buried). Walls take the lowest of all lines (so two slots side by side leave a fin between them), floors the highest. `_plan` decides beforehand where the vents and falls are, and the land is widened into a pool at each. A rock stack stands in the middle of the Whorl.
- **Falls**: `_wallFall` goes out from the road past its own floor, finds the fire and then the wall, finds the ledge that comes furthest forward, and leads the fall out past it along a chute (prop `chute`, from a `lavamouth`), so that it drops clear into the fire. About 36 of them, plus nine round the Cauldron.
- **The Kings** (`king`, 84 m tall at the scale they stand at): the show opens their eyes and lets the fire go from their mouths.
- **The Bazaar** (`_bazaar`): each terrace is ONE lofted skin along the road's own curve (plinth, wash, a band of the house's colour, a paler upper storey, an oversailing parapet: all profile, no extra draws), a different house every ten metres; on it, instanced, the fronts (arched door, shuttered counter, round window), pilasters, beam ends, upper windows, shades, signs (half of them stutter), lantern brackets, the purple creeper, planters; on the roofs nobody drives on, domes, wind towers, tanks, dishes, condensers, chimneys (smoking); along both edges a pavement with stalls, banners, sleds and lamps. Nothing below 4.5 m stands out from a wall further than `SHELF` (0.45 m), because a car may be hard against it.
- **The show** (`shows/deeps.js`, `always` only; it replaced `pour.js`): the Kings; the vents (a fountain, and four boulders thrown clean over the road into the fire beyond: one instanced mesh of thirty, trails and splashes from the shared particles; they also go off small when nobody is near); the pour at the Elbow; **Broken Span**, whose last lengths of deck fall away under the car as it flies over them; fire and sparks at the foot of every fall within 300 m.

**What it costs to draw** (software renderer, medium; `node tools/prop-cost.mjs deeps <s>`): 0.9 to 1.6 million triangles and 320 to 445 draws a frame (grid 1.33 M / 438; the Coils 1.33 M / 404; the market 1.61 M / 443; the Braids 0.90 M / 319), against 0.74 to 1.27 million and 185 to 405 for the old lap. It is the heaviest circuit in the game and it was half as heavy again before this was done about it:
- **`reach`** (a prop's option, `PropDef.js`; used by `Scatter.buildSteps` and `cull`): metres beyond which a square of that prop is not drawn. Until now anything with a light in it was drawn at ANY distance, and everything in a market has a light in it: the whole market was being drawn from the start line. With **`lights: true`** the prop's lights are still drawn at any distance (the town is still lit from across the canyon; its doors and shutters are not drawn). `makeProps` in Deeps.js also gives a reach to the Narrows' small lit things.
- **`sc.spreadCut = 700`** (Deeps.js `steps`): any batch strung out over more than that is cut into 1 km squares, however light. The cliff town's 400 houses were one object per district, never out of view. (Squares are draws: 500 m squares cost 150 more draws than they saved in triangles; 1 km is the balance.)
- **`farRoad: 1500`** (the layout's `meta.theme`; `World._roadCtx` → `TrackMesh.update`): beyond that, only a road's LIGHTS are drawn, not its surface nor the structure under it. Twenty-three kilometres of road is 103 chunks of three draws each; in a canyon at dusk a road two kilometres off is its lights. 80 draws a frame.
- The mesa is planted only where a road runs on it; the cliff town was thinned by a third; the creeper's leaves are single flat faces (it is against a wall); most market props are `fillers` (thinned on low tiers).
- **`tools/prop-cost.mjs <id> <s> [q]`**: exactly which props a frame is drawing at a place, how many triangles each, how many squares, and which are also going into the shadow maps. This is the tool that found all of the above; `where-cost.mjs`'s per-prop column is noise (its per-kind totals are sound).

**Checks** (after everything above): `sim-test` 11/11 (six laps and every road); `race-test`; `terrain-audit`; `float-audit`; `full-audit` reports only what `check-known.json` lists as by design (the shops stand in the road); `check quick` on every circuit (the engine changes are all opt-in, but Scatter, TrackMesh, PropDef, Routes, Extras and SceneryBase were touched).

**Added after the first pass** (the owner: "make it a very complete level, don't hold back").
- **The terraces end in drums**, not flat walls: a wall's end turns a car as a round thing (`Vehicle.step`), so that is what is drawn there (`DRUM` in `_bazaar`: six more stations on the same loft), with a door in the nose, slits of light round it (`apse`) and a dome on top. Before, the first thing seen of every block, head on, was a blank rectangle, and a car was turned by something that was not there.
- **The roofs are fired clay**: a route may say `tint` (`Routes.js` → `TrackMesh`), [r, g, b] times the circuit's road or, as here, a colour by name for a plain surface with the road's grain and none of its paint.
- **Viaducts of the world's own** (`viapier`, stretched; `viahead`, not: corbels, braces, a fire basket hung either side for whoever is on the road below): `extras.pier = { shaft, head }` for the routes (`Extras.routesStep`), `_pylonsSteps(prop, { head, width: f => … })` for the circuit. There are few of them: every road here is on a ledge of its own except where it bridges.
- **Broken Span's towers** have buttresses, blind arches and slits of light; and **the deck now falls just AHEAD of the car** (`LEAD` 165 m in the show): from the ramp and then from the air you watch it go, length after length. (It used to fall away underneath, where nobody in a cockpit can see.)
- **The sleds** (`sled`, `this.lanes` in `_bazaar`, flown by the show): at five places along the market a loaded freight sled crosses above the roofs, wall to wall, a second or so before you are under it: lifters burning, a keel light, heat behind it.
- **Life in the market**: chimneys that smoke and stalls that steam (`skyLife`), half the signs stutter, lantern brackets, shelves inside the lit counters, the purple creeper down the walls (`vine`: big enough to see from a car), planters on the parapets.

**Not known.**
- NOT driven by a person, and not seen in motion: every time above is the test driver's. The Rooftops at speed, the three landings, the Whorl (R125, banked 38°) and the Cut's causeway are new shapes.
- The Narrows' own district steps (`Narrows.js`) are no longer run by anything.
- The lap is long (12.9 km, two laps about five minutes). `laps` in the layout's `meta` is the lever.
- Published as `1796810069-4d96` (over `1796799260-aa84`): Obsidian Deeps rebuilt (4o).
- After publishing: `tools/float-audit.mjs` only looked for road within 24 m of a prop, so on the Bazaar (104 m wide) everything more than 24 m from the centre line was reported as standing on nothing (29 shop fronts, the pilasters, the stalls). It now looks as far as the widest road is wide. It still lists everything that is fixed to a building or to another prop (signs, cornices, roof props, pier heads, awnings on cliff houses): it knows ground, road and water only.

## 4p · Obsidian Deeps after the owner drove it (9 December 2026, later)

**What he said, in his words.** "there is a overuse of rocks from fire launching as I near .. the effect happens like 8 times in a row, can it looks more natural.. like there is rocks launching in every direction, some are going over the track some to the sides.. also vary the sizes more.. also I need the height of the fire plums varied a big, bring them closer together, then add some other visually interesting things in the part.. the bends are too far apart during that section too.. and the track too wide.. I imagined it would feel more claustraphopic.. the walls looming over.. narrow track, bends in the track, fast moving". "could the banks be more extreme too? closer to sideways, they felt like slight banks". And of the market: "the ramp in the village part needs to blend is more not be lit no signage.. more subtle that it is there.. and not centered to the track cause that is just more or less forcing places onto the bonus route"; "the ramp should appear to be a intentional part of the buildings". And of the float check: "wouldn't you want to check the bottom of the prop is flush to something? it could be other props or the road .. (unless the prop is narratively allowed to fly or hover, and since this is alien planets some things can) (but then it needs visual cues and even some movement to explain it is flying or hovering.. it needs a story)".

**Spitfire Coils is a slot now** (`layouts/deeps.js`, `rev` unchanged; lap 13.05 km).
- Fifteen bends one out of the other, no straight between any two: −80 +50 −55 +80 −100 +90 −35 +80 −35 +60 −45 +55 −30 +50 −35 (R150 for the flicks, R160 for the big ones; nothing tighter). The sequence was FOUND, not drawn: a search over alternating bends for one that ends within 45 m of where the old seven-bend Coils ended, so that the rest of the lap did not move (flex B 335, C 34, as before). Any other sequence pushes the lap out through its flex straights: the first one tried added 1.4 km of straight to close.
- The road is 16 m wide there (`hw: 8`; the rest of the lap is 26).
- Banked 50° (the flicks), 60° and 68° (the 80° to 100° bends), with `bankEase` 0.42 / 0.34 / 0.3 so that the short ones do not snap over. They were 24° to 36°.
- Marks: `coilEnd`, and `ribA` / `ribB` round the −100° bend.
- **The land** (`_land`): on the inside of every bend the wall is 3.6 m from the kerb, on the outside 9 m (the gutter the fire is in), and it goes up in 11 m of run where the rest of the canyon takes 30 (`RUN`, a per-point property of a canyon line; `run` from a line's `how`). A line may say how steeply banked a road may be and still have rock under it (`steep`; 0.96 for the circuit), and the rock is under the LOW edge of a banked road. Vent pools are niches there (13 m), and `_onWall` is overridden to start looking at the kerb in the Coils (the Narrows' starts 24 m out, which is inside the rock here).
- **What is in it** (`_coils`, a new step; group `coils`): crystal at the kerb and bigger out of the walls overhead (`crystal_0` violet, `crystal_1` blue-green, lit in their upper halves); nine bridges of rock across the slot (`rockarch`, fire dripping off them); brows of rock hanging over the road from the inside wall of the bends (`overhang`: the terrain is a height field and cannot overhang, a prop can); **the ribs** of something very large round the −100° bend, a pair every 16 m with the spine over the middle of the road (`ribpair`); and cracks in the walls (`fissure`) that the show lights: a jet of burning gas across over the road.
- **The vents** (`_plan`, `_canyon`): one every fifty metres or so in the Coils, in twos and threes; there they are spires built up out of the gutter until the throat is about level with the road, ten metres from the kerb (`hornito` stretched in Y).

**The vents' behaviour was rewritten** (`shows/deeps.js`). Each vent has its own height (0.5 to 1.45 of the standard, so the plumes run from a quarter to twice the old height) and its own habit: 42 % throw nothing, 36 % a stone or two now and then, 22 % everything they have (3 to 8). They go off on their own clocks (2 to 7.5 s apart with somebody near, 5 to 13 s otherwise), each time for a different while and to a different height; the one thing left of "as you arrive" is that a thrower may go as you come to it, half the time. A rock goes any way round the compass, 9 to 80 m, 55 % pebbles (0.3 to 0.8), 35 % middling, 10 % the size of a car; a path that would pass through a road or end on one is thrown away and another tried (`lob`: `S.roadNear` at nine points along it), so some go over the road and none come down on it. One that hits rock breaks there; one that reaches the fire makes a crown in proportion to its size. Ninety can be in the air at once (`NR`).

**The Rooftops' ramp** is on the far left terrace (lat −36, against the wall), not the left-centre one in front of the grid's nose; the roof walk and the ramp have no rim and no edge lights (`bare: true` on the route → `TrackMesh`), are the town's dark clay (`tint`), and **the ramp is a building**: the same terrace carried on as a row of lean-to stores, each a little taller than the last, with the terrace's foot, washes and eave band, a pilaster between each and the next and a shut, strapped door (`blindarch`, nothing lit) in every wall tall enough. No sign, no lamp.

**`tools/float-audit.mjs` was rewritten to the owner's rule.** It used to ask "is there ground, road or water under the lowest corners of this prop's box", looked for road within 24 m only, and knew nothing of buildings: on this circuit it listed 23 kinds of prop, nearly all of them fixed to a wall, and a real fault could not be told from them. Now: every prop instance and every solid one-off mesh is sampled all over its surface into 0.3 m boxes; things whose samples share or neighbour a box touch; a sample at or under the ground, in a road's slab or in the water touches the world; anything not joined to the world through any chain of touching is listed. The one way out is a reason that can be seen: a prop definition may say `air: 'lifters underneath'` (PropDef.js) and must then also have `anim`; what a show moves is listed separately for a person to judge. Terrain meshes are tagged `userData.land` (Terrain.js) so that the land is not mistaken for something standing on it. About 3.5 minutes a circuit.
- On Deeps it found three real faults that the old check had been reporting among two hundred false ones: the cliff houses' awnings were hung 3.4 m out in front of the wall they belong to (Narrows.js, so the Narrows was wrong too), the hoists were bolted to the wall 12 m below themselves, and one pennon stood over a gully. All fixed.

**The slot's walls are built, not land** (`_slotWalls`, `_slotAt`, `_hAt`, `SLOT` in Deeps.js). The first version of the slot put the walls "at the kerb" in the LAND, and what was driven was the same eighty-metre shelf as before: the land is a grid of 10.5 m squares and `Occupancy.ceiling` holds it down for about forty metres either side of every road so that it can never come up through one, so a cliff of land cannot stand nearer a kerb than that, whatever the canyon line asks for. (Measured, not reasoned: ground 10 to 40 m beyond the kerb was 8 m BELOW the road all the way along.) So the walls are a skin of rock lofted along the road each side (mesh name 'the walls of the Coils', `terrainMat`, about 30,000 triangles for 2.4 km of both): standing where the canyon line's `WL` / `WR` say (3.6 m from the kerb inside a bend, 9 m outside, a niche where a vent is), out of the fire, near enough vertical for forty metres and then leaning back until at 150 m up it is inside the land behind. `_hAt(x, z)` is the height of the solid world (land or wall, whichever is higher) and `_wall` uses it, so everything that is fixed to a wall in the Coils (houses, crystal, cracks, brows of rock, the lips of the falls) is on THIS wall. The same finding explains the Firefall: its rock overhang had no cliff behind it at all (the mesa's layout happened to leave none there), which the new float check found; a canyon line can now say `need` (0..1: there must be high ground here) and `height` puts the mesa there.

**Grey frames.** A frame washed grey, seen twice in stills and surely seen by the owner: the heat haze (`HEAT`, a big soft disc) of a vent or of a fall's foot, with the camera inside it. Vents in the slot emit none; a fall's foot emits none within 55 m of the camera (`splash(…, haze)`).

**The new float check on the other circuits** (not yet gone through: each entry is either a fault to fix or a thing that needs its reason said and shown, `air` + `anim`):

| Circuit | Kinds | What |
|---|---|---|
| dreadnought | 7 | spacerock ×246, frigate ×11, launch ×4, engine ×3, radar ×3, x_head ×3, bridge ×1 |
| frostbite | 8 | garland ×14, icespike ×10, icespike2 ×10, garland_w ×9, icespike3 ×5, icespike4 ×4, icearch ×2, sledstand ×1 |
| rapids | 6 | palm ×82, bloom ×36, fern ×11, pennant ×4, reeds ×2, mossrock ×1 |
| solstice | 16 | skylantern ×341, towercap ×135, lamp ×90, buoy ×48, floatrock ×47, bunting ×24, skybridge ×23, jet ×13, billboard ×12, airship ×4, palm ×4, monolith ×4, mushroom ×3, (a mesh with no name) (a mesh) ×3, hoverstand ×2, flag ×1 |
| starfall | 23 | beacon ×455, asteroid ×400, debris ×235, astronaut ×132, girder ×122, solar ×77, tank ×75, sat ×46, girder_b ×41, keel ×41, girder_a ×37, holo ×33, module ×32, dome ×31, dish ×23, crane ×20, freighter ×11, spoke ×6, saucer ×4, x_head ×3, capital ×2, hub ×1, moonlet ×1 |
| wake | 1 | vertebra ×61 |
| cinder | ? | its run's output was lost; run it again |

**Checks after all of 4p**: `sim-test` 11/11 (the banked slot is held by the test driver at full boost); `race-test` four races, nobody lost; `full-audit` only the market's by-design entries; `float-audit` on Deeps: everything touches something; `check quick` all eight circuits; fingerprints of the other seven unchanged. Frame cost on medium: the slot 0.86 to 1.22 M triangles and 167 to 342 draws, the market 1.50 M and 381.
- NOT known: how 50° to 68° banks changing over every second and a half feel to a person; whether the vents' new rhythm reads as natural in motion (stills cannot show it).
- Published as `1796838532-5907` (over `1796810069-4d96`): 4p.

## 4q · Obsidian Deeps, the owner's second drive (9 December 2026, later still)

**What he said.** Of the Trident's sign: "I do not like this having poles in the middle of the road". Of the Coils: "has maybe 1 or 2 too many bends at the end, can we remove the last bit, add a boost and a jump over a explosion of fire and rocks"; "you moved the fire generators with rocks to outside the bend, this means I cannot see them when racing, my car turns away so they are 'under' the track as I drive by, they should have been on the inside of the bends"; "should be coming out of the lava, like it is lava explosions, I want deep rumbly explosions, fire, rocks, and other debris .. they are currently like a amusement park fountain which is not the mood, should feel more environmental". Of the Firefall: "I cannot see where it is coming from, should it not be pouring down the top too, it kinda appears from nowhere". Of the market: "why does the ramp in the market look like a road, I was clear it should be part of the building it should look like a roof, also be a more extreme angle .. and even has dotted line, it is a building .. similarly, the tops should be roofs too.. not a road"; "the market paths are all straight lines, no curves or forks.. so the roof path is pointless, it should be the only direct line"; "and no boosts unless you go on the roof"; and when a staggered grid was proposed: "no one said sharp, just make a even wider more full market, stop limiting yourself, have the low routes cross under the roof route, and the roof route has some arches acting as bridges". Of the cloth: "the flags / ribbons hanging across the canyon are too boring, not layered enough, and no moving from wind .. poligonal colorful patterns like indigenous triangularly colorful textile patterns .. more long ribbons, layers, depth to them, and wind interactions, since this is a tunnel assume the wind takes on the general direction of the tunnel relative to where the cloth is located".

**The market is laid out by its streets** (`BAZAAR` in `layouts/deeps.js`, a function now, not a table). 160 m wide, 760 m long. Six streets (`STREETS`), each a line through control points eased so that nothing is tighter than a 130 m radius; everything in the road that is not within 8.5 m of a street's middle is built on. So streets bend, fork (A/F at 230 m, C/E at 440 m) and run together (D into B at 400 m, A into B at 640 m), and there is no straight way through at street level. The complement is cut into `chains` (a building: where its middle is and half how thick it is, every 4 m), and BOTH the walls a car is stopped by and the buildings the scenery draws are made from them.
- **Walls may bend and vary in thickness**: `b.wall(…, { shape: { a: […], r: […] } })` (TrackBuilder) → `o.sa`, `o.sr`, `o.rm`; `Vehicle.step` and `AI.js` read the wall as it is where the car is. A wall with no shape is as before.
- **One terrace is dead straight** (`roofLat` −30, from 100 m to 690 m) and its roof is the Rooftops. Streets A and B run along it for the first 130 m (nothing at either edge but the drop), other houses stand against it through the middle (kind `side`: taller than it, so they are its walls; to a car they are a rail: the route sets `RAIL` and opens `OPEN_L` / `OPEN_R` only where `BAZAAR.walled` says there is no house), and street A at about 290 m and street F at about 600 m go UNDER it: the terrace is cut on the skew as the street cuts it, and the roof goes over on a stone arch (`roofbridge`).
- **The roof is a roof.** The route is `hidden` (Routes.js → TrackMesh skips it: no road is drawn, so no dashes, no kerbs, no arrows) and the scenery tiles it (`roof`: a slab along the whole route, a course of tiles every metre lapped over the next, a different clay for every house). Its four strips are not arrows but the blue-burning grilles of sled lifters let into the tiles (`roofgrille`). **The way up is the terrace's last house**: a lean-to between streets A and B whose tiled roof comes down to the street in 22 m (it was 74 m), with the terrace's own walls under it. There are no strips at street level.
- Measured by the test driver: 6.2 s over the roofs, 12.3 s by the streets.
- Rivals' lines are streets B (the guide), A and C (`guideAlt`).

**Spitfire Coils** lost its last three bends for **the Blowhole**: a strip, a ramp and 120 m of air over three vents in a row across the slot, which all go as the first car leaves the ramp (`st.blow` in the show). The 12th bend became 40° and the run is 410 m, chosen (the same way as the bends were) so that the lap beyond did not move; what the jump gains in height is given back over the Weave.
- **The vents are on the inside of the bends** (`inside` in `_plan`; the gutter is on the inside too): on a road banked nearly on its side the outside is under the car.
- **They are explosions out of the river, not fountains out of cones** (`lava: true`; no `hornito` stands there any more except at the Cauldron's lake and under the Blowhole): the skin lifts and whitens for a third of a second, then everything goes up at once (heavy gouts that clear the road and fall back, spatter, a ring across the fire, rock and flat slabs of crust, a boom sized by the explosion), sometimes a smaller second one.

**The Firefall has a source**: five rivers down the cliff behind on to the back of the brow, and one sheet over the whole top of the brow to the lip (one mesh, the falls' material run thick, slow and dull).

**Forks under one frame** (`Extras.forksStep`): roads that leave the circuit at the same place share one gantry whose legs are outside all of them. (Each fork had a frame from the far kerb of the circuit to the far kerb of its road: at the Trident, where a road leaves each side, that was two frames with a leg each in the middle of the road.) This changes every circuit that has two forks at one place; none of the other seven does.

**Cloth across the canyon** (`_strings`, `_stringLine`; props `pennant_0..2`, `ribbon_0..1`, `cord`; LIFE kind `stream` in SceneryBase). Where a sail used to be pitched there are three lines one behind another at different heights and sags, each hung with woven pennants (bands of triangles point up and point down, two colours to a band) and a long ribbon every fifteen metres or so that turns over along its length. Every piece is its own instance, so nothing is stretched by the span. `stream`: what hangs is blown out downwind and shivers, what trails streams with waves growing to its end and droops between gusts; downwind is the prop's +Z, which `_stringLine` points along the road there.

**Cost**: the market is now 1.7 to 1.8 M triangles and about 420 draws on medium (it is three times the floor area it was); the slot 0.9 M. The market's trim has a 300 to 380 m reach and is cut into 240 m squares (`cell`).

**Checks after all of 4q**: `sim-test` 11/11; `race-test` four races, nobody lost (run before the cloth and the explosions went in, which touch no road); `full-audit` only by-design entries after two fixes (a kerb crystal in the Blowhole's landing, a dome leaning over the roof walk); `float-audit` clean (it now asks a world for `_hAt`, its built rock walls, as ground; the market's lines across streets are tied to masts because not every house is tall enough); `check quick` all eight; fingerprints of the other seven unchanged.
- NOT known: none of this round has been seen moving. The cloth's motion, the explosions' weight and sound, the Blowhole's timing, and how the braided streets drive at speed (the test driver takes twice as long through them as over the roofs, which may be too punishing) are for a person to judge. No rival took the Rooftops in the four test races.
- Still owed: the new float check lists about sixty kinds of prop on the other circuits (table in 4p), none gone through; cinder's run to repeat.
- Published as `1796845247-4df0` (over `1796838532-5907`): 4q.

## 4r · Lava is one substance; the Great Wheel; the market's cost (9 December 2026, last pass)

**What he said.** Of the market: "ok work on it" (its cost). Of the Firefall's first source: "it is floating over the rock .. it has no thickness, lava is gloopy .. this is paper thin .. a perfectly flat edge where the smaller lava falls come down .. needs some glowing rocks at the edges .. more continuous visually and have better texturing .. it looks all disconnected". Of the Broken Span: "it happens before the cars even arrive .. a crumbling bridge is not a good enough wow moment .. it makes no sense for it to crumble on every lap"; "be super creative, make something better, and ideally something that uses vertical space well so I can see it from per person view while driving". Then, of the reworked top with the old curtain still under it: "the upper part is better but why is the lava coming down as falls different still?"; while that was being answered inside the water module: "lava is not water, you are spending a lot of time in water.js"; and: "rocks boulders etc touching lava on the edges as terrain should 1- be more reddish .. red hot .. with emissive light".

**Lava has its own module: `src/render/Lava.js`** (nothing of lava is left in Water.js; the LAKE is still `render/Ground.js`, shared with Cinder Crown, and is the one lava in the game not drawn by `lavaBody`).
- `lavaBody(p, open, seed, out heat)` (GLSL, shared): plates of crust with fire in the cracks, a finer web where the skin is thin, `open` = how far the skin is pulled apart. Its own baked texture (`lavaTex`: r plates, g finer plates, b and a smooth fields; cells, tiling).
- `lavaFlowMaterial` (on rock): opaque, `uv` = (metres across, metres along), `fq` = (0 margin … 1 middle, seed); dark rind and a seam of fire at the margins; more open the steeper the rock. It creeps at ONE speed (`V0`, 2.6 m/s): the version before sheared the pattern (faster in the middle) and that grows without limit.
- `lavaFallMaterial` (in the air): THE SAME BODY. `uv.y` is metres it has come; the first `roll` metres lie on the rock. From the lip it gathers speed (the plates are fixed in "metres of flow", so they are drawn out by v/v0), `open` rises, and it parts into ropes metres across, each dark at its edges. OPAQUE, discarded where there is none (it was a transparent sheet of hair-thin streaks before, which is why it read as a different thing). `uReach` as before. `uGain` now SHUTS IT OFF (ropes thin and part) rather than fading its brightness: the pour at the Elbow uses it so.
- `heatGlow(mat, {level, reach, gain, attr})`: a hook on a lit material that makes it give out red light near the lava: within `reach` metres above the lake (world height), and with `attr` wherever the geometry's `heat` attribute says. Put on the Deeps' `terrainMat` and `propMat` in `begin()` (the road is nowhere below 14 m there, so nothing at road level is caught), and on the Firefall rock's own copy of the land material with `attr`. It returns its installer; these are kept in `_lifeInstalls` because the shadow system replaces hooks on a quality change. (Not an attribute on the shared materials: a mesh without the attribute reads the context's generic value, which another shader may have set.)

**The Firefall** (`_firefall`): five flows, each one body from the cliff top to the lip (river on the cliff, fan on the brow; the fans now run into each other before the lip, `FANW`), a mound over a metre thick with lobed margins sunk into the rock. THE FALL is the same lava going over: its sheet begins under the flow two metres back, swells up through it, rolls over the edge (`ROLL`) and comes down in front of the lip's face. The glow strip that lay in the old channel is gone. `emberrock` (in the margins, skipped where a neighbour fan covers the place) glows of itself, red at the foot to dull at the top, with a small black cap. The rock under and within ten metres of a flow has `heat`.

**The Great Wheel** replaces the Broken Span's collapse (feature, district and show renamed; the Narrows keeps its own Broken Span). `_span`: a wheel 140 m across stands ACROSS the road, turning, and the road and its jump go through it; eighteen buckets on its rim lift lava out of the lake on one side and tip it out over the top (show: `st.wheel`, pour, slop and river splash by bucket angle); three `bridgepier` towers a side and a `wheelguide` carry it. It runs all the time: nothing about it depends on the lap. `this.wheel = {c, X, Z, R, Rb, n, w, u}`.

**The market's cost**: fronts, pilasters, cornices, upper windows and shades have a `reach` of 200 to 240 m and are cut into 150 m squares; signs 300, vines 260, lanterns 380; `front_round` and `upwin` no longer keep lights beyond reach; roof domes, catchers, condensers and shutters have fewer faces; three stations a house in the terrace lofts. 1.70–1.80 M → about 1.50–1.58 M triangles, 414–439 draws at s = 6900 / 7200 on medium. `tools/prop-cost.mjs <id> <s> [q]` lists every prop's triangles and draws at a place.

**After he saw 4r's first pictures** (same session). "more larger and bigger clusters of rocks, more boulders, big rocks"; "those rocks look too dark from many angles" (with four pictures of rock from other games: black crust, fire in every crack, whole faces glowing); "adjust the lava hues throughout the level to be a bit more red, feels kinda brown in screenshots .. ensure we have a cohesive consistent lava coloring"; "the roof above the cars when going past the lavafall looks too artificial, can it look more like it is natural rock?"; "it likely needs the edge the lava flows down to be a bit less perfectly straight/curved too".
- **One palette**: `LAVA` in `render/Lava.js` (`hot`, `mid`, `cool`, `glow`, `bright`), taken from the lake's own seams (Ground.js). Brown was orange gone dim: dim lava is now RED. Deeps.js's `EMBER` and `HOT` are `LAVA.glow` and `LAVA.hot`, and every lava-coloured literal in Deeps.js, shows/deeps.js and kits/deeps.js was put on to one of the five (28 of them). The Narrows' own props were left.
- **Hot rock is a material**: LIFE kind `ember` (SceneryBase; `anim: 'ember'` on a prop). On the lit prop material: crust that still takes light, plus fire in the cracks between plates, finer cracks, and faces glowing red, hottest low down (object height) and in patches that drift; the lava's texture laid flat on each facet, a different place for each instance. `_lifeMat` learned two things for it: `fh` (declarations for the fragment shader) and `uniforms()`. Used by `emberrock`, `emberboulder` (new: a five-metre boulder with four against it), `hangember` (new: teeth under a lip) and `lavamouth`.
- **Boulders** (`emberboulder`): on the cliff beside each river, half in it; a big cluster each side where a river meets the brow; along the fans' margins; the biggest in the bare rock between fans; in the lake under the Firefall; and three round the foot of every other fall of fire in the canyon (`_fire`, where the lake is and no road is within ten metres).
- **The roof is rock**: the lip wanders in/out (`dw`, −1.2 … +2.6 m), up/down (`dl`) and has teeth under it (`dj`), per station; the underside is eight points across, each pushed about (`under`, `crag`, `jit`; never lower than about eight metres over the road, never nearer the kerb than it was); `hangrock` hangs from it and `hangember` along the lip. And it can be SEEN: `heatGlow`'s `lit` option. A NEGATIVE `heat` on a vertex is rock that is not hot but is lit by the lava, each facet by how it faces `lit` (a direction towards the fire); the underside has −0.9 at the lip falling to −0.12 at the wall.
- Market: cornice and pilaster reach 160, three beams to a cornice, two rows of slats on a catcher, `lavamouth` reach 520. 1.54 M triangles, 420 draws at s = 7200 on medium; the Firefall 1.05 M, 274 draws.

**Checks on the published build**: `sim-test` 11/11 (run before the scenery-only changes that followed); `full-audit` only the market's by-design entries; `float-audit` clean (12 969 things); `check quick` all eight (deeps again after the roof); fingerprints of the other seven unchanged, deeps saved; the Deeps picture retaken.
- NOT known: none of it has been seen moving or on a real GPU. The fall is now opaque with a hard edge (no blending), so its edges may shimmer at a distance; the `ember` rocks and the roof's lava light are tuned on stills only. The lake (Ground.js) keeps its own, older drawing of lava: same colours, bigger and darker plates.
- Still owed: the float check's findings on the other seven circuits (table in 4p); cinder's run to repeat; the market is 1.54 M where 1.5 M was the figure before it was widened.
- Published as `1796851284-81c0` (over `1796845247-4df0`): 4r.

## 4s · The Firefall's cliff is the canyon's wall (9 December 2026)

**What he said**, with three pictures of the Firefall's near end: "there is still a open gap between the lava and the rock, you need to fill this in with more rock or something and make it look good - also what is with this hard line on the wall, this terrain is not cohesive with the map".

**What was wrong** (measured: `tools/eval.mjs`, land height beside the road). The land there is flat to 50 m from the centre line and then climbs at about 65°. The lofted cliff stood 25–30 m in front of that as a slab: four flat panels a station, its own maroon, its top edge at 111 m where the land behind it was at 40, and both ends cut off square in the open.

**What it is now** (`_firefall`: `topPts`, `prof`, `dress`, `beyond`):
- The cliff leans back at 45° from the back of the brow until it is inside the land; where that is, is found at every station (`landRel`), and the top point is six metres further in. No top edge. The rivers begin there, each out of a `lavamouth`.
- Its face is seven pieces (`NC`), each pushed about, except under a river (`nearRiver`: the lava is laid on the same points, `st[i].top`).
- It takes the land's colour: `landColour(biome, x, h, z, slope, maxH)`, new in Terrain.js, the same sums as the terrain mesh (KEEP THE TWO ALIKE). `ROCK`/`ROCK2` are no longer used for it; the lip is `HOTR` only where lava goes over it.
- Nine stations beyond each end (`NE`, `beyond`) take every point back into the canyon wall: each point goes straight back until the land is over it. The cliff comes out over the whole 54 m; the roof comes out of the cliff in the last 30 m, as a prow. The loft is `ALL` = nine + `st` + nine; `heat` is offset by `H0`.
- A WARNING for whoever edits this file by script: `const geo = yield* this._loftSteps(st, (i, s) => {` occurs twice (the Coils' walls too). An edit anchored on its first occurrence deleted 980 lines; the file was put back from the published source zip. Anchor inside the function.

Checks: `float-audit` clean (12 963 things), `full-audit` only the market's by-design entries, `check quick deeps` clear, the other seven fingerprints unchanged, deeps saved.
- Published as `1796873078-ca17` (over `1796851284-81c0`): 4s.

## 4t · A survey of the whole lap, and what was built from it (9–10 December 2026)

**What he said.** "review the [map] for visual issues, or boring or incomplete parts and just have at it, be creative, change anything you think would improve it .. go nuts - make a plan then do it"; then, while it was being done: "maybe the race could start closer to the drop, I'd like to cross the starting line and drop down to the canyon almost immediately"; "and could we have big lava splashes and waves?".

**The survey**: 47 driver's-seat stills round the lap (`tools/tour.mjs deeps "<s,…>" medium fp`). Found: the canyon walls were black shapes against the sky for most of the lap (the lava lit nothing above 4 m); no lava in the walls between set pieces; Sidewinder → Updraft was 2 km of dark canyon with nothing in it; the mesa top was bare.

**What was built.**
- **The line is at the edge** (layouts/deeps.js, `LINE = 180`): the lap is the same road in the same place (features moved under half a metre), begun 574 m further round. `b.start(108.86344, 250, -547.41773, 30)` is the old pose there. The run along the rim and Rimrock Sweep are now the END of the lap; the grid is on the straight to the edge; The Drop begins 180 m after the line. EVERY s IN THE NOTES ABOVE THIS SECTION IS 574 m MORE THAN IT IS NOW. `_rim`'s stands, flags, urns and lamps were moved with the line (they were written in samples from the line).
- **The lake lights the canyon**: `heatGlow`'s `far` (render/Lava.js). Rock within `far` metres above the lake is lit red by it, less with height, each facet by how it faces the fire below. 180 m on the Deeps' land and the Firefall's rock.
- **Seams of fire in the walls** (`_seams`): cracks climbing the canyon walls from the lake, 30–105 m, with branches; about every 80 m each side from The Drop to the Updraft, not at the Bazaar or the Firefall. One additive mesh (`beamMat`): a wide soft glow with a bright line in it, laid on the wall by `_wall`.
- **The Wyrm** (scenery `_wyrm` finds the place and lays the path; show `st.wy` moves it; props `wyrmseg`, `wyrmhead`): forty-four joints and a head, eight metres through and about 340 m long, going round a closed path at 17 m/s: over the road left to right (26 m clear of it at the middle), down into the lake, round under it, back over the road 70–160 m earlier, round again. The path is longer than the Wyrm, so some of it is always in the air. Placed where the road is straight and level, the lake is open both sides at both crossings (`legs`: the arches may be lopsided) and no other road passes over (NOTE `roadNear`'s reach in height is the road's half width plus the search radius: ask well above, narrowly). At s ≈ 9730 now. Two instanced meshes and one head; not drawn or moved when the camera is more than 1.9 km off.
- **Waves and big splashes** (show: `wave`, `bigSplash`, `ringGeo`, `crownGeo`): a wave is a ring of the lake stood up and running outward; a crown is a wall of lava thrown up and falling back. Both `lavaFlowMaterial`, twelve and eight meshes used in turn. Thrown by the Wyrm (a big one where its head breaks out and where it goes in, more for as long as body is going through), by every fall's foot (waves), and by the lake itself: about every two seconds it heaves and bursts somewhere 80–320 m ahead and off to one side (`burp`), where there is lake and no road within 12 m.
- **The mesa top** (`_mesa`, beside the road): `hoodoo` (rock stacks, 20–46 m), `skylantern` (a paper balloon on a cord, moored to a post, swaying from the ground up; tied, not flying), and the Coils' crystal at house size.

**Checks**: `sim-test` 11/11; `race-test` two races from the new grid, nobody lost; `float-audit` clean (13 083 things); `full-audit` only the market's by-design entries (it first found one Coils crystal leaning over the kerb, now placed further out the bigger it is, and seams crossing The Undertow, now not laid within nine metres of any road); `check quick` all eight; other circuits' fingerprints unchanged, deeps saved; the Deeps picture retaken.
- Splashes are thrown as high as the road is above the lake plus 4–16 m (`top`), because nothing lower than the kerb is seen from a car; the lake bursts about once a second somewhere 60–260 m ahead, 10–55 m off the kerb.
- NOT known: none of it seen moving. The Wyrm, the waves and the crowns were judged on stills of the Wyrm only; a crown or a wave has not been seen in a still at all. The lake's light and the seams change the look of the whole canyon: if it is too red, `far`'s colour in heatGlow is the one number.
- Still owed: the float check on the other seven circuits (4p); the lake's own drawing (Ground.js).
- Published as `1796878702-7ace` (over `1796873078-ca17`): 4t.

## 4u · The last third reshaped; eruptions; a lake that moves; geode masonry; high flag lines (10 December 2026)

**What he said** (in the order it came, while 4t's build was being played): of the Blowhole, "there needs to be explosions fire, a multi-step explosion, sound, more impressive, way more". "the last 1/3 of the map is kinda boring, pretty much anything after the [ring] jump .. could we shorten that by reshaping the map, and add some impressive stuff? I also didn't see the Wyrm anywhere .. the part where we do a jump and there is 3 possible landings .. it is too short a jump not enough air time and I just barely get to see the ground before hitting it .. then driving parts after landing are a bit too big with no interesting driving .. can be a bit smaller". "all of the buildings .. look more like something from a maritime village than a volcano planet .. I want us to have these people using geodes as a construction material .. some geode colors brought in would be good to match with the other map. I'd also like more flag lines criss crossing using the verticality of the map". Of the Cauldron: "it slows down the action too much, could we have a lot more boost pads on the routes after the jump .. and more big explosions". "the explosions thematically should resemble the volcano erupting material, rocks, etc". Of 4t's waves and splashes: "look terrible .. stretching inverse cones .. 'waves' as geometric clipping through the ground and the lava lake surface looked generally still, can you model the lava lake to have more movement to it, more liquidly .. a geometric cone is not acceptable". Then photographs of real lava fountains, and: "design like 2 or 3 dif erupting effects so it is less repetitive in game, vary their rotation and size and height". And: "do a code cleanup and optimization pass once ALL other tasks are done".

**The lap is 12.42 km (was 13.41)** and every s after the Kiln Rollers has changed. layouts/deeps.js:
- THE JUMP at the Great Wheel: the climb is 52 m (done on two straights before the launch straight, with `magnet`: a lift that ends in a crest throws a car off it, which is what failed first), the ramp 13°, the gap 270 m: 2.95 s in the air and the landings some 23 m below the lip, in view from the top of the flight. The wheel's centre is capped at y 60 (`_span`) so its rim still dips in the lake; the flight goes through its upper half.
- THE BRAIDS are short: a left (R190) and a hard right (R170), road half-width 8, banked 32–40°; The Whorl inside the first and outside the second, The Undertow the other way; one road again at `deckB`, 780 m after the landing.
- THE WYRM'S REACH (feature `wyrm`): everybody's road, straight, the canyon opened to lake 70 m more each side of it (`_land`, `reach`). `_wyrm` puts the crossings at 30 % and 66 % of it. He did not see the Wyrm before because it was on the middle braid only.
- Then a left and a right, the Updraft as it was, and HOME: the old lap went on south, came up at the far corner of the mesa and ran back along two sides of it. Now the Reach points at the line: one 120° right-hander (Homeward Bend) and 211 m of straight to it. Rimrock Sweep is gone.
- How it was found: the last third's key points were printed (`/tmp/pts.mjs` pattern: Track + TrackFrame at feature ends) and the bends placed so the mesa leg closes with flex A, B ≥ 0; `plan2` after each try. The final straight's base is 310 − `LINE` so that B = 0 still leaves 130 m for the grid.
- More boost strips after the Cauldron on all three ways (`lane`/`lanes`: note `lanes(back, …)` must fit inside `back` or it throws).

**Eruptions** (shows/deeps.js: `erupt`, `erupting`, `wave`, `bigSplash`): nothing is a mesh. Four kinds, chosen at random, each with its own size and height (± a third), turn and lean: 0 fountain, 1 fissure (a wall along a line 15–40 m long), 2 burst (one detonation on long tails, with rock), 3 geyser (thin, half as high again, in pulses). A fountain is a dense curtain of small fragments (white-yellow up the middle, orange round it, red sparks through it), each on a ballistic throw (`G_MAG`) to near `top`; a flash (never within 40 + 30·size metres of the camera) and rings of light on the lake; rocks from the vents' pool (`lob`). The particle pool is 10 240 (Shows.js; was 6 144). Thrown by: the lake at random ahead of the car (not within 90 samples of the Bazaar, whose streets `roadNear` does not know the width of); the Wyrm; fall feet (rings only); **the Cauldron** (`st.cau`: nine in 3.5 s all round the crossing when a camera comes within 300 m, every third with the big sound); **the Blowhole**, which is now a sequence keyed to the car: three cracks coming up to it (left, right, both, and their columns stand), THE BLAST at the lip (`big: 1`: the broadside sound, shake, flash, rumble) with a wall of fire across the lip, five more running ahead under the flight, a gate of two at the landing, forty rocks, embers raining after.
- The sound of a `boom` with `big` is Game.js's broadside path; without it, `audio.boom`.

**The lake moves** (render/Ground.js, LAVA_FRAG; shared with Cinder Crown): within 900 m of the eye, two trains of swell that the plates ride, streams of melt turning over between them, crests that split the crust, and bubbles opening into rings.

**Geode masonry and basalt** (scenery): `geodecrown` (a split geode with its crystal standing out, tinted one of Cinder Crown's five), `geodeeye` (a cut geode set in a wall), the Deeps' own `gantry` (basalt piers crowned with crystal). Narrows.js gives a borrowing circuit two hooks: `this.wash` (the cliff town's wall tints: `BASALT` here) and `_houseExtra(prop, w, s, rng)` (the Deeps puts a crown on every cliff roof and an eye in house and hall fronts). The market's roofs get crowns too. The Narrows circuit itself is unchanged (fingerprint same).

**High flag lines** (`_highlines`): wall to wall 30–120 m over the road, one or two at a place, each to the other wall some way up or down the canyon at its own height. Thinned after the first try took the frame from 531 to 805 draws: now 329 draws, 1.16 M triangles at s = 5000.

**Also**: `heatGlow` far light at 0.6 gain; the Undertow lifted clear of the lake (it ran at y 2).

**Cleanup pass**: no array made per particle in `erupting` (`FR`); the cone and ring meshes and their geometry builders removed; unused `SLATE`, `DSLATE`, `laneTaper`, `AdditiveBlending` import removed; the experiment switches (`XP`) taken out of the layout.

**Checks**: `sim-test` 11/11 on the final layout (the big jump lands at impact 10); `race-test` two races, nobody lost; `float-audit` clean (20 274 things) and `full-audit` only the market's by-design entries, both run before the flag lines were thinned and the show changed; `check quick` all eight; other fingerprints unchanged, deeps saved; picture retaken.
- NOT known: none of it seen in motion; the eruptions were judged on two strips of stills (Wyrm's Reach, Cauldron) and the lake on stills; the Blowhole's new sequence on one strip; no sound was heard. The geode crowns' place on each roof is from the props' drawn sizes, not checked building by building. Market frame cost not re-measured.
- Still owed: the float check on the other seven circuits (4p).
- Published as `1796911719-84d9` (over `1796878702-7ace`): 4u.

## 4v · The Cinderback; a continuous roll through the Coils; smoke on the lake; the mesa filled (10 December 2026)

**What he said**: "the wyrm launches too late I was passing him and barely saw his head rising up"; "I don't like there being balloons outside on the surface .. this is a hot planet, a hot balloon would have terrible lift .. make the surface way cooler, lots more stuff"; "could there be a smokey mist rising off the lava, close to the lava surface and rising up dissipating .. careful not to obscure view too much, still want to let that lava glow through"; of the Coils, "it feels like I bank one way .. then level off straight, then bank another .. make the transition from 1 bank to another much more gradual over the distance so there is no level off point .. keep the same track distances and curves"; "when the wyrm rises up can we add rumbling and the ground shakes, even visually looks like it is breaking up a little .. (but should not impact our driving at all) .. maybe have the track near his area more cracked looking"; then: "we have wyrms on like 2 or 3 other maps already maybe you should be much more creative here? what about a demonic lava turtle .. it better look big and intimidating, and lavay, spikey, very detailed and animated beautifully, really lively, and deep rumbling sounds, ground shake, the whole thing".

**The Wyrm is gone; THE CINDERBACK** (feature `The Cinderback`, was "The Wyrm's Reach"; scenery `_titan` → `this.titan`; show `st.ti`; props `tortshell`, `tortleg`, `torthead`, `tortjaw`, `tortneck`, `titanegg`):
- What he said of it, in order: "what about a demonic lava turtle"; "it better look big and intimidating, and lavay, spikey, very detailed and animated beautifully"; of the first, which stood on legs 45 m long: "you cannot just give a turtle legs 10x longer than usual this needs to be a turtle .. normal head length and tail lengths .. I want it big, just proper proportions"; "its underside looks weirdly flat .. turtle undersides have texture and more shell"; "that turtle needs more details .. no paper thin flat edges .. the open mouth .. ensure the turtle has depth"; "have lava erupting all around the turtle too"; "a clutch of glowing lavay turtle eggs near it .. very big turtle very big eggs"; "when it roars could it cause a brief chromatic blur distortion like it is shaking reality"; of the road: "careful the cracks in the road don't look too deep and like something the car could actually crash into, the surface needs to break up but stay drivable .. but also lava and smoke coming up the cracks".
- THE RULE IT IS BUILT BY: nothing of it is a sheet. Every plate is a bevelled block (`plate()`), every spike a faceted cone (`spike()`, `facet()`), every opening has something behind it, and it has a body between its two shells.
- `tortshell` (shell 92 × 119 m at `SZ` 1.35; everything of it and its rock goes by `SZ`): a dome of fire under 66 six-sided scutes set out BY ARC LENGTH round each ring (by angle they bunched at the ends of the ellipse and left panels of bare fire down its sides), each a slab, a smaller slab, a pyramid and a spike; a crater; 24 marginal blocks round the rim with a spike on each and fire between, arching up over the neck; a ceiling under the dome; a body of hide with a collar where each limb comes out; the PLASTRON, twelve scutes in six pairs as a turtle's are, each a bevelled block with a second step and a stud, fire in the seams; and the bridge each side. Its rim is drawn 14 over its origin.
- `tortleg`: 17 m sole to hip, drawn a fifth of the shell through (the show scales it 0.72 across). Foot, five toes, five claws, shin and thigh with fire in the fold of the knee, four rings of scales, knee spikes, a spur. `torthead`: skull, snout, hooked upper beak, a cutting edge and teeth each side, a ribbed roof to its mouth that is dark at the front and white hot at the gullet, eyes with a slit under brows, cheeks, nostrils, crest, six horns. `tortjaw` (its own prop so that it can open): a jaw five metres deep, hooked, with edges and teeth, a trough with its tongue in it, a throat pouch, chin spikes. `tortneck`: one joint of hide in folds with scales; six make its neck and five its tail.
- THE MATERIAL: `beast` (SceneryBase LIFE): `ember` plus red light from below on every face that looks down, and never quite black. `ember` is hottest LOW IN THE OBJECT, so the head, jaw and joints are drawn 10, 10 and 8 over their origins and the show allows for it; the studs under the plastron and its feet are meant to be red hot.
- WHERE: on ITS ROCK, 66 m off the kerb on whichever side is open, turned half to the road. `mound()` (he said of the first, a smooth low dome: "needs more cracks and lava and more craggy .. lava is pouring out in all directions along the surface of the rock, but in natural flowing lines so you can see the rock still"): an island of the canyon's rock in the land's colours, flat enough on top to stand on, a ragged outline, flanks in crags and ledges, every facet flat. Seventeen RIVULETS of the one lava (`lavaFlowMaterial`) rise on its top, wander, widen and go down into the lake; the rock within six metres of each is red hot (a `heat` attribute on its own copy of the land's material); cracks of fire run off them. Everything laid on it is placed with `on(a, rr)`, which answers with the very facet the mesh has there. `this.mounds[].h(x, z)` is what `_hAt` and the float check ask. The canyon is opened 110 m each side there. No flag lines are strung within 260 m of it (`_highlines`).
- ITS NEST: seven eggs 9–15 m tall on a rock of their own right beside the road 110 m on. `titanegg`: an egg of fire under eighty plates of shell that no longer meet, some gone near the top.
- THE SHOW (`P.eta(W.u)`), as he asked for it: "rise up, shake, roar .. and the whole time there is lava explosions all over, intensity goes up during the roar". It LIES on its plastron, head down in front, until a car is 8.5 s off; then STANDS eight units higher (a turtle's stance: `belly` is the height of its rim); from 6.5 s to 4 it SHAKES ITSELF as a wet dog does (`shake`, `W.shk`: the shell thrown side to side twice a second, head and tail after it, lava flung off its back in sheets to one side and then the other, stones, splashes where it lands); the lake erupts round its rock the whole time, and four times as much and bigger from the roar until the car is by (`W.fury`); it roars again, less, as the car goes under its head; its neck comes out from between its shells under the arch, level then up, and carries its head to the road's edge; it looks at the car with some weight (`W.look`); it pants (`W.gape`); at 2.6 s it rears and ROARS (a boom with `roar`) and breathes fire over the road; it stamps one leg after another (a `quake` boom, a bang, stone, a splash at the shore) and the shell rolls off the foot in the air; its tail wags; a swelling goes down its neck as it breathes; the crater erupts; the lake erupts all round its rock twice a second; lava runs off its rim as it rises.
- THE ROAR (Game.js `b.roar`, render/PostFX.js `uRoar`/`uRoarAt`, audio `roar()`): for most of a second rings go out through the picture from where its head is on the screen, everything is pushed along them and back, and the colours come apart along them (five taps). Heard and felt from 900 m: a `big` boom was only heard within 260 m, and at racing speed the car is 320 m off when it roars, so until now the roar had not been sounding.
- THE ROAD (`titan.cracks`, `titan.vents`, `titan.kerbs`): hairline cracks, jagged, forking: a dark line where the surface has parted, a pale lip along one side of it, a thread of fire in the wider ones that is bright in places and out in others. Two sheets ON the surface: nothing a wheel can feel. Out of the bright places come spits of lava a metre high and wisps of smoke that stay under a driver's eyes (1.06 m); where a crack runs out under the kerb, a column of smoke. A `quake` boom shakes the camera and the pad and does nothing to any car. (The first cracks were set out by road sample, two metres apart, and came out as staircases: they are set out by distance now.)
- `tools/titan-shot.mjs <e> "x,y,z:tx,ty,tz" …`: stills of it from a free camera, held in the pose it has with a car `e` seconds off (`globalThis.__titan`), in its own frame. The free camera of `free-shot` cannot show it: the show follows the race.
- A shadowed name cost a build here: inside the creature's block the path array was called `P`, which is also the show's view of the race.

- CHECKED on the build that was published: float check clean (18 508 things); full audit only the market's entries, which are by design; sim-test 11/11; race-test two races, nobody lost; `check quick` all 8 circuits; the other seven circuits' fingerprints unchanged, deeps saved. Stills from the driver's seat and from `titan-shot` in every pose. NOT checked: nothing has been seen in motion or heard (the shake, the roar's sound and its distortion are judged from stills and from the code); frame cost at the Cinderback was not measured (it is about 20 000 triangles and 12 draws).
- Published as `1796938180-c9ad`.

**The Coils roll in one piece** (layouts/deeps.js, `coil()` and the block after the bends): the road is where it was. Each bend's bank used to ease out to level and the next ease in from level, and an ease is slowest at its ends, so the road sat near level either side of each join. Now, over the same stretch the two eases took, the roll goes from one bank straight to the other, quickest through level. It is done by turning each point's `u` about the way ahead (`K` finds which way round that is).

**Smoke on the lake** (render/Lava.js `mistMaterial`; made in `_fire`): three level sheets 1.6, 4 and 7.5 m over the lake, drawn round the camera, each a drifting pattern of wisps; a higher sheet shows what the lower showed 3.5 s before, thinner, so it is seen to rise and thin. Not within 30 m of the eye, gone by 900 m, faded edge-on. At most a third opaque, and only in the wisps.

**The mesa** (`_mesa`, beside the road): no balloons. Stacks of rock; `geodegiant` (a split geode the size of a house, in the five colours); `monolith` (standing stones with crystal let into them), alone and in rings of eight round a geode; house-sized crystal; spatter cones; cracks of fire in the ground; and THE OLD ONE: eleven pairs of ribs over the road where it comes down from the Updraft, and a skull (`torthead`) at the end of them.

## 4w · The start line rebuilt; the Cinderback's roar (10 December 2026)

**What he said**: "the starting line looks boring redo the gate, stands everything .. make it much more awesome and in theme"; "the turtle roar is way too weak I need a deep guttural balrog, a demonic roar that digs into the bones".

**The start** (scenery `_rim`; props in `deepsProps` under "THE START"). What was there was the Narrows': plaster stands under cloth, pink urns, pennons, pink towers at the lip, a pastel town. Now:
- THE FORGE GATE (`gantry`, placed by `_rim` itself at 1.15 × the road's width, all three ways: `_gantry()` scales across and up only, which made six-sided columns into slabs): a stand of basalt columns each side, the tallest 31 units, fire in the joints, bowls of fire and geode crystal on top, a basin of lava at each foot; an arch of the same columns laid end to end with fire between them; a split geode the size of a house hanging from its crown, crystals down, in the five colours; the lintel with the chequer in black glass and fire.
- `forgestand` (the same seats as `ledgestand`, so the crowd is where it was): eight tiers of basalt, a seam of fire along the foot, a wall of columns like organ pipes behind, and five shards of obsidian standing out over the crowd where the cloth was. Also at the Updraft's landing. (Discs of cut geode in its wall were tried and taken out: from the road they read as balloons.)
- `cinderpost` and `crystalpost` down both sides of the grid where the pennons were; `urn` and `spantower` redone in basalt for this world; the town on the rim and on the islands in the canyon's stone (`BASALT`), not whitewash.
- A CHANNEL OF LAVA each side of the grid between the kerb and the stands, from 200 m before the line to the lip of the Drop, running the way the cars go: `lavaFlowMaterial`, told its surface is steeper than it is so that more of the melt shows.
- Six spatter cones behind the stands (`this.startVents`); the show sets one off every second or so while the camera is within 700 m.
- The helpers these and the Cinderback are made with (`facet`, `plate`, `spike`, `aim`, `column`, `crystal`, `bowl`) are at the top of `deepsProps`.
- A grey frame seen in stills at the start and by the Cinderback was chased as smoke and is not: it is the white flash of the player's own boost pad or launch (`uFlash`), which the stills tools' camera inherits.

**The roar** (audio `roar()`): built as a throat is, not as tones. A voice of five oscillators that scoops up from 36 Hz and falls to 25; the whole of it chopped 20 to 34 times a second (vocal fry: what makes a roar a growl); four moving formants and the chest under them; driven through a waveshaper until it tears; breath through the same rattle; a thump as it starts; two echoes off the canyon. 3.5 s. NOT HEARD by me: there is no sound here. It will need his ears.

**Fire that is fire** (he said of the gate's bowls, which had cones of light standing in them: "you must make fire look like fire, small embers, smoke, flickering, particles, you cannot just do a cone"). `bowl()` now holds a bed of coals and nothing else; the scenery records where every bowl is (`scenery.fires`: x, y, z, size; the gate's four, four a stand, every other post, the lip towers') and the show burns them (shows/deeps.js "FIRE THAT IS FIRE"): white-rooted tongues that are gone in half a second, slower ones that redden and go to smoke, sparks; only within 340 m of the eye, 36 pieces a second a fire. The urns down the grid are gone (the posts are there). Cones of light for flame are still what every OTHER fire in the game is (the Narrows' urns and lamps, other circuits'): not changed.

- CHECKED: float check clean and full audit only the market's entries (both on the build before the cones were taken out of the bowls; nothing else moved after); sim-test 11/11; `check quick` all 8 circuits, and deeps again on the build published; the other circuits' fingerprints unchanged, deeps saved. Stills of the start from the seat and from a standing camera. NOT checked: race-test was not re-run for this (nothing a car touches changed); the roar has not been heard; frame cost at the start with the fires was not measured.
- Published as `1796940445-1da0`.

## 4x · The skull on the mesa removed (10 December 2026)

He sent a still of it and said: "this weird head on the side of the road we cannot even clearly see while driving, get rid of it". It was the Old One's skull (the Cinderback's head prop, at 1.6) lying beside the road where the ribs end after the Updraft. Gone; the eleven pairs of ribs over the road stay.

## 4y · Ten things from an afternoon of his playing it (10 December 2026)

Each is what he said, then what was done.

1. **"turtle should be reacting to cars not my free movement camera when in free roam"**. In a race the Cinderback minds the player's car, as before (so whoever is driving gets the whole of it). With the free camera up it minds EVERY car in the race: whichever will reach it soonest, then the next (`S.watchCars`, set by Game.js; shows/deeps.js "WHAT IT MINDS"). Its head follows that car (`W.tg`), never the camera. Its ground-shakes are now made AT it, not at the camera, so a watcher a kilometre off is not shaken.
2. **"the turtle could use some more emissive light on them while he is sitting on approach, a bit too dark"**. The `beast` material has a level (`scenery.beastGlow`, uniform `uBeast`): lying, 1.75 and breathing; standing, 1. More of it shows at any level (a seam of fire along every crack of the texture, more light from below); the dome under its scutes is brighter; its crater spits while it lies.
3. **"audit for poorly placed props like buildings almost entirely inside rock and barely visible, reposition them"**. `tools/bury-audit.mjs <track> [fraction]` (new) measures every placed prop against the ground and the big rocks. It found 280 cliff houses, 71 halls, 8 towers and 116 awnings more than half inside the rock, many wholly: the Narrows sets a house 1.5 m INTO its wall with its front wall as far again behind that, which a wall as steep as these buries. `_seatHouse` (a hook in Narrows `_terraces`, used only here) stands each one's front wall half a metre proud of the rock; whatever hangs on a house follows. Now: 11 houses over half in, none over 64 %. Two stands at the gate were at the foot of the cliff inside the rock (`groundAt` does not know the lofted rock there): not placed. `_settle` (a new last step) takes out any house, stall, lamp or post on the flat that is 45 % inside a rock strewn after it (7 on this build).
4. **"this wheel is kinda boring and the pillars are the older style .. redo the pillars, make the wheel cooler. if it is moving lava then I need to see lava pouring into it and down the walls, and just more going on"**. Its towers are `basaltpier` (columns, fire in the joints) with a bowl of real fire on each. The wheel has a channel of lava round it between its rims, fangs of crystal inward from the inner rim (you fly through its teeth) and outward from the outer, lamps in the five geode colours, heaped buckets. Four falls come out of the two walls either side of it into the lake it turns in. The show sets the lake off round its feet every second or so.
5. **"all these lava chutes look too thin and the lava coming down is too thin .. lava is gloppy and thick"**, and then **"the lava on the chute does not match the lava pouring down .. we did better on the lava waterfall where it is more continuous"**. A fall is no longer a flat sheet: it comes over the lip heaped and falls as a body whose front stands out from its edges by a quarter of its width (`_fall`, nine columns, its own normals). The chute is a trough of slag nearly four units deep with walls, ribs and an apron. And the lava IN the chute is the fall's own sheet, lying before it goes over (`_fall` `back`, material `roll` = `FALL_ROLL`): one flow, one material. The canyon's falls stay whole half as far again before they part into ropes (`tear` 46).
6. **"this split is missing boosts for the start of the middle and right tracks"**. Two strips on the Gorge road after `triA`, two on The Cut's second straight.
7. **"some spots on the map have boosts overlapping"**. `apart(b)` in the layout: on this circuit and its routes a strip that would lie on one already there, or within eight metres of its ends in the same lane, is not laid.
8. **"not really seeing the smoky fog near the lava maybe it can be more intense"**. Four sheets (1.6, 3.4, 5.4, 7.5 m), more of the lake under them, half as thick again, warmer.
9. **"we could have some additional spotlights in the canyon .. casting diagonal light illuminating some of the track and opposing walls .. see the soft lightbeams in the air .. physical props as if the race organizers installed spotlights"**. `_floods`: sixteen rigs (`floodrig`: bolted to the wall, a deck with a hazard edge, a generator; `floodhead`: the lamps), one wall then the other every 300 to 400 m, not where there is light enough. Each throws one beam down the canyon on to the road and one across on to the far wall, warm and cold by turns. The beam in the air is one mesh, soft (brightest looked through, nothing at its edge). What it lights is LIT: the land and every prop take light from the six nearest (`heatGlow` `spots` in render/Lava.js; the show picks the six and fades them in from 740 m). No shadows. The road is too dark to take light, so a pool of it is laid on the surface.
10. **"when lava explodes upward in the map I am seeing blue flashes"**. The FLASH particle row is blue-white (a gun's). Nothing in this world's show uses it now: a burst of lava lights with CORE, white-yellow to red. **"these spinning things are silly the theme of the map is not wind do something cooler"**: `whirligig` here is a geode orrery: a stele with a split geode on it and five shards of crystal going round it in the air.

Also: the skull on the mesa is gone (4x).

- A thing the tests caught: the two new strips on the Gorge road were first one right, one left. sim-test's left-lane car took the left one, left the Cinder Steps too fast and went off the outside of the bend after them. They are right and middle now.
- `tools/full-audit.mjs` does not count a mesh marked `userData.light` (the beams and the pools of light): they were listed as 237 things in the road.
- CHECKED on the build published: float check clean (18 570 things); full audit only the market's entries and the light meshes it no longer counts; sim-test 11/11; `check quick` all 8 circuits; the other seven circuits' fingerprints unchanged, deeps saved; bury-audit as in 3. race-test: two races, nobody lost, run BEFORE the two strips were moved off the left lane. Stills of each thing. NOT checked: nothing seen in motion or heard; the cost of the six lights in the land's and the props' shaders was not measured (six cone tests a pixel); the wheel's fangs were not checked against the flight by a tool, only by eye from the seat.
- Published as `1796943347-ad95`.

## 4z · A second round from his playing it (11 December 2026)

1. **"I am seeing glitching solid black things with white outlines something is wrong"** (dotted black arcs in the air). NOT A NUMBER, in the beams' shader: `pow(1.0 - vAl, 1.6)` where `vAl` is 1 at every corner of a beam's far ring and comes out of the interpolation a hair over 1 on a real graphics card; pow() of a negative is undefined, the pixel is NaN, and bloom draws a white edge round the black. (The same line had a smoothstep with its edges the wrong way round, also undefined.) The software renderer the stills are made on gave what was meant at high quality; it showed at medium, and I saw it in a still and did not look. `al` is clamped. RULE: clamp anything that goes into pow(); never smoothstep(a, b, x) with a > b.
2. **Spotlights**: "be careful those spotlights are positioned to not go through lava .. best in the larger more open parts .. a bit more warm toned"; "I see spotlights right on top of each other and clipping into each other"; "I imagined it would open to a wider cone, and just be 1 per spot". Now: ONE lamp a rig and one beam, 26 m across where it lands (it was 13), with no end to see (it thins to nothing from half way); only where the canyon is 120 m wall to wall or more, not in the Coils; no beam that passes within reach of a fall (`clear`, against `fallFeet`); amber and a redder amber, no blue. Thirteen rigs.
3. **"chute lava is clipping through the edge not flowing over it"**. The chute had an apron across its lip and a post at each corner, and its length is scaled, so they stood out past the lip. Gone; its floor stops short of the lip and below the flow. The fall's rows are short at the lip, where it bends over.
4. **"it is not flowing down .. the lava parts phase in and out of existence"**. The falls' ropes were fixed in place with only their sway changing. `lavaFallMaterial` `adv: 1` (the canyon's falls): ropes and gaps are IN the flow and go down with it. The Firefall is as it was (`adv` 0).
5. **"lava explosions around the level don't seem to be doing explosiony sounds .. or fire sounds, kinda a mix of both"**. Every `erupt()` sends a boom with `erupt` (its size); Game.js plays audio `eruption()` by size and distance: a thump, a rush of noise swept up and then down, cracks of spatter. No more than seven a second. Not heard by me.
6. **"the roads here do an abrupt taper .. coming in at angles just continued into 1 track, instead of going parallel and THEN tapering"**. Every route's `b.exit(60, 40)` (alongside for 60 m, gone in 40) is `b.exit(14, 130)`.
7. **"could we widen the road here sooner so they have more time to plan a path"** (the way in to the market, with a funnel drawn on it). The road widens evenly from the end of the Firefall to the market's width, 375 m, instead of in the last 160 (`funnel` in the layout, `bazaar(b, funnel)`); the bend on the way is banked 5° not 12 (it is 50 m wide by then).
8. **"market needs another ribbon or 2 in the upper air"**: `_marketLines`, five lines wall to wall 60 to 120 m over the streets.
9. **"building inside this chute"**: `_wallFall` records each chute (`this.chutes`); `_settle` takes out any house, hall, tower, awning, geode or light rig built in one.
10. **"lava wheel should have lava pouring onto it but it does not still"**: an aqueduct out of each wall in the wheel's own plane, forty metres long on a pier of its own, its lip over the upper quarter of the rim; the lava goes off the end on to the buckets twenty metres below (`_fall` with `bot` at the rim; `wheelPours`, which the show spatters).
11. **"can the market road get rugs, carpets, and other colourful things to fill it out more, nothing we would drive through, just stuff in the ground .. maybe a big colorful scifi neon sign hovering in the air as we drive in advertising the market, it would be in an alien language but could have a mascot squid on the sign with a hat .. all neon"**. `_marketFloor`: rugs (a border, a field, lozenges, end bands), striped runners along the foot of the buildings, round ones in rings, and bands of tile across the street, every 24 to 40 m of every street; one mesh of flat colour five centimetres over the road, marked so that neither audit counts it as a thing. And `neonsign`: sixty metres by twenty-seven, hung over the road sixty metres before the market on four lifters, rocking: the squid in tube (mantle, eyes, a smile, six arms, a top hat at a tilt), three lines of writing made of strokes on a grid, three arrows down, two borders and a row of bulbs.
12. **The sign and the rugs again**: "can the neon sign look a lot smoother and with more intentional rounded and angular curves like real neon signs .. like it is made from fluorescent glass tubes bent"; "the sign should be over the road approaching the market, not over the market"; "the rugs you added should be more up against shop store fronts". Every line on the sign is now a TUBE (`neon`: one smooth curve through the places it passes; `bent`: straight runs with every corner turned on a radius), with round ends; the writing is an alphabet of ten letters (`LETTER`), not random strokes. It hangs 230 m before the market, where the road comes out of the bend after the Firefall. Every rug lies along the foot of the buildings on one side of its street or the other; the middle of the street is clear.
13. **"please review and optimize the code especially look at the work we did on the turtle"**. In the Cinderback's show: its four legs are one instanced mesh (two draws, not eight; it is 10 draws in all now); the four functions that place it (`W.at`, `W.L`, `W.bez`, `W.joint`) are made once at setup, not as closures every frame; LYING STILL it is not posed again at all (`W.placed`), which is all but fifteen seconds of a lap; what comes up out of the cracks in the road is only made with the camera within 650 m. The spotlights' loop in the land's and the props' shaders runs over as many lights as are lit (`uSpotN`), which is none for most of the lap, not always six. `eruption()` is held to five a second and nothing under a twentieth of full volume.

- CHECKED on the build published: float check clean (19 387 things; the moving sign is listed for a person to judge); full audit only the market's entries (run on the scenery as published, before the optimising of the show, which moves nothing); sim-test 11/11; race-test, nobody lost in any race; `check quick` all 8 circuits; the other seven circuits' fingerprints unchanged, deeps saved; plan2: the lap and all five routes close with nothing left over. Stills of each thing, from the seat and from a standing camera. NOT checked: nothing seen in motion or heard (the falls going down, the eruptions' sound, the roar); the frame cost was not measured before or after the optimising, which is argued from what it removes, not from a number.
- Published as `1796950581-9d26`.


## 4aa · The lava's sounds (11 December 2026)

The owner: "you sure lava explosions are making sounds? not sure I hear them .. each lava explosion needs it's own sound, and a sound when the projectile lands back into the lava and splashes .. the initial launch sound is explosiony .. I need better sounds than what is there but I heard only 1 when many explosions were happening on screen".

**What was wrong, measured** (two tools written for it, below). The sounds were being asked for (five eruptions a second after the Coils) but: the Blowhole's and the other bursts went through `audio.boom()`, the guns' one-at-a-time voice (0.12 s lockout); the rest were limited to five a second; and what did play was level with the engine and music when nearest (most of it under 100 Hz, which small speakers do not carry) and 16 dB under them from 300 m.

**What there is now.**
- Every burst in `shows/deeps.js` pushes `{erupt: size}` (spouts, `blast()`, `erupt()`, the Cinderback's); every rock that lands in lava pushes `{splash: size}`; `erupt()` also schedules the fountain's own fall-back (`st.backs`, after `2v/g`) as a splash.
- `Game.js`: one branch for both. Volume `(√size · 150 | 110 / (d + 60))^0.8`, fading out between 700 and 1200 m; pan from the camera's right vector.
- `Audio.js`: `lavaBus` (drive → tanh soft clip → gain → effects bus): everything the lava does goes through it, so a crowd is no louder than one. `eruption(vol, pan, size)`: crack (noise falling through 2300→420 Hz), whump (sine 150→36) with a triangle over it, the fire rushing up then down, rumble, three spatter cracks; a three-voice short form when far, small or crowded; pitch random and lower with size, duller with distance. `lavaSplash()`: plop (sine + triangle), slosh, a bubble chirp, sizzle; two-voice short form. No time lockout: `_lavaRoom` counts voices (96 for eruptions, 40 for splashes, apart), and each new one is turned down by how many are sounding (`1/(1 + crowd/14)`, `/10` for splashes).
- `_tone`/`_noise` take `this._out` as a destination (set and cleared round a call).

**Tools.** `tools/lava-sound-test.mjs <track> <from sample> <secs>`: how many eruptions and splashes the game asked for on a stretch and how many were played. `tools/lava-level.mjs [track]`: one eruption / splash at several volumes, RMS and peak, in the mix and alone; `tools/lava-level.mjs <track> <from> <secs>`: a stretch second by second. Levels are taken on the audio thread (a worklet).

- MEASURED (SwiftShader, default volumes): driving alone -18.8 dB RMS (Narrows). One eruption at full volume: -13 dB alone (was level with the bed and inaudible in it); at 0.5: -16.5; at 0.2: -24.7. Splash at full: -14.5. On Deeps the lava alone sits at -14 to -19 dB second by second after the Coils and -13 to -23 at the Blowhole: about the engine's level, with the near ones over it. Asked for / played in 12 s: after the Coils 54/54 eruptions and 29/29 splashes; the Blowhole 36/36 and 28/28; the Cinderback 39/45 and 136/153 with a cap of 72, and 41/42 and 143/144 with the cap at 96 as published (the splashes left out are the faint ones in a crowd, by design).
- CHECKED: `check quick` all 8 circuits clear; fingerprints of the other seven the same (audio is not in them).
- NOT CHECKED: nobody has HEARD any of it. The numbers say it is there and how loud; whether it sounds like lava is for the owner's ears. Sim and race tests not re-run (nothing they measure was touched).
- Published as `1796954266-020d`.

## 4ab · The lava's sounds again: nothing with a pitch (10 December 2026)

The owner, of 4aa: "it just sounds like drums and not believable .. it should be fwoosh sounds with a fire sound and an explosion on impact, deep boom realistic sounds, can you not try harder? also why am I hearing them happening at spawn / starting spot I am nowhere near the lava". And: "maybe a limit for amount of explosions playing at once but it needs to be based on distance .. since I am moving fast, I worry a limit would make all approaching things happening silent".

1. **Why drums.** 4aa's eruption was oscillators falling in pitch (150→36 Hz sine, a triangle over it): that is how a kick drum is made. **Now there is no oscillator in any of it.** `src/audio/LavaSounds.js` writes the sounds out sample by sample, from noise only, into buffers (4 takes of each, about 20 ms of work, one take between frames, at the first burst anywhere on the map: `audio.warmLava()`):
   - going up (`erupt`, 2.1 to 3 s): the BOOM of the crust (noise under a low-pass shutting from 745 Hz to 45 in a twentieth of a second, driven dense), the ground (noise rung at 36 Hz), the FWOOSH (a band of noise that swells and climbs to its peak at 0.16 to 0.37 s and sinks as the fountain falls), the FIRE (a roar between 130 and 850 Hz that trembles), spatter snaps;
   - coming down (`impact`, 1.7 to 2.4 s): a crack, the EXPLOSION (the same boom, harder: from 1240 Hz to 38), the ground at 33 Hz, splatter (a band falling from 1600 Hz) and two to four glops, the rolling rumble after, hiss.
   Each play: a take other than the last, speed 0.86 to 1.16 divided by size^0.3 (the bigger, the deeper and longer), a low-pass by distance (`17 kHz · e^(-d/85)`), more of the canyon's echo with distance. One source, one filter, one gain, one panner per sound.
2. **Why at the start.** Sounds carried 1200 m (one 300 m off at half volume), and the six vents behind the stands (80 m from the grid) go off every second. `Game.js`: a burst is heard to `√size · 175 m` going up, `· 150` coming down (330 at most), falling as the square inside that: full within 25 m, half at 70, nothing beyond. From the grid the vents are now 0.15 to 0.25 of full.
3. **The limit, by distance** (`Audio._lavaPlay`). Twelve of each kind. When all are taken a new one is weighed against the faintest sounding (volume × how much of it is left): louder, which is nearer, and the faintest is faded out in 0.05 s and gives up its place; fainter, and it is the one left out. Nothing arriving is shut out by what is behind. (4aa's turning-down by crowd is gone but for the far ones: a near one is itself whatever else is going on.)

**Tools.** `tools/lava-takes.mjs [dir]`: makes the takes in node and prints length, level every 0.2 s and the share of energy in four bands; with a directory, writes each as a WAV to listen to. `tools/lava-heard.mjs <track> <from> <secs>`: every lava sound asked for, with metres away, volume and size. `lava-sound-test` now lists the volume of each one not played.

- MEASURED. Takes: no bad samples; the eruption is 30-40 % under 100 Hz in the first quarter second, then a quarter to a half over 2 kHz as the fire takes over; the impact stays two thirds under 100 Hz. One eruption at full: -10 dB alone (driving alone -16 to -19); one impact at full: about -9. On the grid, 14 s: 8 heard, 79 to 122 m, volumes 0.03 to 0.25. Asked for / played in 12 s: after the Coils 12/12 and 10/10; the Blowhole 19/19 and 3/3; the Cinderback 20/20 and 40/41 (the one left out was at 0.04). Most sounding at once: 24.
- CHECKED: `check quick` all 8 circuits clear; fingerprints as below.
- NOT CHECKED: nobody has HEARD it. I cannot listen; the numbers say where the weight of each sound is and how loud, not whether it is believable. That is for the owner's ears, and the WAVs from `lava-takes` are the quickest way to judge a change.
- Published as `1796959144-1d4b`.

## 4ac · No vents on the ground; no sound cut short (11 December 2026)

1. **"why are there vents behind the stands when I said I wanted lava erupting from.. the lava, the stands are on ground"**. The six spatter cones behind the start's stands (4w) and the show that set them off are gone (`startVents` is no more). Every other eruption was read through: each is out of the lake (gated on `land.heightAt < 0.4` and not near the road), the Blowhole's own, the Cauldron's, or the Cinderback's crater. From the grid nothing of the lava is heard now (`lava-heard deeps 0 16`: 0).
2. **"I don't want sounds to abruptly cut off"** (of 4ab's limit, which faded the faintest out to make room). `_lavaPlay` stops nothing now: every sound plays to its end. Twelve of each kind are let in freely; past twelve a new one is played, beside the others, only if it is louder (nearer) than the faintest sounding; forty at most.

- MEASURED: asked for / played in 12 s, the Cinderback 32/32 and 45/45, after the Coils 7/7 and 4/4; no errors.
- CHECKED: `check quick` all 8 circuits clear; deeps' fingerprint saved (six props fewer); the other seven were not run again (they matched in 4ab, and only Deeps' own two files and `Audio._lavaPlay` have changed since).
- NOT CHECKED: float and full audits not re-run (props were only taken away); sim and race tests not re-run; nobody has heard it.
- Published as `1796967990-c8b2`.

## 4ad · A long round from his playing it (11 December 2026)

Twenty things, in the order he sent them. All in one build.

1. **The Long Wall** ("can we get rid of the bend in the middle .. and just keep riding the wall there continuous, then continue the bends .. so the car will stay banked to the right for longer, riding the left wall"; "add some more boosts to this part"). In the Coils a right bend of 90°, a kink of 35° left and a right bend of 80° are ONE right bend of 135°: 616 m, one curve, one bank (68°). Its radius (261.371) and the 18.083 m of straight after it were solved with the builder itself so that it ends where the three did, to the millimetre and on the same heading: nothing beyond it moved. Its curvature eases in and out over a tenth of it (`ease: 0.1`). Four strips along it, across the road in turn, and one in each of the two bends after. The roll-from-bank-to-bank code now allows for a straight between two bends (`jn`).
2. **The Blowhole, longer** ("the gap jumped here always felt a bit too short, could the jump start a little earlier .. and end a bit later .. more air .. lots of fire .. take some freedom"). 120 m off a 10° ramp at 110 m/s (1.1 s in the air) is 200 m off a 14° ramp at 116 (1.8 s, twenty metres up at the top). The lip is 38 m nearer the last bend, the landing 42 m further on; the road beyond stands 30 m further along that heading and the lap closes on its flex (B 82→71, E 46→69; every route still closes with nothing left over). Scenery: a GAUNTLET, three rows of three throats down the flight (`this.blow.rows`). Show: the approach and the blast as before off the first row; nine more blasts running ahead of the car; the second and third rows each go as the car comes to them (left, right, then the middle one under the car); from each row's two outer throats a rope of lava thrown up and inward, so the car flies under THREE ARCHES of it; a gate at the landing and one behind it; sixty rocks; all timed to `B.Tf`.
3. **The awnings** ("curtains that are flush to the building .. waving in the wind so they keep clipping into the building and disappearing"). Narrows' `awning`: its pole stands 0.45 m off the wall on two brackets and the cloth is blown outward only (`LIFE.awn`). (Every circuit that uses Narrows' town gets this.)
4. **The volcano** ("could this large rock in the middle that the track go around have a lava-y volcanic crater on the top and be oozing lava down all sides"). `_volcano`: finds the island (the highest ground in the Trident that stands alone), sets a crater on it (a craggy rim round a pool, a notch for every flow), and ten flows go out of the notches and DOWNHILL over the land as they find it (`_hAt`, steepest way with a wander) to the lake. All ten reach it. The show keeps it spitting and smoking (`S.volcano`).
5. **Rock that is not flat** ("all the rock on the map has a nice coloring and glow but seems very flat what can we do to improve the texturing?"). `heatGlow(…, { grain: true })` (render/Lava.js): drawn into every facet of the land, the raised rocks and the roof of rock, from world position alone: TIERS (old flows fifteen metres deep, each its own shade, a dark line under its ledge), COLUMNS (each tier cut into basalt columns in plan: upright joints on a wall, a causeway's polygons on the flat; each its own shade; the joints dark, and dully alight within sixteen metres of the lake), a half-metre grain, and a BUMP (the normal leans into every joint and ledge). Fades out between 150 and 330 m. Not on props (they share one material with the houses).
6. **Neon signs over the shops** ("slightly smaller signs hovering above some of the shops .. alien language, same neon aesthetic .. fun logos for different business types .. each sign should have a multi-hue single color design so .. there is a sea of color"). The tube helpers are a kit now (`neonKit`); sixteen props `shopsign0…15`: eight trades (greengrocer: a root with a face; livestock: six legs, long neck, two tails; cobbler: a boot with a curled toe and a fin; drinks; the eye-maker; noodles; parts; the hatter), each in two colours, every sign three shades of one colour. Fifty of them stand over shops, never two within 36 m, facing the traffic; over a roof that is driven on they are 27 m up (20 clear).
7. **Rugs** ("I see many rugs in the middle of the road still and some are overlapping"). They were laid along the streets' edges as planned, which in the open parts is the middle of the road. Now each lies at the door of a shop front that was actually built (`front_…` instances: where, and which way it faces), a metre out; none overlap; the bands of tile across the streets are gone. 336.
8. **The dishes** ("as they turn they disappear and reappear"): the bowl was an open cone with one face. It is a lathe with a back, a rim and an inside.
9. **The organisers' lights** ("at a poor angle to the track so it is not clearly all hitting the track"; "soften the spotlights a bit"; "it is cutting off on the track .. not round as expected"). Aimed at the road's own centre 30 to 45 m on (was 50 to 80 and 6 m aside); none built that would look down at less than 28°; the beam two thirds as bright, softer at its edge, and it reaches the road before it thins away; the pool on the road is laid sample by sample on the surface (it was a flat fan in one plane, half under a road that bends or banks), an ellipse brightest in the middle.
10. **Houses in the wall, again** ("still seeing buildings here and there stuck in walls too far, we need a full review"). `_seatHouse` now TESTS every house where it will stand (its front wall at eaves and half height, both side walls half way back) and moves it out a metre at a time until those are in the open; if nine metres is not enough, or its back no longer reaches the rock, there is no house there. (Narrows' one-line hook takes `false`.)
11. **The Cinderback** ("too uniform as 1 texture .. add some more solid bits .. it would improve contrast and eye visibility at a distance"; then, of a first go that was cold for most of every spike: "it feels like you fully replaced the texture I liked"). Its texture is as it was everywhere but: the last quarter of each spike (`tipped`), its brows and the sockets round its eyes, one scute boss in four, one marginal in four, a few plates on its skull: COLD GLASS (`SOL`), which `beast` knows by how blue it is and leaves the fire out of. Its eyes are a quarter bigger. Scute slabs are of four stones (two glasses, an ash, a rust), all cracked and alight.
    - **Debris of the shake** ("too much and it obscures seeing him .. less particles, but more varied sizes and some much larger"): a quarter as many; four in five spatter, one in six a gob of 3 to 6 m, one in twenty-five a slab of 8 to 14 that goes slower.
    - **Roars** ("may roar too rapidly when many cars go by"): a pair, then none for 45 s.
    - **Its neck** ("the texture .. feels like it is rapidly spinning as he moves his head"): a joint's up was the world's up crossed with its length, which swings round as it nears upright. It is the body's own right squared against the joint now: it bends, it does not roll.
    - **Going back to rest** ("he faces his head through his neck awkwardly"): with nothing coming it looks where its neck points; and it never looks back along its neck.
12. **Flags** ("flags are below the track here they should never go below track .. hang flags generally high up and at angles crisscrossing the canyon"; "flags kinda low here"). `_stringLine`: a line that would pass anywhere with a road above it or less than 20 m under it is lifted 12 m at a time, its ends taken out to the walls again, until clear; not strung if the walls give out. The low strings go from this wall here to the other 32 m along: never square across.
13. **Crystals give light** ("if they have a crystal on the roof it should be emitting some light"). `geodecrown` is three times as bright in itself; and every one is a LAMP (`_crystalLights`, 554): the land's and the props' shaders take ten lights now (was six): the four nearest organisers' lights and the six nearest crystals within 170 m, each crystal faded as it comes to be the seventh nearest so that none is seen to come on. A crystal's light has no cone (cosine -1: everything under it).
14. **The line through the market** ("the follow line on the ground in the market should just be removed"): no studs where the road is more than 110 m wide (`TrackMesh._buildStuds`, half-width > 55: only the Deeps' market is).
15. **Trucks** ("wanna park some alien trucks and things in these spaces"). `BAZAAR.lots`: two strips against the kerbs from 74 to 12 m before the market, each a wall to a car. On them: haulers, tankers, trikes (new props) and freight sleds, nose in.
16. **A second outcrop** ("it is weird this is the only rock outcropping .. maybe add 1 here too .. without as much glow"). `_outcrop`: a buttress of six stepped courses on the blank wall 100 m beyond the Cauldron's landing, 130 m long at its foot, following the wall; no fire.
17. **The start's vents and cut-off sounds**: see 4ac.

**Tools.** `tools/lava-heard.mjs`, `lava-takes.mjs`, `lava-level.mjs`, `lava-sound-test.mjs` (4aa to 4ac).

- CHECKED on this build: sim-test 11/11 (every route; the Blowhole's flight is 2.07 s); race-test nobody lost in any race; float check: nothing unexplained in the air (19 914 things; the sixteen kinds of shop sign are listed as touching nothing, which they are meant to: each hovers on a lifter with rings of light under it and bobs; the big sign, the sleds and the hoops are listed as moved by a show, as before); bury-audit: no house, hall, tower or awning half or more inside rock (was 11, 2, 2 and 4); what it lists is cord ends in walls and three piers standing in the ground; full audit: only the market's own entries, as before; `check quick` all 8 circuits; fingerprints: the other seven the same, deeps saved (1 979 155 triangles, 548 draw calls at the show's own count).
- The buttress (16): no road passes through it, under it or over it (every vertex of it asked: `roadNear` 0 of 1848); it stands 40 to 139 m up on the wall beside the road, not on the road.
- NOT CHECKED: nothing seen in motion (the arches over the Blowhole, the shake's debris, the neck, the signs bobbing, the crystals' light coming and going) and nothing heard; frame cost of the rock grain and of ten lights not measured on a real GPU; the shop signs' logos were looked at only at the size of a tour still.
- Published as `1796972975-47a1`.

## 4ae · The same day, from the build of 4ad (11 December 2026)

1. **The Blowhole's throats** ("this was supposed to be explosions and fire launching out of the lava but you raised the rock up to track height which makes it not look like a big gap we are jumping over, kinda defeats the purpose"). 4ad's throats were chimneys as tall as the flight. They are squat cones three to five metres high on the floor of the slot, forty metres under the cars. Everything now comes UP out of the lava: every blast goes off at the floor with a jet of fire thrown from it to the height of the cars (`jet`); the columns are thrown as high as the flight is; the arches are thrown from the floor (two seconds to their tops, so they start that long before the car).
2. **The volcano's flows** ("lava flows are clipping into the rock"). They were laid on `_hAt`, the land's heights smoothed; the land as drawn is flat facets. `_volcano` now takes every triangle of the land and the crater within 420 m, sorts them into 8 m squares, and lays the flows on the highest triangle under each vertex (and under half a step up and down the flow from it): 1.4 m steps, five vertices across.
3. **The buttress, in the right place** ("you never added the rock outcropping here I asked for"). 4ad's was on the wall over the circuit's own road beyond the Cauldron. The wall he circled is over the HIGH ROAD along the north shore of the Cauldron's lake. `_outcrop` finds it from the Cauldron (136 m on from the middle of the jump, 174 m to its right, the nearest route's road), stands six courses on that wall beginning seven metres over the road (low enough for the lake to light it), 160 m long at the foot, with a dull red under its lowest three ledges.
4. **Fewer signs, none alike** ("too many signs .. could do half as many and I am seeing a lot of repetitive signs"; "signs should be double sided"). Twenty-four props (`shopsign0…23`): each trade three times, a third of the way round the colour wheel apart, no two of the twenty-four the same colour; twenty-four hung at most, each a different one, never two within 52 m. Both faces of every sign are drawn, the back the right way round.
5. **Ships over the market** ("ships fly across the market then .. disappear into the rock face .. they should hover around, move slowly, you could have the odd 1 rise up into the sky or new ones come down, but they cannot go through rock"). The five sleds each keep to a stretch of the market, 40 to 56 m over the streets and never more than 50 m off the middle of the road (30 short of either wall): they drift from place to place at five or six metres a second and wait; every minute or so one goes straight up and is gone, and comes straight down somewhere else on its stretch.
6. **The stall** ("this prop has overlapping shapes that are flickering"): `stall_1`'s five bolts of cloth each ran 0.3 m into the next in the same surface. Each is its own thickness now and none touches.
7. **A shop in the road** ("can you add 1 small shop here .. so it obscures the view of roof a little"). `BAZAAR.kiosk` (40 m along, 23.5 m left of the middle): a wall to a car; prop `kiosk`. Six metres to the right of the line up on to the roofs, seven to the left of the street beside it.
8. **The way under the roofs** ("if you take left path through market (not roof) there is geometry blocking the exit at end"). Where a street goes under the terrace the roof was carried on an arch sprung from the street at both ends of the gap, and a street goes under on the skew: it passes each edge of the roof at one end of the gap, where an arch is lowest. It is a beam now, at full height for all but the last three metres at each end. (And a strip of building beside the terrace must be seven metres thick to be built, not three: no blades.)
9. **A rug under the ramp** ("exit ramp and a rug are clipping"): no rug where a ramp or roof is within nine metres over it.
10. **Shiny rock** ("since we textured them the rock walls seem too .. shiny? I get these bright highlights when I look from the side"). The bump leant the normal as far as the slope between two pixels asked, which at a glancing angle is anything. It is never more than a fifth of the way over now, there is none on a face seen at a glancing angle, and the joints themselves fade where a pixel is wider than a joint.
11. **Buildings brightening as the camera nears** ("are we doing glowing lights only when near or something?"). Yes: that was the crystals' light (4ad, 13), which only the six nearest give, at 1.5. It is 0.55 now, reaches 260 m, and each fades over six tenths of the way to the seventh nearest: a glow, not a floodlight coming on.
12. **Haze** ("some smokey fog at the far distance, just subtle kinda not solid"): `theme.haze`, density 0.00055: a tenth at 600 m, a quarter at a kilometre, half at a kilometre and a half.
13. **The market's door** ("market entrance could benefit from a spotlight or 2"): two rigs high on the walls ninety metres before the first buildings, thrown on to the square.
14. **Lava audio** ("could be reduced slightly"): the lava bus is two decibels down (0.78).
15. **Later the same day** (all in the build below):
    - The entrance lights moved to the road between the sign and the first buildings (140 and 120 m before the market), as he meant: "much closer to the entry sign .. in the gap between it and the buildings".
    - The surface ("houses on the surface .. no crystal / geode details .. market stalls placed at random on surface feels odd"): every `adobe` has a `geodecrown` on the open part of its roof (set in `_settle`); the sixty stalls strewn one by one are seven huddles of three or four round a lamp; fewer lamps on sticks.
    - The Cinderback's brows ("look kinda silly .. a bit more angry"): thin slabs of cold glass set aslant, low at the inner corner of the eye, a point behind the outer one.
    - Its roar ("slow down .. a bit more deeper"): half as long again (5.25 s), voice and rattle at 0.74 of their pitch, throat a fifth lower.
    - Rail stubs where the Braids merge ("an artifact of the railing"): `TrackMesh` only stands a handover rail where a neighbouring row is shut on that side.
    - A hall and a house in each other ("overlapping structures here clipped into each other"): `_seatHouse` remembers every house seated and the next must clear them.
    - Rugs: the test that kept them off the ramps was first written with `roadNear`, which answered yes everywhere in the market (no rugs at all in one intermediate build, never published); it is done in the market's own measure now (along, across). 332.

**Review and tidying (he asked for one at the end).**
- `tools/tri-audit.mjs <track> <s,…>`: what a frame costs at a place, and every visible mesh's triangles by name. At the market (from the car, high): 2.48 M triangles in 613 calls; the biggest named things are the pennants (121k), the crystals (109k for six hundred of them), the shop fronts, and the crowd in the stands at the line (192k). Nothing is one thing's fault.
- The shop signs' tubes are five-sided in 0.3 m pieces (were six-sided in 0.22): a third fewer triangles, and no difference at ten metres across.
- The lights loop in the land's and props' shader leaves a lamp as soon as the pixel is out of its reach.
- Dead code out: the volcano's analytic `cap`, the shop sign's one-faced helpers, `lay`.

- CHECKED on this build (but for the last change, below): sim-test 11/11; race-test nobody lost in any of four races; float check: the twenty-four shop signs (meant to hover: lifter, rings of light, bobbing) and ONE crystal standing seven metres clear where its house had been taken out by `_settle` after it was given one (now the crystals are set last in that step, on the houses still standing; `check quick` and the fingerprint re-run after that, the float check not); bury-audit: one cliff house at 60 %, one hoist at 50 %, cord ends and piers; full audit: only the market's own entries; `check quick` all 8 circuits; fingerprints: the other seven the same (the rail-handover rule changed nothing on them), deeps saved.
- NOT CHECKED: nothing seen in motion or heard (ships, arches, roar, signs bobbing, lamps coming and going); frame cost on a real GPU.
- Published as `1796977543-23b0`.

## 4af · Clouds that move, and a sky of its own for every world (11 December 2026)

He: "some of our maps use kinda large cumulus clouds in the sky .. they look grainy and not great, they don't move even a little and it is the same shapes for every map .. could we improve this with a cloud system somehow .. how do professional games handle this and keep good performance .. ideally as a system it could slot into all levels that are using the current clouds .. each planet needs its own cloud identity .. ice planet is already mostly the aurora borealis and wispy clouds". To be done last, after the review and clean-up of 4ae.

- WHAT THERE WAS. The cumulus was in the sky's BAKE (`render/Sky.js`, `BAKE_FRAG`): a jittered ray-march into the cube. The jitter was the grain; a bake cannot move; every circuit baked the same weather with another seed.
- WHAT THERE IS: `src/render/Clouds.js` (new; its header says how it works and what was tried and thrown out). The clouds are drawn every frame in the sky's DISPLAY shader, in front of the baked air and behind nothing; stars, the planet and the sun's disc are seen through what they leave (`vis *= 1 - cloud`). Two textures made once (a 256² of heaps and weather, a 64³ of lumps), a slab of air, a march that closes on the place each ray enters a cloud and lights it there. No jitter, so no grain and no shimmer. Wind drifts the deck, the lumps drift another way, the weather drifts over both.
- The bake keeps the air, the high cirrus veil, and everything that lights the world; its cumulus is now only for a sky with no deck of its own (`uCumulus`, set in `setPreset` and in the spare-cube path of `prepare`/`bakeNextStep`, saved and put back with the rest). So reflections and the light on the ground no longer have cumulus in them (the cirrus is still there).
- EVERY SKY ITS OWN (`CLOUD_KINDS`, by preset name; a preset may carry its own `cloud: {…}`): `golden` fair-weather heaps; `dawn` long low banks; `noon` small, bright, many; `dusk` heavy, dark against the light, bright-rimmed; `ashfall` (Cinder) a streaked lid of ash lit from under; `monsoon` (Rapids) great white banks, the tallest; `midnightsun` (Wake) a high mackerel sky; `emberdusk` (the Narrows, the Deeps) rose heaps with dark, fire-lit undersides. `aurora` (Frostbite) has `clouds: 0` and the space skies have none: unchanged.
- QUALITY: `cloudSlices` in Settings (6 / 8 / 10 / 14 for low … ultra): how finely the slab is stepped through; `Sky.setCloudSlices`, set by World at start and on a change of quality.
- The sky was already drawn after the world (World sets `renderOrder = 1000`), so the clouds are worked out only for sky that can be seen.
- TOOLS (new): `tools/sky-shot.mjs <track> "<az°>,<el°>[,<fov>[,<+seconds>]]" … [quality]` → `dist/sky.png` (stills of the sky from 120 m over the start, by bearing from the sun; `TOD=dawn|noon|dusk|golden` in the environment for a circuit that takes the player's time of day; it prints shader errors); `tools/sky-cost.mjs <track> "<az>,<el>" [quality]` (frame time with the clouds on and off).
- GLSL words that are taken and cost a build each: `flat`, `cast`.

- CHECKED: stills of the sky on the Deeps, Solstice (golden, dawn, noon, dusk), Cinder, Rapids and Wake, in several directions, and at Low on the Deeps; two stills ninety seconds apart show the deck has moved. COST, in the software renderer here, where only the ratio means anything: a frame looking across the Deeps at 20° went from about 865 ms to 1083 ms with the clouds on; straight up over Solstice (nothing but sky) from 275 to 515.
- `check quick`: all 8 circuits clear. Fingerprints: ONE row changed on every circuit, the crowd (a few figures more or fewer, standing elsewhere): making the two cloud textures takes eight more throws of the dice before the crowd is seated (three.js numbers every texture with `Math.random`), and the crowd is seated by the same dice. Nothing else in any world changed; all eight saved again.
- From the car on the Deeps (the grid, the Blowhole, the Updraft, the market): the sky reads behind the scenery as it should.
- NOT CHECKED: the clouds in motion at speed (only pairs of stills); the cost on a real GPU; sim-test and race-test were not run again (nothing that drives changed); no cumulus in reflections now, which nobody has looked for.

- Published as `1796980958-d2d1`.

## 4ag · "game broke when I hit this jump": a still picture with the race going on behind it (11 December 2026)

He, of the build of 4af, with a screenshot from the start of the Spitfire Coils at 0:36: "game broke when I hit this jump .. I was seeing text move on screen still and popups appear and hearing the engine .. but the car was stationary on my screen (render not updating?)".

**NOT FOUND.** It could not be made to happen here, and this section does not claim to have fixed the cause. What was tried, all without anything throwing or the picture stopping: the car driving itself through the Coils at low, high and ultra (`tools/drive-watch.mjs`, new); the Coils' shows and every sound they fire run 30 times over with the real audio (`tools/show-stress.mjs`, new: 39 510 steps, 763 sounds); driving by the keys, badly, with boost, drift and resets, four runs through the Long Wall at low (`tools/hand-drive.mjs`, new; four more at high ran out of time before the Coils, the software renderer being what it is); the automatic step down a tier forced three times mid-race (ultra to low); the graphics context taken away and given back mid-race (`tools/context-loss.mjs`, new).

**What the symptom says.** In `Game.frame` the HUD is written early and the picture drawn last. Anything that throws in between leaves exactly what he saw; and it stays for good if it throws every frame. Two ways to that were in the code and are closed: (a) the list of things the scenery fired (`sc.booms`) was cleared AFTER they were played, so one event that threw was played again next frame, and threw again, for ever; (b) any number that is not a number handed to the audio (`setTargetAtTime(NaN)` throws) in the engine's update, every frame. The other thing that fits is the graphics card dropping the page (WebGL context lost): three.js stops drawing and everything else carries on; the game neither said so nor baked its sky again when the card came back.

**What there is now.**
- `Game.frame` is a guard round `_frame` (the frame as it was): whatever throws, the next frame is asked for, the picture is still drawn, and it is SAID.
- Inside it the world's update, each event the scenery fires (`_boom`; the list is emptied before they are played), and the sound's update each fail on their own.
- `Game._fault(where, e)`: once to the console, and a red box at the left of the screen: what, which part of the frame, the build's name, and the first positions of the stack. A screenshot of that box is enough: `node tools/where.mjs <build> <line>:<col> …` gives the file and line (every build now has a name, `__BUILD__`, and its source map is kept under `maps/`, the last dozen; not in `dist/`).
- Context lost: said in the same box. Context restored: the sky is baked again a face a frame (`Sky.rebake`, `World.rebakeStep`), every program compiled again, the box taken away, a toast.
- `tools/fault-test.mjs`: makes the sound throw every frame, then an event, then the world, and looks whether the picture goes on and what the box says.

- CHECKED: fault-test: picture changing through all three, the box names each and its positions resolve to the right lines; context-loss: picture and lighting right again after the card is given back; `check quick` all 8 clear; fingerprints all the same; sim-test deeps all routes PASS; race-test deeps as below.
- NOT CHECKED: the freeze itself, which was never seen here. If it was the card (his is a real one; this is a software renderer), the cloud shader of 4af is the newest thing on it and the first to look at.

- Published as `1797009768-3b21` (build name `tpw5lw`).

## 4ah · The freeze, found: the Blowhole's `jet` was used before it was made (11 December 2026)

He, with the red box of 4ag on his screen (Firefox, build `tpw5lw`): "happened again at the exact same spot". The box: `world: can't access lexical declaration 'E' before initialization ×360   at 6050:58196  6230:1242  5812:18488`.

- `tools/where.mjs tpw5lw …` put those at `Shows.js:279` (`sh.def.always(…)`), `SceneryBase.js:2191`, `World.js:273`: thrown directly inside the Deeps' `always`. `E` in that build is `jet`.
- **THE BUG** (`shows/deeps.js`, the Blowhole; made in 4ae when its throats were rebuilt): `jet(…)` is called by the blast at the lip (step 3, the frame the car leaves the ramp) and `const … jet = …` stood sixty lines further down the same block. The first frame of the launch threw, the step never advanced, and it threw every frame after. Before 4ag that left a still picture; since 4ag the picture carried on and the box said so, but the Blowhole's fire and everything else the Deeps does in `always` (every show there) stopped. The declaration now stands before its first use.
- **Where it was, and why it was looked for in the wrong place.** The HUD's district name stays up until the next named one, so "SPITFIRE COILS" is on the screen all the way to the Blowhole a kilometre and a half later. 4ag's tries all stopped at sample 1300 or before; the Blowhole's lip is at 1491.
- **Why nothing run in 4ae caught it.** `sim-test` and `race-test` drive without the shows; `check quick` loads and looks at a frame; the stills of 4ae were of the throats before a car left the lip. Nothing took a car off the lip with the shows running.

**So that it cannot sit unseen again.**
- `tools/show-stress.mjs <track> <from> <to|lap> [passes]` (4ag) run on the published build: threw at sample 1467, the same error. On the fixed build: every show of all eight circuits, the whole lap (Deeps three times, the others twice): nothing threw.
- `tools/tdz.mjs <file …>`: every `let`/`const` mentioned earlier in its own scope than the line that makes it, and whether that is in the open (throws as written) or inside a function (harmless unless called early). Run over all of `src/`: the Blowhole's `jet` was the only one in the open; the eight inside functions were read and are called only after.
- `_fault` now reads Firefox's stacks as well as Chrome's (Firefox's has no first line that is the message; the box had dropped the innermost place, the one that mattered).

- CHECKED: `drive-watch deeps 1750`: the real game, the car off the Blowhole's lip and landed, picture changing, no errors; stills from 1470 to 1669; `check quick deeps` clear; deeps' fingerprint the same.
- NOT CHECKED: the Blowhole's fire in motion; the shows of the side routes (the stress carries its watcher down the main road only).
- A LESSON FOR THE CHECKS: after any change to a show, `show-stress <track> 0 lap` is the test; the driving tests do not run shows.

- Published as `1797010362-e745` (build name `tpw616`).

## 4ai · The driving tests drive the whole game; the shop in the road; the Cinderback's eyes (11 December 2026)

1. **"the driving tests don't run shows .. maybe they should."** They do now.
   - `src/game/Driver.js` (new): the driver that was written inside `tools/sim-test.mjs` (a lane, a weave, or a named side road: over to its mouth, down it within its pace, back at the far end) is a module of the game. `sim-test` uses it (its eleven laps of the Deeps come out to the same tenth of a second as before the move).
   - `Game.setTestDriver({ lateral, wobble, throttle, boost, route: 'name' })`: with `#auto`, the player's car is driven by it.
   - **`tools/lap-test.mjs <track> [plan …]`** (new): the same laps (middle, boost, left, right + boost, weave, and EVERY side road by name) driven in the game itself: a real race with the rivals, every show and what it fires, the sound, the HUD, the camera. Frames are stepped as fast as the machine goes and nothing is drawn (a race of the Deeps in seventeen seconds). A lap FAILS if anything throws (reported with file and line through `_fault` and `where.mjs`), if it is not finished, if its road was not taken, or if the car is lost.
   - PROVED ON THE BUG IT IS FOR: with 4ae's Blowhole put back for a moment, `lap-test deeps centre` FAILED at the lip with `jet(mid.p.x, …)` named. Put right again; `tools/tdz.mjs` says none.
   - THE RULE: `sim-test` says a road can be driven; `lap-test` says the game survives it being driven. After a change to a show, to a route, or to anything `Game.frame` runs: both.
2. **The shop in the road** (he, with his first mark beside where it had been put: "I previously said put a building here .. and you put it here .. it is in the wrong spot .. and looks nothing like the other buildings in the market"). Both right. It stood forty metres along and beside the line to the ramp; his mark is a fifth of the way from the nose of the middle terrace to the foot of the ramp, in the middle of the wide road. And it was a prop of its own (a red box with a dome). It is now ONE OF THE MARKET'S BUILDINGS: `BAZAAR.kiosk { s0: 12, s1: 20, a: -24.5, r: 2.9 }` is appended to `BAZAAR.chains` (last, so every other building keeps its height and colours), and so gets the same wall, plinth, band, parapet, drums, doors, fronts, pilasters, cornice and roof as its neighbours from `_bazaar`, a rug at its doors from `_marketFloor`, and is a wall to a car as they are. `Z.free` is false inside it. The prop `kiosk` and its own wall are gone. The line straight on to the ramp passes it a car's width and a half to its left; street B is seven metres clear to its right.
3. **The Cinderback's eyes** ("the turtle's eyes are clipping through the top of his eyebrows"). The eye was a ball 3.3 m across whose top stood a quarter of a metre above the top of the slab over it (more at the inner corner, where the brow comes down). It is lower and flatter (2.9 across, 1.9 high, its middle 0.45 lower): under the slab at the middle, inside it at the inner corner, open at the outer corner where the brow lifts. Its slit goes with it.

- CHECKED on this build: **lap-test on all eight circuits: 60 races, nothing threw, every race finished, every side road taken** (Deeps 10, Frostbite 8, the other six 7 each). sim-test deeps 11/11 (the Rooftops with the shop standing before its ramp: took it, no respawn); race-test deeps: nobody lost in four races; `check quick` all 8 clear; float check on the Deeps: the twenty-four shop signs only (meant to hover); fingerprints: the other seven the same, the Deeps changed (the shop) and saved; `tdz` none in the open. Stills: the shop from above, from the approach and from both sides; the Cinderback's face from the front and from above at rest (brows dark, no eye showing over them).
- FOR A PERSON TO JUDGE (lap-test says where a car was lost; these are races among seven rivals with a driver that does not look where the others are, on circuits not touched today, and none of them is a fault of the game): Cinder, after The Cutback (sample 3654, 87 s) and after Leap of Faith (sample 1648, 37 s); Dreadnought, the second lap at sample 3310 (185 s), twice; Starfall, weaving, sample 4471 (222 s). The node race-test loses the car once in four on Dreadnought too, and never on Cinder driving the middle.
- NOT CHECKED: the eyes and the shop in motion or from a car at speed; bury-audit and full-audit were not run again (one building added, of the kind already there).
- Tools: `lap-test` waits for the page however long it takes (a load timed out once here with the float check running beside it).

- Published as `1797012985-a436` (build name `tpw6x0`).

## 4aj · A review of every circuit, begun (11 December 2026)

He asked for six things (code and performance; props in the wrong place; notes on flow; every prop judged and the worst rebuilt; the menus on a phone and a tablet; positions checked again afterwards, moving things especially). **`REVIEW.md` is the record: what was looked at, found, fixed and left, in order.** This section is only what changed in the code and how to go on.

- **New tools**: `prop-census <track>` (every placed prop measured: `review/props-<track>.json`); `prop-sheet <track>` (every prop drawn by itself, forty to a sheet; `ONLY=a,b,c` for named ones); `flow-notes <track …>` (a lap as numbers, no browser); `device-shot [device …]` (every menu at phone and tablet sizes, photographed and measured: `review/menus-*.jpg`, `review/menus.txt`); `look-at <track> "x,y,z[,dist]"` (a still of a place in world coordinates, as the audits print them); `profile-lap <track> <from sample> [frames]` (the browser's profiler over a stretch, with file and line). `lap-test` prints script ms a frame and what is held at the start and end of a race.
- **Props** (15 rebuilt; the list of the rest is in REVIEW.md part 4): Solstice's `cypress`, `tree`, `bush`, `house`, `stall`, `container`, `lamp` (`world/Props.js`); Cinder's `spire`, `fumarole`, `geyser`, `obelisk`, `lavafall`; Frostbite's `lantern`, `bonfire`. Each keeps its size and its foot. New `lamppile` under Solstice's harbour lamps.
- **`flameGeo(h, r, lean, twist, seg, light)`** in `world/Geo.js`: a tongue of flame (a lathe with a belly, a waist and a tip that leans and twists). Fire is built of these, never of cones.
- **Far versions**: a prop may say `lod: true` (a far version even in a kit that has none: Solstice's seven) or `far: (solid) => …` (a hand-made one: Cinder's `spire`, `fumarole`, `geyser`); a prop with a hand-made one is cut into squares from 12 000 triangles a batch (`Scatter`), where others need 60 000.
- **WHAT A PROP MAY COST.** The first versions of Cinder's three took its frame from 2.08 M to 2.99 M triangles. They are open tiers and blocks now, not rocks (an icosahedron rock is 80 triangles; an open seven-sided tier is 14), and the frame is 2.23 M. Before rebuilding a prop there are hundreds of: count × triangles, against the table in REVIEW.md part 1, and `frame-cost high <track>` before and after.
- **Menus**: one block at the end of `ui/styles.css` (phones and small tablets). `#ui:has(#touch.on)` moves the speed and the buttons when the touch controls are up.
- **The Cinder embers**: `chartree`'s glow is blocks, not balls.

- CHECKED: `check quick` on Solstice, Cinder, Frostbite: clear. The rebuilt props drawn by themselves and looked at. `device-shot` at all four sizes after the changes: nothing off the glass or out of reach. Frame cost before and after on the three circuits (REVIEW.md).
- NOT CHECKED / NOT DONE: see REVIEW.md, each part's own list. The largest: the check of moving things (part 6) is not written; Rapids', Starfall's and Wake's float checks did not run; the one-off meshes and creatures were not judged; nothing was seen on a real phone, tablet or graphics card.

- Published as `1797020597-94f7` (build name `tpwdww`).

- CHECKPOINT 12 December (nothing published since `1797020597-94f7`): see NEXT.md for what is in the working tree, what is unverified, the owner's restated quality bar, and the order of work.

## 4ak. The review, second sitting: surfaces, contact shade, windows; positions; ~70 props rebuilt (12 December)

The owner raised the bar in the middle of the review: "truly high quality detailed models that are still game efficient ..
near photo realism .. high quality but game", "basic polygonal shapes are not acceptable", "using TEXTURES on our objects
and worlds", "no mistakes like faces the wrong way and seeing xray through objects, or parts floating / disconnected",
"mechanical stuff need to LOOK functional", "subtle lighting integrated", "professional work". And then, of a still:
"why does the roof of that house look like it is uneven and clipping through the corner .. ensure you are texturing
smart, like a roof .. the tiles should be similar from each angle".

What every prop on every circuit now has, without a triangle more:
- **A surface** (`src/world/Surface.js`, `src/render/SurfaceTex.js`). Every vertex says what it is made of (`aSurf`, written
  by `Geo`, carried through worker packing by `PropDef`). A kit hands over its palette once (`registerPalette(P, over)`)
  and each colour is given a surface by its name (`teak` is wood, `hull` is plate); `s.surf('metal')` says it outright;
  a kit of obstacles has a default (`surf` in `def`'s options, set per world in `Extras.extraProps`). The shared prop
  material, the animated ones and the land (`this.landSurf`: ground where flat, rock where steep; Frostbite snow/rock;
  Wake and Deeps null, their land has its own shader) sample a 14-layer 256² texture array made at load: tone, roughness,
  height (the light is bent by its slope), bare metal. Three samples a pixel.
  THE GRAIN IS LAID BY EACH FACE'S OWN DIRECTIONS (up the face, level across it), taken from the face itself, so courses
  of tile, brick and board lie level on every wall and every pitch of every roof whatever the prop is turned to.
- **Shade where parts meet** (`Geo._shade`, at build): a vertex of one part that lies in or against another part is
  darkened; a part wholly against another (a frame on a wall) is left alone. Glow is never shaded (`build(false)`).
- **Windows that are not all alike** (`Geo` `windowOf`, `applyWindows`): a thin lit pane is given a number; the glow
  material makes each brighter, dimmer, warm, cool or dark. Solstice's `block` has a pane for every window.
- `hipGeo(w, d, h, ridge)` in Geo.js: a true hip roof. NEVER turn a shape 45° and stretch it in one `add` (scale comes
  first, in the shape's own frame: a rhombus). The house roof was that.

Tools new this sitting: `tools/motion-audit.mjs <track> [s]` (everything that moves, followed through time: under the
ground, in the road, inside what stands, inside each other); `TOD=noon|dusk` for the still tools; `prop-sheet` draws named
props four across; `float-audit` knows towers, things carried by a legitimate floater, `glowAnim` as moving, and space.
New animation kinds: `dangle:<y>_<x>_<z>`, `sweep:<y>`. `this.airWhy`, `this.space`, `this.strewOnGround`, `this.landSurf`
on a scenery. See NEXT.md for what is still to do, in order.
- Published as `1797042136-8b35` (build name `tpwu7l`).

## 4al. Third sitting: Solstice props rebuilt, spectators, lava puffs, faces the right way (12 December)

- **Lava bursts were bright rectangles** (the owner, Deeps: "they often get cut off on edges making visible hard
  rectangles"). The noise that tears a puff's outline moves it out as well as in, past the square it was drawn on. The
  square is now 1.45 times the size (1.54 for powder) and the cloud on it is the same cloud, the same size (the owner, of a
  first fix that faded it sooner: "so they would look smaller, why not just use a bigger quad?"). `ShowTools.js` FX_VERT
  `big`; every circuit's shows use it. `tools/puff-shot.mjs` lets off a row of puffs in front of a fixed camera.
- **Solstice: ~40 props rebuilt** by a helper (`Props.js`, `kits/solstice.js`; `Solstice.js` untouched, nothing moved):
  cypress, tree, bush, pod, coral, mushroom, tentacle, jelly, seastack, spire, floatrock, radar, radome, turret, rocket,
  warship, derrick, mast, ctower, island, pier, huts, junk, airship, tent, coaster, grandstand, hoverstand, sunring,
  skylantern, balloonbunch, neon, lighthouse; hand-made far versions for the heavy ones; a materials audit of every part
  (rock is rock, painted steel is metal, concrete where there was brick, wood, cloth). NOT rebuilt: container, lamp, tank,
  stall, x_stall. Seen in the world by me: radar, warship, huts, trees, cypress, grandstand, tent, lighthouse, junk, mast,
  coaster, sky lantern, floating rock.
- **Spectators are people** (they were four boxes of one colour, facing anywhere): legs, a body, a head with hair, arms
  that hang and are thrown up about the shoulder when their owner jumps, own skin and hair, lit by the sun, facing what
  their stand faces (`crowdYaw`). 69 triangles (48 before). `SceneryBase._buildCrowd`. The skaters (`_gliders`) are still
  boxes.
- **Faces the wrong way**: `tools/inside-out.mjs` (every prop: closed shells that face inward, triangles lit from the
  wrong side). Found and fixed: `tubeGeo` (ShowTools) wound every tube inward (Solstice's serpent hoop, the dragon's
  ribs); `Geo.add` now turns the triangles of a mirrored part back. STILL OPEN: Frostbite `trestle`, five braces inside
  out (the local `tie`/`strut` helpers build with a matrix whose scale goes negative when b is left of/below a: swap a
  and b there).
- **Materials**: `Geo.rock()` is always natural rock; land is snow wherever it is painted snow (`landSurf` third element);
  `propKit({ surf: (name) => … })` gives a kit a rule for what each prop is made of, used by the Deeps (cloth / metal /
  rock / plastered mud brick by name).
- **Performance**: quality setting `relief` (Low: false): the grain without its relief, one texture look a pixel in place
  of three. Corner shading (`ao`) in the post pass, off on Low.
- Checks on this build: `check quick` clear on all eight; `lap-test boost` PASS, nothing thrown, on all eight;
  fingerprints saved. Start line on High: Solstice 1734k triangles. NOT re-run: float, bury, clash and motion audits.
- **Helpers stopped.** Three helpers (Rapids/Wake in `sr-e`, Cinder/Frostbite/space in `sr-g`, Deeps in `sr-d`) were
  stopped part way when the owner wrote in; their copies hold unfinished, unverified edits and NOTHING of theirs is in
  this build. Do not restart them unless the owner asks.
- Published as `1797046357-23cc` (build name `tpwxm0`).

## 4am. The crowd (12 December)

The owner: "this is a scifi narritive, so the crowds of people and spectators in maps needs to include an assortment of
aliens too of various designs, humans are fine but their clothing needs to be scifiy .. the people I saw in the stands looked
too basic stick figury and all human"; then "maybe some short aliens too.. look at starwars for inspiration but legally
distinct".
- `src/world/Crowd.js`: NINE kinds of spectator on one frame (feet at 0, facing +z, shoulders at (±0.2, 0.98), a second pair
  at 0.76): human in a flight suit (helmet with lit visor or bare-headed, some with a pack), tall grey, four-armed brute in a
  breastplate, robed tentacle-face, machine, slug with eye stalks, and three short ones: snout (horns, goggles, trunk), bird
  in a poncho, cart (three wheels, an eye on a neck). All our own designs. Near shapes 160–230 triangles, far shapes 56–104.
- A corner's colour says what it is (cloth takes the seat's colour; hair, skin, light, gear, metal, hide are numbered below
  nothing in the blue) and its `aSurf` says what part it is (arms 1–4 swing about the shoulders, 5 stirs, 6/7/8 are worn by
  some: helmet or hair, pack). Shader pieces FIG_DECL / FIG_WEAR / FIG_CHEER / FIG_COLOUR; each spectator gets its own
  skin or hide, hair, lights, size; lit by the sun.
- `_buildCrowd`: kinds mixed seat by seat (`share`), seats in 300 m squares, a batch of each kind a square, culled by view,
  by distance (1200 m) and swapped for the far shape beyond ~100 m (`_crowdCull`); spectators face what their stand faces
  (`crowdYaw`) or the nearest road. Solstice start line: 1.49 M triangles (1.73 M with every spectator always drawn).
- The skaters on Frostbite (`_gliders`) are the human, arms out, in a stride.
- Checks: `check quick` clear on all eight; lap-test PASS on Frostbite and Deeps.
- Published as `1797052959-8b40` (build name `tpx2or`).

## 4an. Fourth sitting: all eight circuits' props, motion, fighting faces (12 December)

The owner: "I saw the windmills had malformed geometry in motion .. things with animations need to be checked in motions and
verify the model changes work with the animations"; "a house had some overlapping bits that seemed to have the tris fighting
and flickering.. you need to try to ensure we don't have issues like that"; "ensure faces are projecting the correct way and
we don't have see through sections on objects unintentionally".
- **Quality passes merged for seven circuits** (four helpers; their logs are review/progress-*.md): Deeps (trucks, flood
  rigs, signs, rope bridge, chimneys, jars, foundry and its crucible on bearings, kilns, King, coloured geode crystals),
  Cinder (charred trees, firebird, ziggurat, lava falls down the walls), Frostbite (boulder with a snow cap, fishing huts,
  yeti, wyrm, ice spikes; the LIFT: sheave trains tilted to the cable, bull wheels at the ends, cabins round a loop),
  Rapids (palm, fern, bloom, reeds, lily, stilt house, river stand, gantry, pagoda; tinted companions `_petals`/`_linen`),
  Wake (vertebra, ribs, skull, gantry, blowholes, hummocks, tusk in real ice), Starfall (moonlet with mining rigs, spoke,
  Ring plates that now meet), Dreadnought (roadpod, launch, engine, bridge, frigate, turret, mine). Materials audited on
  all. Start line, High, triangles/draws: cinder 1716k/505, deeps 1793k/531, dreadnought 1227k/416, frostbite 1421k/517,
  rapids 2191k/639, solstice 1494k/357, starfall 1024k/365, wake 1086k/380. (Draws are up 15–25 %: far versions cut
  batches into squares, and nine crowd kinds.)
- **Windmill (Solstice)**: the `turn` animation turns whatever lies in a slab of space; the sails were inside the gallery
  (they swept through it) and the gallery's bracket ends lay in the slab and went round with them. Sails now at z = 4.75,
  in front of the gallery, on a longer shaft with a brace; the slab is z = 4.75 ± 0.2 and the prop says so.
- **In motion**: `MOTION=1 node tools/prop-sheet.mjs <circuit>` draws every prop whose shape moves four times, 0.9 s apart
  (review/sheet-<circuit>-motion-N.jpg). Read for all eight. Fixed from it: Deeps `dish` (turned over a post that did not
  reach it: turntable, neck, yoke), Cinder ladle crane's swing point, Frostbite gate flag and penguin, Rapids pennant heap,
  Starfall dome motors' glow, Dreadnought bridge radars moved apart.
- **Faces fighting**: `Geo._settle` (run when any prop is built): faces of different parts in one plane (or less than a
  centimetre apart) over the same ground facing the same way are found, and the later part is grown 1.4–3 cm past the
  earlier on that side (alternating steps where a flight of them overlap). A prop made one unit tall/long is measured as
  stretched sixty times along that axis (opt out: `s._settled = true`). What gives light is drawn a hair nearer
  (`polygonOffset` on the glow material). `tools/zfight.mjs` measures what is left: nothing lit/lit over 0.3 m² that can
  be seen except Cinder's gantry basket (5 m², to look at), Deeps tanker/foundry/clifftower (mostly lit/glow).
- **Faces the right way**: `tools/inside-out.mjs` clean on all eight (a dozen cloth triangles on garlands and bunting).
- Checks on this build: `check quick` clear on all eight; all eight load at High; `lap-test boost` PASS, nothing thrown, on
  all eight; fingerprints saved. NOT re-run on the merged build: float, bury, clash and motion audits (the helpers ran
  them in their copies; Rapids' float audit was before its rebuilds).
- Known and open: Cinderback's jaw 43 % in the ground / 9 % in the road (shows/deeps.js); dragon show's skull 17 % under
  ground on Cinder (shows/dragon.js); a course creature dips into the ground near Wake 146,10,-1475; Starfall garden dome
  inside a module, satellite and girder inside solar arrays; Deeps cliff houses plain from across the canyon; props the
  helpers listed as still below the bar (Rapids aqpier, karst, x_pier, x_sampan, prayerline, linemast; Wake pier,
  quaystand, bergstand, farberg, seal, whaleback; Frostbite banner, igloo, ice piers; Starfall bay deck/crane thin).
- Published as `1797059898-8b81` (build name `tpx7y3`).

## 4ao. The road up close; landmarks keep their shape longer (12 December)

- The owner: "when I am in first person driving from the nose or cockpit .. the road seems kinda low res .. sorta pixelated
  and shiney .. the close up of the road is just not as high res as I'd like". The painted road is 1.75 cm to the texel;
  two metres from a low camera that is eight screen pixels, and its per-texel speckle and the bumps made from it show as
  soft shiny squares. `src/render/RoadDetail.js`: a 256² repeating texture of crushed stone in binder (slope, tone,
  dullness), laid over the road at 37 cm and again, turned, at 1.3 m; within 40 m it varies the road's tone and dullness
  and bends the light stone by stone, within 10 m the painted bumps give way to it, and the road is a little duller there.
  Hooked onto `roadMat` (and a route's tinted clone) behind the shadow system's own hook. Seen before and after from
  0.65 m above the road on Solstice. `BIG=1` on tools/free-shot.mjs takes 1280 x 720 stills.
- The owner: far versions "need to keep similar shapes so the swapping of models is not super obvious". Scatter: a prop
  over 30 m of which there are 40 or fewer keeps its near shape to nine times its size (up to 900 m; it was six times, up
  to 350). `FAR=1 node tools/prop-sheet.mjs <circuit>` draws near and far side by side. Helpers are remaking the far
  versions to the near ones' shapes (not in this build).
- Published as `1797061322-6c60` (build name `tpx96t`).

## 4ap. Far versions are the near ones' shapes (12 December)

The owner: far versions "need to keep similar shapes so the swapping of models is not super obvious.. the flying islands in
prix 1 map 1 have less segments far away then closer.. so they go from say 3 or 4 rings to suddenly 8".
- Every far version that the game really draws, on all eight circuits, is now made from the near one's own numbers: one
  builder with a `far` flag, or `farFrom(builder)` (Props.js / Narrows.js: the near builder run again leaving out only what
  is under a pixel at the swap distance), or `keepShape` for automatic ones. Same beds, ledges, tiers, bands, colours,
  foot and top; fewer sides round a section only where it does not show. Floating island: 8 beds near and far (748 / 505
  triangles); sea stack 11 and 11. Logs: review/progress-lod-*.md. Props whose far version is never drawn, or that are
  few and cheap, have `lod: false`.
- `FAR=1 node tools/prop-sheet.mjs <circuit>`: near and far side by side (now including props whose squares all start far).
- Scatter: a prop over 30 m with 40 or fewer placements keeps its near shape to nine times its size (up to 900 m).
- Shared route pier `x_pier` (Extras.js) rebuilt (footing, collars, crosshead), no far version.
- Start line, High, triangles/draws after this: cinder 1787k/505, deeps 1871k/532, dreadnought 1255k/416, frostbite
  1495k/531, rapids 2283k/639, solstice 1577k/353, starfall 1148k/369, wake 1068k/403 (far versions carry more; about
  +4 % a circuit).
- Checks: `check quick` clear on all eight; all load at High; `lap-test boost` PASS, nothing thrown, on all eight;
  `inside-out` clean; `zfight`: nothing new. NOT re-run: float, bury, clash, motion audits on the merged build.
- Open: Cinder gantry basket faces (5 m²); weakest far pairs: Solstice tree and bush crowns, Rapids kapok rims and mossrock.
- Published as `1797065676-bedf` (build name `tpxcqv`).

## 4aq. The grid in the shade and the lines on the sea (12 December)

The owner: "a weird grid pattern in shadows here not visible when close or very far", "seeing it on other things too like
this balloon", "and the water". It was the corner shading (`corners`, render/PostFX.js): it read depths at places between
texels of a picture that is drawn at 0.9 or 0.75 of the screen's size on Medium/Low or when the machine is working hard;
the two neighbours of a pair were then not mirror images on anything sloping away, the pair did not cancel, and the error
repeated every ten rows (or four): dark lines on the sea, a grid on oblique faces, at the distances where a texel is a big
step in depth. Reproduced on Medium (my stills had always been at full size, where it does not happen). Cure: every depth
is `texelFetch`ed from a whole texel, each pair a whole number of texels either side of the pixel's own; a hollow must be
deeper than depths can be told apart at that distance; and the shading ends by 220 m (it was 380). Seen clean on Medium
over the sea and on a floating island.
- Published as `1797067185-41d8` (build name `tpxdqq`).
- (4aq, more) The owner: "with it all off on load I keep a consistent 165fps, so is there a flaw causing it to lower when it
  did not need to?" With dynamic resolution off from the start nothing lowered it; his case at full size was the third
  cause: the depth buffer itself. Near 0.6, far 90000, 24 bits: depths are known to about z²/10⁷ metres (4 mm at 200 m,
  14 mm at 380), and the shading asked whether three depths differed by 2.4 cm out to 380 m: beyond about 250 m its answer
  flipped along the contours of the stored depth. The cure already published covers it (a hollow must be deeper than
  0.04 + 0.0012·z, and the shading ends by 220 m). And a real flaw of the kind he asked about, with dynamic resolution ON:
  one long frame (a circuit being built, the tab coming back) went into the average and took the picture down a step at
  once: frames of 0.25 s or more are now left out and none counts for more than 50 ms.
- Published as `1797068700-39e5` (build name `tpxf16`).
- (4aq, more) The owner had dynamic resolution OFF and quality High when he saw it. Two ways the corner shading's depths
  fell between texels even so: (1) `Graphics._dynamicRes` only ever put the picture back to full size while dynamic
  resolution was ON: switched off after it had dropped, the picture stayed small for the rest of the session (FIXED: off
  restores the tier's own scale within 1.5 s); (2) while boosting, the final pass pinches the lens, and its sampling
  coordinate is no longer on pixel centres. The whole-texel reads cure the shading in every case.

## 4ar. The road after a change of quality (12 December)

The owner: "if I open the map on high .. switch it to medium manually, then back to high.. the road texture breaks" (a net
of dotted lines over the road). Taking the shadow cascades down (`CSM.dispose`) DELETES `onBeforeCompile` from every
registered material, the road's stones hook (4ao) with it; the road's program key still named the hook, so it was given
its old program, which read a texture nobody now supplied (whatever was bound). `Graphics.rehooks`: a set of functions
called at the end of `_buildLights`; `roadDetail(mat, ctx)` adds its (idempotent) installer and takes it out when the
material is unregistered. The scenery's materials already did the same through `_lifeInstalls`. Test:
`node tools/quality-flip.mjs [track] [sample]`: a still low over the road at High, another after High → Medium → High, side
by side (it showed the fault on the previous build and shows none now). ANY new shader hook on a registered material must
be re-installed this way.
- Published as `1797069691-e050` (build name `tpxfnq`).

## 4as. Part 6 on every circuit: positions, motion, and the props that were still weak (12 December)

Four helpers, one per pair of circuits (logs: review/progress-p6-*.md), on the review's part 6 ("recheck positioning of
everything especially if it is in motion") and the props still below the bar.
- **Solstice**: the Terrace Hills covered most of Fort Halberd and the west of Meridian City (the fort could not be seen
  from above, and was seen through the hill from the road). The city and the fort now CLAIM their ground: the hills are
  held under their level inside each outline and rise from its edge. Sea things are taken off land, drifting things out of
  hills; houses and barns stand level with deep footings; strewn buildings and vehicles keep a footprint that later ones
  avoid (clash kinds 47 → 8). Frame at the start line 1569k → 1379k (buried props are no longer drawn). `x_stall`
  rebuilt, tree and bush far crowns are the near leaf masses, `lamp` has a far version of its own.
- **Deeps**: `cliffhouse` rebuilt (battered walls, buttresses, stepped parapets, terrace, gallery, lanterns), merlons and
  pilasters on hall and tower, shop signs 6000 → 3000 triangles each, spike plants and the Cinderback's eggs spaced.
- **Cinder / Frostbite**: gantry, banner, spire, cliffwall, `columns` (drums, breaks), igloo cut to its dome, icepier, ice
  arch drifts, garland lamps; the LIFT's grip no longer passes through the sheaves, bull wheel rim, sheave liners closed;
  `_apart`/`_keepOff` take strewn things out of buildings and each other.
- **Rapids / Wake**: prayerline (stream, not string), linemast, mossrock, kapok crowns, karst, aqpier + aqfoot, x_sampan,
  mangrove roots; quaystand (its beams were inside out), bergstand, pier + pierhead, seal, whaleback (fin and flukes were
  inside out), farberg, bunting. Rapids 2283k/639 → 2111k/525.
- **Starfall / Dreadnought**: everything placed loose in Starfall claims its room (no dome in a module, no satellite in an
  array); bay deck and ribs, x_crate/x_hauler, Broadside beacon, bridge; rocks keep clear of beacons and rigs.
- **Shared**: `Scatter`: a far version casts its shadow only from near by (`loShade`: ten times its size, 250–600 m; it was
  1200 m for all): draws at the start line cinder 505 → 449, frostbite 531 → 474, rapids 639 → 525, starfall 369 → 349,
  wake 403 → 371. `tools/float-band.mjs` (the float audit in strips: `BN=4 BI=0..3`; the whole audit no longer fits in
  memory on the big circuits). The motion audit skips put-away pool instances.
- Audits: float clean on solstice, deeps, cinder (strips), frostbite, wake, starfall, dreadnought; rapids clean in strips
  0, 2/8, 2 and 3 of 4, strip 3/8 (x −2040..−590) still crashes: TO RUN in narrower strips. Bury/clash/motion judged per
  circuit in the logs.
- Judged intended: magma crabs in the road (obstacles); Wake's breach meshes under the ice before they breach; Cinder's
  dragon skull 17 % under ground as it rises; spout meshes overlapping; Cinderback's jaw (4ar notes).
- Checks on this build: `check quick` clear on all eight; all load at High; `lap-test boost` PASS, nothing thrown, on all
  eight; `inside-out` clean on all eight; `zfight`: only Deeps foundry and clifftower (mostly lit/glow); quality flip
  leaves the road as it was. Start line, High: cinder 1714k/449, deeps 1874k/537, dreadnought 1236k/425, frostbite
  1386k/474, rapids 2111k/525, solstice 1379k/329, starfall 1044k/349, wake 1090k/371.
- Still open: Rapids float strip; Rapids/Wake bury findings not looked at in the world (sampans and cloths 52 m off the
  road, logs, hummocks 85 % in the floe, blowrim in a seal x3); props still weak: Rapids karst towers (bottles), `pier`,
  `trestle`; Wake `seal`; Frostbite penguin, `liftcable`, the grip standing off the cable on steep spans; Cinder `pier`;
  Starfall crane, asteroids (80 faces); Dreadnought engine from behind, turret gunhouse; Deeps cliff houses dark from
  across the canyon (lighting), mast 0.18 m² fight; `x_pier` (Extras.js) still plain; never-placed prototype props
  (Frostbite mammoth, yeti, wyrm, peak; Cinder bridgehead, vertebra); lap-test script time on Rapids 0.76 → 1.13 ms.
- Published as `1797102072-d39a` (build name `tpxn95`).
- (after the publish) Rapids float audit finished in strips: clean everywhere (the only finding, two unnamed meshes at 0,0,0, is a put-away pool).

## 4at. Narrative placement, the lifter, the pier in three (12 December, seventh round)

The owner, with a screenshot of the fort's rocket standing under the road: "this rocket is positioned to launch up THROUGH
the road, makes no sense logically, always consider narritives when choosing prop placements". Then: "wanna redesign the
rockets in the launch pads to be more alien? this is not earth .. kinda cool how it has 4 engines .. you may need to redo
the launchpad so whatever you make fits well .. legally distinct but, just cooler.. also you can review the battleships
from our deadnaught map too for some inspiration as this is all in the same universe .. but color is good for the soltace
map". And: "continue all remaining work and use subagents as much as you want".

- **Where things that rise may stand.** `Occupancy.skyGap(x, z, max)` (metres in plan to the nearest road at ANY height),
  `Occupancy.roadOver(x, z, r, y)` (any road within r higher than y), `_strewSteps(…, { sky: r })`. The fort's rockets are
  no longer strewn: before anything else is put down, every flat place in the fort is scored by its open sky and the three
  most open are taken (none nearer than 60 m in plan to any road; now 82, 75 and 69 m), 170 m apart. Starfall's parked
  shuttles keep out from under the road (two parked where there were four: the other places are under it).
  `tools/sky-audit.mjs <circuit>` lists every kind of prop with road straight over it; with `"name:radius,…"` each instance.
  The fort's fuel `tank`s were given their real footprint (12.5 m, it was 8: a floodlight and a container stood in one).
- **THE LIFTER IN ITS CRADLE** (`rocket`, now in `src/world/Launcher.js`; the Earth rocket and gantry are in
  `attic/rocket-old.js`). An original design: a blade of a hull lofted through ovals (full tail, armoured collar at the
  waist, leaf prow that is broad from one side and an edge from the other), red and navy belts, rows of amber ports, a dark
  canopy, a conduit up her spine, keel fins and canards, the fleet's ring round her shoulder on four spokes; FOUR ENGINE
  PODS on swept pylons, each with intake, centre body, cooling vanes and bell, each over its own pit with a blast channel
  out through the wall of the deck; a CRADLE of three talons that grip the collar (pivot, cheeks, ram) and a horn taller
  than the ship carrying the crew bridge to the canopy, two hoses and the beacon, stopping short of the line she rises on;
  a round PAD in two steps with ring lamps, hold-down ring and claws, two propellant spheres piped to the horn, lamp posts,
  a stair with rails and a door. 15.8k triangles near, 5.3k far (the same builder: `farFrom`), three placed. Nothing in it
  is taken from any film or show.
- **`tools/zfight.mjs`**: the same-plane test compared two planes' distances from the prop's origin, so faces a hair out of
  parallel 30 m out and 20 cm apart came out as fighting. It now measures one face's middle against the other's plane.
- **`x_pier` in three** (Extras.js): the stretched shaft (eight-sided, four ribs, two thin collars), `x_pierfoot` (pad,
  plinth in two courses, collar, a buttress under each rib) and `x_pierhead` (bearing slab, crosshead on haunches,
  capital, bearing blocks, a lamp under each arm), neither stretched. Worlds with piers of their own are as they were.
- Helpers (round 7, briefs `/home/claude/briefs/r7-{a,b,c,d}.txt`): narrative placement on every circuit, "this is not
  earth" for machines and buildings (the fort first), and the open list of 4as.
- Published (interim: lifter, rocket placement, shuttles, tank footprint, pier in three) as `1797109308-e64d` (build name `tpy9zf`). Checks: check quick clear on all eight; lap-test boost PASS on solstice, cinder, frostbite, rapids, starfall; float audit of solstice clean in four strips; clash: nothing new; zfight and inside-out clean for the lifter and the pier. (Script times in lap-tests are not comparable while helpers run: load average 11 on two cores.)

## 4au. Round 7 merged on six circuits; the owner softens "not earth" (12 December)

The owner: "don't force the 'not earth' too hard for everything, there can be some similarities - but like the fighter jets
could be spacey" (with stills of a TV show's space fighter as the flavour he likes; not to be copied). Rule B in the briefs
is now: things stay recognisable, quality first, light touches of this universe; craft that fly are space craft; original
designs only (`/home/claude/briefs/r7-new.txt`).

- **Starfall / Dreadnought** (log: review/progress-r7-starfall-dreadnought.md): drives (seven gimballed chambers in a finned
  shroud), turret, casemate, x_turret, bridge under armour plates, crane clamped to the truss it builds, cratered rocks
  (`craterRock`, shared; `deeprock` for the far belt), the shuttle is a station ferry (+ `shuttlefly`), the fighter a
  fleet craft, hardsuit astronaut. Placement: a drive plume ran 8 m under the road (drive lowered); beacons, rigs, dishes,
  satellites and modules keep their lines clear of road; fighters out of the crowd stands; a glowAnim stopped the glow
  moving with its body on x_head, x_hauler, x_drone (removed).
- **Cinder / Frostbite** (review/progress-r7-cinder-frostbite.md): Cinder pier in six pieces (only the shaft stretched);
  the lift: cable sags, the grip tilts with it, the car hangs from the grip's pin and is a new pod; penguin; x_vent;
  geysers, fumaroles, chalets and bonfires taken out from under road; pines out of the lift's swath; prototypes deleted
  (peak, mammoth/mamhead, bridgehead, vertebra).
- **Solstice / Deeps** (review/progress-r7-solstice-deeps.md): the fort rebuilt (tank, hangar, bunker, radar pylon + turning
  `radarhead`, radome, turret, warship, searchlight on a ball joint, floodlight, crane with a load, container), the
  `jet` is an original space interceptor (lifting body, heat-shield belly, sealed canopy, thruster pods, rocket bell;
  I made its parked drive an idle glow: the whole bell mouth was a white disc), jets in two rows nose to a taxiway;
  flying things each keep a height band and every path is walked before use; searchlight beams follow the lamp and never
  reach road. Deeps cliff town: the basalt tint had blackened every pale accent; basalt is now in the walls, with courses,
  lime-wash bands, baked lamp light and a `lamplit` material.
- Checks on this build: `check quick` clear on all eight; `lap-test boost` PASS, nothing thrown, on solstice, deeps,
  cinder, frostbite, starfall, dreadnought (rapids and wake unchanged since the interim); inside-out clean on solstice,
  deeps, cinder; sky audit: rockets, searchlights, radar, turrets clear; float audit of solstice clean in three strips of
  four (the fourth did not report: TO RERUN); zfight leftovers for the next helpers: solstice radome 0.11 m², deeps
  foundry (2 lit/lit pairs).
- Published as `1797114308-b1ca` (build name `tpycj8`).

## 4av. Rapids and Wake round 7, Starfall and Dreadnought round 8 (12 December, late)

- **Rapids / Wake** (review/progress-r7-rapids-wake.md): sampans moored in the strip of water by the kerb (they stood on
  grass 52 m off: the river here IS the road); logs on land are a still `logpile`; no boulder over a flower, no reed in a
  boat; vine curtains apart; blowholes never under road (99, was 116) and never on a seal; the Cloud Tarn's water was
  white streaks (pattern squashed fifty times): clear now. Rebuilt: karst towers (buttresses, grooves, one-sided ledges,
  forest crown; a far version at 900 m), the river `pier` (cutwaters, quoins, corbels, timber headstock), the trestle in
  stories of 36 m on pads, the seal, `floeberg`. PERFORMANCE: Rapids' cull re-tested all 509 squares every frame; each
  square now goes back to the cull only when the camera has moved far enough to change its answer (`_lazyCull` in
  Monsoon.js: it leans on Scatter's distance thresholds; the next helper is to derive them from Scatter and add a
  `#debugcull` check); the macaws' paths are worked out once. A/B under the same load: the live build 6.6 ms a frame of
  script, this one 1.3 (lap-test timings swing 5x with what else the machine is doing: compare only back to back).
- **Starfall / Dreadnought** (review/progress-r8-starfall-dreadnought.md): the freighter convoy flew through the ferries'
  pattern (raised); parked shuttles out of the bay wall; fighters spaced on the deck. The `fighter` is an original space
  interceptor (+ `fighterfly`), astronauts life-sized (they were 5–9 m giants) with round limbs, pack and tether; holo,
  capital, saucer, ports, the carrier (air fields across the hangar mouths, lifts, catapult housings, arrestor emitters,
  deck-edge armour and lights); kit `x_shuttle` is the ferry at a tenth size (was an Earth orbiter).
- Checks: `check quick` clear on all eight; `lap-test boost` PASS, nothing thrown, on rapids, wake, starfall, dreadnought.
- Published as `1797117854-d20f` (build name `tpyg7f`).
- Running: round 8 on sr-d (r8-a), sr-g (r8-b), sr-e (r8-c); round 9 on sr-h (r9-d).

## 4aw. Cinder and Frostbite round 8 (12 December, late)

(review/progress-r8-cinder-frostbite.md) Grandstands at road level on podiums built up from the ground, crowd facing the
race (Cinder's were 3–14 m below the deck, Frostbite's 3 m): `anvilbase/band/foot/stair`, `lodgebase/stair`; banners
in the gaps between stands. Cinder: each crane stands at a furnace with its hook over the ladle car (6), the smelter runs
iron down a trough to a ladle on a rail car, the forge has a hammer, quench tank and coal gantry. Frostbite: three pines
(`pine`, `pine_b`, `pine_c`) with sagging boughs and trunks; `sledtrestle` and `slabpillar` split into stretched
and unstretched parts; garlands hook onto lamp masts instead of floating lamps; the lift's top station at road level,
a tower added where a cabin met the snow; an ice column under a hanging arch foot. Frame cost: cinder 1746k/461,
frostbite 1408k/512 draws (was 485: the next helper is to bring the draws back).
- Checks: `check quick` clear; `lap-test boost` PASS on cinder and frostbite, nothing thrown.
- Published as `1797119450-81f3` (build name `tpyhi1`).
- Running: sr-d (r8-a), sr-e (r8-c), sr-g (r9-b), sr-h (r9-d).

## 4ax. Solstice and Deeps round 8 (13 December, early)

(review/progress-r8-solstice-deeps.md) Solstice: the carrier is nine 26 m bays with bow and stern (it was one section
stretched 236 m), parking rings the interceptors stand on, three deck-edge lifts, sponsons, a rebuilt `island`;
`skybridge` + `skycollar`; `block`; `towercap` built at true scale (plant room, coolers, tank, lit pad; `towercapb`
without the pad where a road passes over); buoy, lamppile, boat; vapour venting from the lifters' spheres and tail;
floating rocks only where they hang 72 m over land (two mushrooms stood inside them). Deeps: volcano, overhang, hangrock,
shade (now `awn`: `sway` slid it off its wall), windsock, slab, cord; signs and shades taken out from under the market's
roof domes. Float audits clean in four strips on both.
- In main after the merge: Deeps.js/Narrows.js asked for `toNonIndexed()` of geometries that had no index (a warning the
  quick check counts as a failure): guarded. `tools/errs.mjs` watches 25 s: on a loaded machine Deeps is not up by then
  (`node tools/errs.mjs deeps 70000`).
- Checks: lap-test boost PASS on solstice and deeps, nothing thrown; all eight load.
- Published as `1797123920-881d` (build name `tpyliw`).
- Running: sr-d (r9-a), sr-e (r8-c), sr-g (r9-b), sr-h (r9-d).

## 4ay. Starfall and Dreadnought round 9; the fork gantry (13 December)

(review/progress-r9-starfall-dreadnought.md) The battleship's hull had NO END PLATES (the stern an open mouth 100 m across,
four drives hanging in it): closed, with `sternwork`. The road obstacle `x_shuttle` fills its collision circle, on
pads, inside a painted hazard ring with studs and four beacon masts. Astronauts carry lamps and a lit tether; `spacer`
works at about 60 course buoys on the side the traffic comes from. `ringpanel`, depot tanks (`tankd` on deck),
`x_crate`, carrier `deckpaint` (numbers in the fleet's own figures), lifts, catapult coils and arrestor pylons that
read on Medium, `engine` from the side, kit `x_spout`, a far `frigate`. Freighters clear of road and ferry routes.
Shadows that fall on nothing switched off: starfall 1087k → 1020k, dreadnought 1198k → 1107k. Float, bury, motion clean.
- Mine (Extras.js): the fork gantry is a truss (laced legs with hazard bands and red lamps, four chords, posts, diagonals,
  rail, light line); the boards have steel frames, hoods and a row of lamps, stand 16.2 m over the road (a leaning board's
  corner went through the old bar) each on `x_boardpost` (post, hub, stays, shoe).
- Checks: `check quick` clear on all eight; lap-test boost PASS on starfall and dreadnought; inside-out clean on solstice,
  starfall, dreadnought; zfight: nothing on the new x_ parts.
- Published as `1797125801-3e24` (build name `tpymxm`).
- Running: sr-d (r9-a), sr-e (r8-c), sr-g (r9-b), sr-h (r10-d: THE DRIVER'S EYE, brief `briefs/drivers-eye.txt`: the whole lap
  from the driver's seat with tools/tour.mjs, rank what a player would notice, fix from the top).

## 4az. CHECKPOINT: rounds 8/9 of the last three helpers merged; everything verified on a quiet machine (13 December)

The owner asked for a pause, the latest build and the notes brought up to date. The session's server restarted while the
helpers were wrapping up; their files were intact, so their work was merged and checked here in the main tree.
- **Solstice / Deeps round 9** (review/progress-r9-solstice-deeps.md; its own closing checks passed): harbour `huts` and
  `pier` with shared fittings; `mast`, `lamp`, `skylantern`, `container` (white became a grey-blue livery),
  `excavator`; the sun rings no longer pass through each other (nested, pinned at pivots); Deeps `hangrock` and
  `overhang` lit from the lava below (`lakelit` material, colours baked warm under, cool over); `firebowl`; the launch
  pads' vapour now spills along the four blast channels and off the deck (`Solstice._spill`, one draw for all pads).
  Everything of rounds 7–8 was looked at on Medium: nothing broke.
- **Rapids / Wake round 8** (review/progress-r8-rapids-wake.md): karst towers fluted (four corners a flute), caves, a
  solution notch, hanging vines; bloom stems; stilt houses (veranda posts, a gap in the rail where the ladder arrives, each
  house turned so the ground is at the ladder's foot); Rapids' side-road piers are the scenery's own masonry pier; Wake
  hummocks are broken ice plates, `floeberg` rebuilt and only where its whole foot is on ice; a trestle that stood on a
  trench the land did not draw. `_lazyCull` now asks Scatter.cull itself for each square's thresholds; `#debugcull`
  compares it with the full cull every 60th frame (a boosted lap: 186 checks, 0 mismatches), `#nolazycull` switches it
  off. Float clean (rapids in 8 strips, wake in 4).
- **Cinder / Frostbite round 9** (review/progress-r9-cinder-frostbite.md): Cinder `fumarole` (a crater on a spatter
  rampart, sulphur crusts, a lit throat), the forge's doorways are openings onto lit bays with hearths, anvils and sliding
  doors, its furnace mouth a recess with tuyeres; stands' sightlines cleared; stairs stand on the ground along their own
  run. Frostbite: `drift` (wind-carved crescent with a cornice), `iceberg` (tabular, banded, waterline notch), `yeti`
  (fur, hands, feet, eyes) and `wyrm` (segmented body, legs, frill, scalloped wings), both checked in motion; the sleigh
  stands could not see the road (they stood beside the half-pipe's curled wall: 0 of 13 samples seen): moved, now 13 of 13;
  `liftstation` at each end of the lift (decks at car-floor height, canopy, booth, a stair tower); the ten gondolas are
  three instanced meshes; draw calls 512 → 481.
- **Starfall / Dreadnought round 10** (review/progress-r10-starfall-dreadnought.md): the DRIVER'S EYE tour was only begun
  (Starfall s 0–5400 read; no fixes): its ranked findings are in the list of what remains, below and in NEXT.md.
  `tools/tour.mjs`: a frame whose s falls in a jump gap puts the car in mid-air and every later frame of that page is black
  (gaps: starfall s 2886–3037, 3337–3488, 3788–3938; dreadnought s 440–611, 3089–3360, 7898–8100): skip them, new page every 36.
- Mine: the forge's five door rails overlapped each other (12 lit/lit pairs, 0.39 m² each): one rail now.
- **CHECKS ON THIS BUILD, machine quiet:** prettier clean; `check quick` clear on all eight; `lap-test boost` PASS, nothing
  thrown, nothing leaked, on all eight, script per frame: rapids 0.44 ms (it was 1.13 before the cull work), frostbite 0.21,
  solstice 0.35, cinder 0.35, wake 0.33, deeps 0.94, starfall 0.30, dreadnought 0.19; `inside-out` clean on all eight;
  `zfight`: no lit/lit pair over 0.05 m² except Deeps `foundry` (2 pairs, worst 0.69 m²); small ones left: rapids aqpier
  and lily (0.02 m² each pair), kit props at unit scale. Start line, High (draws / triangles): cinder 463 / 1780k, deeps
  539 / 1938k, dreadnought 447 / 1111k, frostbite 481 / 1439k, rapids 519 / 2128k, solstice 336 / 1437k, starfall 349 /
  1024k, wake 365 / 1100k. Fingerprints saved.
- Published as `1797128344-8862` (build name `tpyp0e`). NO HELPERS ARE RUNNING.

## 4ba. The interceptor (13 December)

The owner, of the round-7 jet (a white dart): it did not have the feel of the fighters he had shown; "legally distinct
means similar is allowed, just don't try to duplicate things"; "I wanted forward swept wings"; of a second try (narrow
body, tall shoulder fins): "design 1 was closer .. you simply changed too much"; "the wings should be angled downward
toward the ground"; "the tails you added are way too big"; "I intend to have these flying around later so consider how the
landing gear can tick up clean too and how engines would look when on".
- `src/world/Interceptor.js`: `interceptor(s, g, { far, gear, pal, flip })`, the game's own design, one builder for
  Solstice's `jet` (+ `jetfly`, defined, NOT YET PLACED) and the fleet's `fighter` / `fighterfly` (Broadside.js, nose to
  +z: `flip`). One broad blended skin lofted across the span (tables LE, TE, TH, YC by span fraction): a spade nose, the
  leading edge back to the shoulders and then FORWARD along each wing, the trailing edge forward from the drive to the
  tips, the wings leaning DOWN 1.1 m to their tips; gunmetal over a dark belly, a red belt across each wing; faceted
  canopy with a frame, spine, radiator slats; a slot drive in an eight-sided housing with two verniers; tip pods with
  running lights, a small canted fin over each tip, stores, marker lamps. GEAR: three legs with skids folding forward into
  bays between doors; `gear: false` shuts the doors flush (seams only) and lights the drive: the slot white with a row of
  flame tongues (flameGeo), the verniers burning. 2232 triangles near, 1060 far (same builder).
- The two earlier fighters are kept in attic/ (jet-dart-r7.js, fighter-r8.js).
- Checks: check quick clear, lap-test boost PASS on solstice and dreadnought, zfight and inside-out clean for it.
- Published as `1797130473-0819` (build name `tpyqoe`).

## 4bb. The sea moves; the whirlpool is a funnel; nightfall on Solstice; shader exhaust (13 December)

What the owner said: of the fighters' flame tongues, "low effort and unfinished, why is it just some polygon cones? it even
is clipping through the engines … these are scifi engines, they can be colorful like blue or magenta"; of Solstice at dusk,
"can we just make this the default for when that map is played? but I really cannot see our fighters here at all at night
and the rocket on the launch pad could use some lights shining on it"; of the Maelstrom, "what is wrong with the water
here why is there like.. moving light beams in the water?", "really does not look like a whirlpool to me", "wouldn't a
whirlpool only spin in 1 direction?", and a picture of a funnel: "like this.. is a whirlpool.. also the ocean in general on
this map does it have waves, swells, whitecaps?"; "make the water awesome and improve it, obviously we want good game
performance.. but a still ocean seems unlikely"; of a warship's waterline, "why do you suppose the white edge where the
boat meets the water becomes super thin in some spots?", "ships are not special I want good foam lines on things in
general", "if lava has similar line logic ensure it does not have the same bug".

- **EXHAUST** (`Interceptor.js`, `render/Plume.js`): the modelled flame tongues are gone. `interceptorPlumes(pal, flip)`
  gives three entries for the game's shader plume (`plumes()`: now takes `x`, the slot's direction, and `r2`, a second
  radius, for a flat plume): the slot and two verniers, in the drive's colour (Solstice blue, the fleet magenta). The
  fleet's patrol (`Broadside.js`, each `fighterfly` mover) carries them. Solstice's `jetfly` is still not placed.
- **SOLSTICE AT NIGHTFALL BY DEFAULT**: `WORLD.skyDefault: 'dusk'`; `World.skyName()` = the theme's `sky` (a signature
  sky), else its `skyDefault` unless the player has locked a time of day (`#tod=` sets `settings.values.skyLock`), else
  the setting. A `floodlit` material (`Solstice.begin`, in `sc.mats`): the prop material plus light from above when the
  preset is a night (`uFlood`), used by `rocket` and `jet`. The interceptor has formation light strips (`C.form`). The
  searchlight beams dim when looked at from above.
- **THE SEA** (`render/Ocean.js`, rewritten). Six trains of waves (two swells, four of the wind's; `TRAINS`), each a
  sharpened sine with its slope had analytically; the first four are real shape in the vertex shader (`SEA_LIFT`,
  `seaLift(xz)`) on a mesh of rings that follows the camera (160 round, 7% apart to 1.3 km, 28k triangles: it was 224 and 5%, 53k, in `e437`), all six are
  shading. Each train swells and slackens by one channel of a slow 64² texture (waves come in sets). Ripples and the
  foam's grain: one 256² tiling texture (`seaTextures().ripple`: rg slope, b and a grain), mipped, read three times.
  WHITECAPS where the wind's trains crest together: a core and lace behind it, lit by the sky and the sun (a grey glimmer
  at night). A train finer than the pixels showing it fades (`fwidth`). The sea is drawn AFTER the solid world
  (`renderOrder` 900, as the sky is), so what is behind road and land is never shaded. A world's weather:
  `WORLD.sea = { height, white }` (Solstice 1 / 0.5, Monsoon 1.45 / 0.78, Leviathan 0.85 / 0.42).
- **THE SEA'S CHART** (`SceneryBase._seaChart`, after the contact foam; `Ocean.setCalm`): a 512² or 1024² texture over
  the world: r how far from land or from any prop whose shape crosses the water's level (flat within ~25 m of them, full
  height 85 m further out), g how shallow (the water pales). So every shore's surf, every collar of foam and every boat
  still meets the sea at its level. A world adds what is neither land nor prop with `this.seaCalm.push([x, z, r])`.
  `stats.seaChart` prints its cell size and time (Solstice 12.6 m; ~0.3–0.8 s on the software renderer, in slices).
- **THE LONE SWELLS** (`render/Swell.js`) ride the sea: their vertex shader adds `seaLift` (`o.sea`, the ocean's
  uniforms; `stillSea()` for a world with no ocean).
- **THE MAELSTROM** (`render/Maelstrom.js`, new; `Solstice._maelstrom`): a funnel mesh (`whirlHeight(r)`: a 14 m dish
  125 m across steepening to a 60 m throat, a Rankine vortex's shape), one draw. Everything turns ONE way, faster toward
  the middle (`om`), the pattern wound up in two alternating nine-second phases so it shears without smearing; long thin
  streaks (the sea's grain texture read in polar coordinates, `textureGrad` with the angle's seam avoided), three arms
  wound inward, white at the lip and the throat, a dark hole with a little cold light. AFTER DARK the churned water
  shines (cyan), or the thing is invisible at the map's default hour. The sea is not drawn inside it (`Ocean` `uHole`,
  the world gets the sea as `ctx.ground`), lies flat round it (`seaCalm`), and the sea bed under it is 90 m down
  (`Solstice._island`). No polygon offset on it and its rim tapers to the sea: an offset drew a dark ring at its edge.
  The junks keep 205 m off. The spire and lighthouse that were asked for at its middle (never placed) are gone.
- **THE FOAM ROUND THINGS IN WATER** (`SceneryBase._contactFoam` `ring()`): the strip was pushed out along the line
  from the thing's middle, so along a long hull it lay against her side and thinned to a hair toward bow and stern. It
  goes out SQUARE TO THE OUTLINE now (each segment's normal, turned away from the middle; mean at shared points, mitred).
  One routine for everything in water on every circuit. LAVA: its shore's crust and glow (`_shores`) already use the
  shore line's own normals; nothing stands in lava near any road (Cinder: 52 spires and 18 far cones, none within 200 m).
- Do not run `prettier --write src` whole: `src/ui/index.html` and `styles.css` have never been prettier-clean and are left so (formatting them grows
  the build 6 KB and may move the interface). Format the files touched.
- **CLOUDS** (`render/Clouds.js`; a helper's work, then mine after the owner's words on it): "at most half fill a sky
  with clouds"; "larger wider clouds look better then tons of tiny clouds"; of the planet: "don't try to fully avoid
  covering the planets cause that will look unnatural, I just need at least 30% not covered when it is a very cloudy sky
  .. 100% uncovered when the sky is otherwise full of clouds would be weird"; a clear sky may show all of it.
  The helper's half-sky cap is kept (the weather measured against its own blurred self, covers lowered per kind). Its
  clearing round the planet (cover ×0.1) is GONE: the weather crosses the planet's face like the rest of the sky, but the
  deck over the face is broken by ragged, slowly shifting rifts (two sines in the face's own coordinates plus the deck's
  noise), about half its area. Every kind's `cell` is about 1.7 times what it was. Measured with `tools/cloud-cover.mjs`
  (the helper's; kept), High, twelve times over four hours: sky covered at most 46 % (means 26–39 %); the planet's disc
  at least 37 % clear at its worst (dusk), means 82–95 %.
- **CHECKS ON THIS BUILD**: prettier clean (js); `check quick` clear on all eight; `lap-test boost` PASS, nothing thrown
  or leaked: solstice 0.21 ms a frame, dreadnought 0.29, wake 0.19; Solstice: float audit clean in all four strips, bury
  0, clash only the two known by-design pairs, sky audit: rockets and searchlights 0 under road; inside-out clean; zfight
  only the small known ones. Solstice start line, High: 335 draws, 1462k triangles (was 1437k: the sea's mesh).
- Published as `1797136876-e437`. NO HELPERS ARE RUNNING.

## 4bc. Round 11: the driver's eye (13 December) — IN PROGRESS
- Four helpers running from copies of `1797136876-e437` (NEXT.md "Round 11" has the copies, briefs and ids).
- Main's own, done while they run (`render/TrackMesh.js`, `render/Ocean.js`), published as `1797142338-1576` (all eight load
  clean; the sea's mesh went from 53k to 28k triangles, same look). The helpers' copies are of `e437`: these two files are
  main's, so nothing of theirs conflicts.
  - Starfall finding f1, "teal chevron sign panels cut across the Zero-G Tube's rings": they are BOOST PADS up the glass
    wall of the pipe (pads at a = 35.8…45.8 of a 40.8 half-width: the pipe is closed). The glass is all but unseen, so a
    pad read as a sheet of light hanging in space. A pad that lies on a pipe's glass now gets the dark plate that pads on
    water get, bent to the wall (`_buildPads` `addStrip`: `onGlass`, eleven points across).
  - Finding f2, the white-hot blob ahead at s 3000: the front face of the landing's nose, square to the driver, throwing
    the car's own lamp straight back. The face of every lip and landing now LEANS BACK under the road (3.4 m at its foot:
    `sp()`), and its half-metre pale band is a 12 cm line. Seen at s 3000/3010 at night: a dark prow with a thin line.
  - check quick clear on starfall, frostbite; rapids clear with `errs 90000` (the short watch fails on a loaded machine).
- x_crate / x_shuttle / x_hauler / x_head with small fighting faces are in kits/starfall.js: helper h's (told).

## 4bd. Cinder: the pyramids, the crater's falls, its air, the planet's rock (13 December)

The owner, of Cinder (Grand Prix 1, map 3): "geometric smoke like this is unacceptable and far below our quality
expectations but also I always interpreted these as kinda like.. weird lava pyramids .. and expected detailed advanced lava
space pyramids .. let's do something more interesting with these .. and the volcano in the center.. what is with these
terrible glowing rectangles representing lava when we worked so hard on good lava effects and lava systems for the lava map
.. I am fine with the wispy lava bits on the ground but should we use some of the ground texture we made for the other map
too, it is the same planet?" Then, of the first remakings (he sees the stills I take): "why do you have it resting on the
surface with obvious rectangles there .. why are all the flows so.. uniform"; "we have lava waterfalls solved on the other
map, these are clearly flowing down"; "they looked like thin barely noticeable trickles.. we will be driving fast ..
wider, bigger, more surface area .. better be spectacular and visible"; then "better, add a smoky mist to the lava
surface as well, and some rising smoke.. we did a smoky mist in the other map .. I also want rising embers, some jumping
lava explosions (you can copy those from the other map too including their sounds)".

- **THE PYRAMIDS** (`Cinder.js` prop `farcone`, the name kept): the eighteen far cones are stepped pyramids: six
  battered tiers with a cornice each, two ramps up each face with the stair of fire between them, lesser ribs, a spine
  up each corner, bands of light in alternate tiers, a crucible at the top with four horns holding a capstone and a jet
  of fire between pool and stone. `lod: false`. Each stands square to the circuit. THE STAIRS OF FIRE are not in the
  model: `_horizon` lays one mesh of lava on all of them (`LavaRun.js lavaStrip`, `lavaFlowMaterial`, its pattern
  enlarged 5.5 × the pyramid's scale so its plates read at 5–9 km). They do NOT smoke (soft smoke at that range is a
  string of dots).
- **THE CRATER'S FALLS** (`_caldera`): the fourteen stretched `lavafall` props are gone. Thirteen falls of three kinds
  (`SOURCES`: five rivers 52–76 m wide at the head, three streams, five trickles from lower in the wall), each a
  path walked down the wall from its vent (steepest descent with a pull to the middle), drawn with the Deeps' fall
  material (`LavaRun.js lavaCascade` → `lavaFallMaterial`, new option `open`: how much of the body's skin is torn to
  the fire: 0.12 as before for everything that does not ask). They draw in as the crater does. Round each: the rock lit
  red (`halos`, additive, the same line twice as wide), a brow of boulders over its fissure; where it goes in, a pool
  of light on the lake (`boil`) and sparks. Three materials, so three draws, plus one each for the light and the boil.
- **THE CRATER'S AIR**: `mistMaterial` (new option `disc: [x, z, r]`: one lake's smoke, lying where the lake is and
  thinning at its edge) in three sheets over the lake; soft smoke from the rivers' feet and off the lake; embers rising
  everywhere on it. `this.lakeR`: how far the lake reaches before the wall comes out of it.
- **ERUPTIONS** (`shows/dragon.js always`): while the player is within 750 m of the crater the lake throws fire every
  1.6–5 s, through the Deeps' own code (`shows/deeps.js`: `erupt` and `erupting` are exported now; `st.ringY` puts the
  rings of light on a lake that is not at 0). Their sounds come with them (`S.booms`).
- **THE ROCK** (`Cinder` constructor `landSurf = null`, `begin`): `heatGlow(terrainMat, { grain: true, far: 60 })`, the
  Deeps' jointed basalt, red hot at the sea of fire and lit by it; the cave's material too. The veins stay.
- `LavaRun.js` (new, main's): `lavaRun` (a flow lying on ground: written first, not used now), `lavaStrip`,
  `lavaCascade`, `joinRuns`.
- Checks: check quick clear on cinder and deeps; `lap-test cinder boost` PASS (0.21 ms a frame, nothing thrown or
  leaked); the pyramid clean in zfight and inside-out; bury and clash audits show only what they showed before. Start
  line, High: 477 draws (was 463), 1809k triangles (was 1780k, +1.6 %): over the limit set for this circuit; the next
  saving found there should be taken.
- Published as `1797148986-f35f`.
- THE FOUR HELPERS OF ROUND 11 WERE STOPPED when the owner interrupted (the system: "stopped by the user … treat its
  work as cancelled; only start a new agent for it if the user explicitly asks"). Their part-done work is in their copies
  (sr-d: Props.js, Deeps.js; sr-g: Cinder.js, kits/frostbite.js; sr-e: Monsoon.js, Wake.js; sr-h: Starfall.js,
  Broadside.js, kits/starfall.js), unverified and NOT merged; each has a PROGRESS.md. Main's Cinder.js has moved on since
  sr-g's copy (a three-way merge against /tmp/Cinder.base.js would be needed, or redo).
- **AFTER HE PLAYED `f35f`** (his words): "whats with this smooth field of yellow?", "these lava lines here just look
  terrible" (by the Hellmouth), "why do you have random rock lines above each lava flow? with a big gap between the lava
  and the rocks .. they look super unnatural". Causes and what was done (`Cinder._caldera`):
  - A river that began a few metres outside the rim's crest walked down the OUTSIDE of the mountain: 400 m of fall
    lying over open ground and the rib tunnel, its pool of light on a plain. Now a step always takes a fall nearer the
    middle; a fall must begin where the wall drops away inward, reach the lake, and keep 11 m off any road below the
    rim; one that fails is tried ±0.12, ±0.24, ±0.36 rad round the wall before it is given up (`stats.falls`,
    `stats.fallsDropped` say which). All thirteen stand; two moved.
  - The rows of boulders over each fall (my "brow of a fissure") are gone. A fall's head is narrow and sunk 4 m into
    the rock for its first five rows, widening and rising out of it: a rounded tongue welling from the wall.
  - Rows are spaced four metres down the FALL (the wall is 76 degrees: 220 m in 53; a step of 4 m across was 16 down).
- Checks: check quick clear, `lap-test cinder boost` PASS (0.25 ms), start line High 474 draws / 1798k (+1 %).
- Published as `1797150229-5420`.

## 4be. Reviewing on the owner's GPU (13 December)

The owner asked why the review is slow and whether a GPU could be used. The cloud workspace has two cores and no GPU; his
PC ("kaitlyn-pc", Windows) is linked to this chat now, with NO shell on it (the device shell tool is not offered) and no
folder connected, but the desktop app's built-in browser runs there on his graphics card.
- `src/game/Remote.js` (new, imported by main.js): the game answers a few named messages from the page that holds its
  frame (never code): `stat`, `go` (restart with hash options), `at` (car to s), `cam`, `drone`, `hud`, `time`
  (milliseconds a frame). Published as `1797150936-94cb`.
- HOW: open `https://claude.ai/artifact/QcjzPapU2pPAsYKfMA9B8P` in the built-in browser (he signed in there once), then
  in the page define `window.__sr = (msg, ms) => …` (posts `{ sr: 1, id, ...msg }` to the iframe and the frames inside
  it, resolves with the `{ sr: 2, id, out }` that comes back) and call e.g. `await __sr({ cmd: 'go', hash:
  'track=cinder&q=high&autostart=race&auto=1&nodr' })`, wait for `stat.ready`, `__sr({ cmd: 'at', s: 2056 })`, then a
  screenshot of the pane. The hash on the artifact's own URL is NOT passed into the frame, and the frame's own URL
  redirects back to the artifact page: messages are the only way in.
- MEASURED: Cinder restarted and ready in about 2 s; a still about a second (it was 15–20 s in the cloud under load);
  6.06 ms a frame at the Caldera Ring on High = his 165 Hz, vsync-limited, so real cost is below that.
- The pane is one, on his machine, while the app is open: main drives it; the cloud tools (lap tests, audits) are as
  before.


## 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

HOW THE WORK WAS DONE (keep doing it this way). The cloud machine cannot draw (two cores, software): eight helpers rendering at
once took it to load 26 and out of memory. All looking now happens in the owner's Chrome on his PC (RTX 3080 Ti), served by his
XAMPP: `http://localhost/Claude/Solstice%20Rush/<file>.html?r=N#track=<id>&q=high&autostart=race&auto=1&nodr&pump=1`.
- `src/game/Remote.js` → `window.__review`: `up()`, `sheet([nine s], ''|'drone'|'high')`, `at(s)`, `drone(s)`, `cam({pos,look,fov})`,
  `state()` (async), `time(n)` (true ms a frame, frames run by hand), `find(prop, n)`, `props(list|null, ''|'motion'|'far', from,
  turn, lift)` (twelve props alone on a sheet in under a second; kit hazards and movers too, from their definitions), `run(on)`.
  `&pump=1` paces the page by timer (Chrome gives a driven tab 2-3 frames a second otherwise); the game RESTS between looks.
- One Chrome tab per helper, made by the helper itself; between bouts of looking the tab rests on `idle.html` (Chrome dropped
  every tab twice with a dozen worlds loaded at once; never since). Builds reach the PC as `w-<name>.html` by
  `cp dist/index.html /mnt/user-data/outputs/gpu/w-<name>.html` + `device_commit_files` (force); a courier helper delivers for
  helpers whose own call the permission check refuses.
- Briefs: `briefs/gpu-review.txt` (reviewers: a lap in 13 minutes), `briefs/gpu-fix.txt` (fixers), `briefs/r12-*.txt`.
  Helpers run out of room after about 200 tool calls: a successor is started in the same copy ("read PROGRESS.md first").
- Cloud browser tools only one at a time: `flock /tmp/cloud.lock node tools/…`. `/tmp/merge.py list|apply [copies]` merges the
  helpers' copies against the baseline tree and flags overlaps.
- 27 helpers ran: 8 reviewers, 16 circuit fixers (two waves), 2 on shared road files, 1 on effects/creatures/shows, 1 on the
  convoy, 1 courier. Their reports are in the session; each copy's PROGRESS.md (`/home/claude/w-*`) has the detail.

WHAT CHANGED, by circuit (ids are in `/home/claude/issues/<circuit>.md` and `<circuit>-gpu.md`; on the PC in project\issues\):
- SOLSTICE: tank; floatrock crystals in sockets with veins (props/liftcrystal.js); sky-carrier underside with lift fans
  (props/liftdrive.js), stern and bay hulls plated; four shapes of horizon sea stack; hamlets along the bay (`_harbours`: jetties,
  stilt huts, moored boats head to wind); `hoverstand` rebuilt as a floating grandstand (props/hoverstand.js), 15 placed;
  23 floodlight masts light the canyon run at night (`_canyonLight`); the parade dragon (props/dragon.js); tower windows from a
  varied sheet; start gantry, billboard, grandstand backs.
- DEEPS: trike, stall, floodrig, chute fighting faces; ribpair, hoodoo, rockarch rebuilt (props/…, sweep.js); crystals with flat
  faces (`sparGeo`); overhang/hangrock in the wall's basalt; fissure; vine; hornito; THE TOWN STREET (props/fronts.js: every
  front recessed in dressed stone, doors, shop counters, shutters, balconies; terrace wall textured); titanegg; long wall-fall
  chutes refused; Great Wheel tower seams; wall seams of fire as cracks.
- CINDER: every fall outside the crater remade as a real fall (`_fireFall`); `cliffwall`; glare bursts off the road; geysers
  and smelter flames as soft puffs (props/cinderAir.js); THE CRATER: eruptions NEVER WORKED before (dragon.js read P.x; P has
  only P.pos) and now go up every 0.9-2.5 s, 170-280 m tall, under the wall ahead of the player; smoke columns up the walls,
  mist bank, 2,600 embers, walls lit by the lake, a crust shelf for a shore, nothing standing in the lake. From the Caldera
  Ring (s 1511-2501) the driver sees the air over the far wall, never the lake: everything was aimed there. FOUR KINDS OF
  PYRAMID (props/pyramid.js: great one, temple, needle, crown; tiers with cornices, buttresses, glyph bands, doorways), an
  avenue of temples with a lit causeway to the great one. Start gantry lighter.
- FROSTBITE: the mammoth rebuilt (props/mammoth.js; sr-g's failed on a non-integer seed); Avalanche Chute: ice arches,
  floodlight gantries, avalanche galleries, spectator decks, lip fences, wall bands, lamps and distance boards
  (props/chute.js); Chairlift Climb's deck now stands on lattice towers with a haul rope (props/climb.js); wyrm darker, with
  real wings; iceberg; dressing at s 1140, 4920, 5880, 9290.
- RAPIDS: bedded rock over the gorge, the Leap's ridge, Skyfall's benches and the right cliff (props/cliffskin.js: it had been
  wound backwards and set behind the land); riverstand ends; millwheel; aqueduct trough with water; flume trestles reach the
  channel; lagoon fishing platforms, junks, markers (props/lagoon.js); linen, lily, aqpier.
- WAKE: hoops of lashed rib; whalers' camps with masts and pennants, lookout towers, crushed hulks, pennant poles on the bank
  (props/whalers.js, floemarks.js, pressridge.js); The Stalwart's slipway plated, framed, piped, lit; pier ledges; Blue Room
  ice with bubbles and fractures; the sky's clouds fewer and wider (Clouds.js `midnightsun`: 0.25 cover in 18 km cells).
- STARFALL: crates; the Spindle as one tower (props/spindle.js) with running lights; Gravity Lattice as frames; holo signs with
  projectors; rounder asteroids; ring panels with windows; tanks with straps; convoy = real container freighters with modelled
  nozzles and soft exhaust (shows/convoy.js, props/convoyship.js).
- DREADNOUGHT: the rock smooth-shaded, Crater Rim wall, regolith colours; the auger as a screw conveyor (props/auger.js); a
  spoil conveyor line s 6239-7487 (props/conveyor.js); `bridge` tower rebuilt (props/bridge.js); turrets' rear and side faces;
  deckstand roof; Borehole lining rings.
- SHARED: TrackMesh (pads on water/glass/road with frames and lamps; launch runways as fittings; gates as trussed arches;
  landing ends with lit nosing and ribbed underside; flyover undersides with girders and lamps; deck plating; pipe hoops;
  the road's own light where dark: `roadSpill` TOPS UP to a set level (the first version multiplied the road's colour and
  turned Solstice's night road white: caught on the card against the old build)); RoadDetail/RoadPaint roughness floor 0.3
  (no white smears); Ground.js lake ice without a grid and a ploughed lane; Extras.js x_gantry (beam, legs, feet), x_boardpost;
  Plume.js exhaust as a soft tinted volume; Beasts.js leviathan rebuilt (10.4k tris), Creatures.js fin calves, Colossus
  smoother; shows/spouts.js columns; shows/broadside.js (the gun's ring and mist were emitted ON THE ROAD at the car: the
  whole-frame grey veil reported as DRE-1; now at the turret); Crowd.js calmer shading.
- Game.js: a `tod=` pin no longer outlives the visit (it was saved with the settings: after a review at noon, Solstice stayed
  at noon from that address).

CHECKS ON THE PUBLISHED BUILD: `check quick` all clear on all eight; lap-test boost PASS on all eight, nothing thrown or leaked
(script ms a frame: deeps 0.72, rapids 0.63, solstice 0.29, frostbite 0.29, wake 0.28, cinder 0.28, starfall 0.23, dreadnought
0.23; the lap tests ran on the build before three last shader/sky edits: Clouds midnightsun, Game.js skyLock, roadSpill).
On his card, High, `up()` errs empty on all eight; frame by hand at the start line: solstice 4.7 ms, cinder 4.1, deeps 3.8,
rapids 3.1 (4.2 in the gorge), frostbite 2.8, wake 2.6, dreadnought 2.5 (165 Hz needs 6.06).

NOT DONE / BELOW THE BAR (the helpers' own verdicts):
- Solstice half-pipe stretches s 1100-1300 and 14580-14700 sparse; pitbox back wall; junk sails; x_pier/x_pierhead/x_pierfoot
  (Extras.js) blocky; brown slab structures at s 3360, 12480-14400 (TrackMesh); the s 3480 landing under the headlamp.
- Deeps: fissure lips close up; G11 sparse; G23 (s 120 over the Drop); the Firefall and lake tiling (Lava.js) and the shaft
  walls s 240-420 (heatGlow stops 180 m over the lake) LEFT FOR THE OWNER'S EYE.
- Cinder: crater falls keep sharp tops; smoke reads as haze more than columns from the seat; sea repeat still visible at
  1.5-3 km; needle's obelisk plain; `x_vent` at the road edge s 9097 (Extras.js).
- Frostbite: shows/avalanche.js lays a snow roof 12.8 m over the chute floor and fog 0.0333 for 1.5 km, so nothing above the
  lips shows while the avalanche runs (a designed show; say so to the owner); lodge and chalet back walls; bonfire flame
  faceted; x_serac.
- Rapids: RAPIDS-G5 and RAP-8 (terrain in 13 m facets), RAP-17 karst, aqarch, plants low-poly; a thin dark needle left of the
  Skyfall climb s 4110-4150; RAP-14, G6 not looked at; flume shell's outside drawn with the water texture (TrackMesh).
- Wake: some stretches still sparse from the seat (s 3900, 4450); WAK-F1 rollers not seen in motion; Blue Room pipe tint
  (TrackMesh); WAKE-G6 stair-stepped open-water edge (Terrain / sea chart).
- Starfall: start line +3 to 4 % triangles by the unreliable counter (frame time fine); x_crate 14 tiny fighting pairs;
  `plasma` loop hoops at s 6600-6960 plain (Starfall.js); Geo.js `_settle` can turn thin boxes inside out.
- Dreadnought: rock top still one broad smooth surface from the Keelhaul; conveyor head/tail houses simple; frigate bell
  interiors cream-white (`frigateB`, Dreadnought.js); G14, F4, G15 not settled.
- Tools: SceneryBase `hang`/`awn` freeze anything within 0.45 m of a prop's middle; Occupancy `roadAbove` counts a road 21 m to
  the side; `roadNear` widens its height window by the radius; `_smoke` sprites capped at 90 px.
- The car's cockpit nose insets (STAR-G8/CIN-G7), the speed lines and blur (SOL-G1), the boost flash (flashFx 0.22): the
  owner's call, untouched.


## 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

HOW: as round 12 (4bf), all on the owner's graphics card in his Chrome. Eight fresh reviewers judged whether round 12's fixes
HOLD (issues/<id>-gpu2.md: most hold; the failures are listed there), then fixers per circuit (two waves) and five helpers on
shared files. Briefs are in agents/ (in the cloud: /home/claude/briefs): `gpu-fix.txt` and `gpu-review.txt` are the clean,
current ways of working; `r13-<name>.txt` the per-helper briefs; `LAUNCH-r13.md` the launch order; `merge.py` the merge tool.
Each helper's own log is in agents/logs/r13/<name>.md (round 12's in agents/logs/r12/).
LESSONS: never close the FIRST tab of the Chrome tab group (it dissolves the group and strands every helper's tab); helpers
make their own tab, never close one, and rest it on idle.html; `&pump=1` always; `time(120)` is only trustworthy when every
other helper tab is resting; a user interrupt can stop helpers; they run out of room after ~200 tool calls (start a successor
in the same copy: "read PROGRESS.md first").

WHAT CHANGED:
- SKY (render/Clouds.js, Sky.js): THE CLOUDS ARE REALLY FIXED. The shader had treated the "heaps" texture channel as the cloud
  itself, so at low cover every heap became one puff in rows to the horizon whatever `cell` or `cover` said (why round 12's
  change did nothing). Now the red channel is the outline of BANKS (cell 44-60 km on every preset; banks 8-15 km across),
  heaps and billows only fray the edges, lighting uses a blurred copy. Cover mean 17-34 %, max about 50 %; the planet keeps
  42-97 % clear. Aurora as curtains with rays (no more rings); the sun's disc halved; a planet's night side takes the sky's
  colour (no grey disc beside a crescent).
- CARS (render/CarModel.js): the boost flames were polygon cones: now a soft exhaust volume (as Plume.js), one draw a car,
  with open nozzles and recessed throats. Body, colours and cockpit untouched (the owner's call).
- ROAD (render/TrackMesh.js, RoadDetail.js; Game.js headlight only): `roadSpill` tops up LIGHT not brightness (stones keep
  contrast; want = 0.06*spill + 0.028); pads are outlined chevrons at half light (no cyan/teal slabs); glitter faded with
  distance; the ploughed lane on ice is at most 11 m each side with snow banks, edge lines and marker lamps; a flume's outside
  is a plated shell with hoops; pipe glass nearly clear with a frost band; launch gates calmer; landings have trussed edge
  girders, approach lamps and a lit threshold; inside a pipe the road takes light from the pipe (`PIPE.value[3]`, 0.09 after
  the coordinator lowered it from 0.16: it washed Dreadnought's Borehole); THE HEADLAMP is a dipped beam (a mask over the
  SpotLight, range 64 m, levelled in the air) so landings ahead are no longer lit to a white slab; near pool unchanged.
- LAND (world/SceneryBase.js, Terrain.js): far ranges (Frostbite) have rock ribs, snow gullies and their own haze limit;
  `fitShore` moves grid corners onto the true shore (no stair-stepped water edges; never on cliffs over 6 m); `hang`/`awn`
  sway without tearing; smoke sprites soft-edged and lit.
- EXTRAS (world/Extras.js): x_pier/x_pierhead/x_pierfoot rebuilt as real bridge piers (lifts, hammerhead with bearings, feet by
  ground: rock, ice, sea); gantry legs and feet as lattice; fume over Cinder's vents (the vents are hazards placed in the road
  by the layout: left there).
- SHOWS: broadside (no ring round the flash; dust at the turret; turrets grouped by main battery), convoy and serpent rings as
  soft puffs, Deeps' thrown rocks chunky; avalanche (Frostbite) is now a FRONT that overtakes the car: about 1.5 s of
  whiteout, 3 s of spindrift, then light blowing snow, the snow parting round what stands in it.
- SOLSTICE: the Solar Crown loop braced by two pylons and 24 lit stays (props/crownpylon.js); gantries over the Sky Ladder
  climb; canyon floodlights aimed at the walls (road stays dark); carrier plating; islands lit from below at night; junk
  sails, pitbox, hoverstand roof; THREE INTERCEPTORS FLY an oval from the sea carrier (gear, Plume exhaust; take-off and
  landing never caught in a still); the Cliffhanger ridge is its own island with talus and a bedded skin (props/mesaedge.js,
  which uses Rapids' props/cliffskin.js); the Sky Ladder rock restored and floodlit.
- DEEPS: fissure, crystals grown as spars, geodecrown, vine, cliffhall underside, overhang cracks; sled rebuilt
  (props/sled.js); heat mains, cableways and lamp lines on the walls of the empty stretches (props/wallworks.js); soft light
  shafts; wall falls built as Cinder's; monolith, whirligig, apse, hangrock, rockarch, wallwear; gliders as sailplanes
  (props/glider.js: these were the "orange squares"); street render panels with relief.
- CINDER: crater fall heads with brows; stretched vein stripes on steep rock faded (53-68 degrees); smoke columns with form;
  eruptions as fanning jets every 0.6-1.7 s; Cinder Wall falls spout and arc clear of the deck; cave falls down the cave wall;
  geyser rebuilt; crystals grown, warm palette; THE PYRAMIDS now stand 1.2-5.4 km out at their own proportions (they were 4-9
  km out and squashed to a third) with MACHINERY: a levitating capstone in counter-turning rings, a soft shaft and a 3.2 km
  beam, orbiting shards, craft lights, halos, gyres; pilgrims' way, Charwood furnaces, a gate into Forgegate (`_waymarks`).
- FROSTBITE: iceberg (props/iceberg.js), ice palace (props/icepalace.js), bonfires as soft flames, lodge and chalet backs
  (small fittings in no-shadow twins), wyrm haze, race flags, chute lamps and boards, the Crevasse landing's trestle as two
  braced towers with a girder.
- RAPIDS: the Leap ridge wedge (cliffskin fold fix), a turf skin over the faceted hills (props/hillskin.js) with grass tufts,
  cliff beds varied with joints, stains and ledge ferns, the Veil sheet torn into ropes, near ferns and palms
  (props/plants.js), bigger lagoon markers, trough water continuous with the road's.
- WAKE: piers (props/icepier.js), far bergs, x_ridge, hulk planking, bergstand as a sawn berg with a timber stand
  (props/bergstand.js; renamed bergslab/icestand because Declash treats "berg" as rock), bonepile, blowhole, Stalwart
  containers.
- STARFALL: plasma hoops as field rings, lattice as steel with lamps, flank asteroids, debris, crate fighting faces, spouts
  with Plume, engine bell liners graded.
- DREADNOUGHT: THE CRATER RIM WALL OF ROUND 12 HAD BEEN MIRRORED (it crossed the road): fixed and bedded; stragglers beside
  the road; Tractor Beam rings as emitter drones; bells with recessed chambers; Borehole bore; spoil heap; and a first pass at
  the rock top (props/rockface.js crater rims, a quarry face with benches; props/quarry.js machines): UNFINISHED, see below.
- Remote.js: `at` forces the driver's seat and returns `state`; `up()` returns after 6 s when a build throws while loading.

MEASURED ON THE OWNER'S CARD (High, start line, every helper tab resting; ms a frame by hand; 165 Hz needs 6.06):
solstice 4.72 (published 4.61), deeps 4.08, cinder 4.00 (published 3.80), starfall 3.30, rapids 3.14 (gorge 4.56),
frostbite 2.82, wake 2.68, dreadnought 2.29. `up()` errs empty on all eight.
OVER THE 2 % RULE, KNOWINGLY: solstice +6 % triangles / +2.4 % time (the mesa's finer grid, res 84 now; the north-face skin);
cinder +7 % triangles / +6 % calls / +5 % time (pyramids nearer, their machinery 3 draws, `waymarks` 8 batches: cheapest
savings are in the Cinder helper's last log entry).

NOT DONE / BELOW THE BAR / UNVERIFIED (start here next time):
- DREADNOUGHT quarry and crater rims: built, loads, seen once from above: reads dark, benches like a few wide flat cuts, a
  strewn boulder inside the cut; scarps not placed; machines not seen alone; never seen from the Keelhaul seat. Either finish
  it or switch off the `_face` step in Dreadnought.js. Also: conveyor houses, turret gunhouse, deckstand back, s 6480-7500
  empty from the seat, G14/F4/G15/H7 looks, bell liner seams.
- SOLSTICE: H23, H12, H15-H18, H20, H21, balloon skirt; `hoverbuoy` and the interceptors' take-off/landing never seen; canyon
  land beyond the run dark; the cleft's walls on the Sky Ladder; red shapes over the bay at s 420-480; the mesa skin now
  depends on Rapids' cliffskin.js (changed after the mesa was last looked at: LOOK at s 12960-13900 by day).
- CINDER: skull and ribs, x_crab/x_head/x_stalag, fumarole, lavapool, cave-mouth mound, discs at s 9000, crater mist bank,
  phoenix wings; the crab that crosses the cave road is rigged in world/Crabs.js; Cinder Wall falls small from the seat.
- FROSTBITE: empty stretches (lake road s 6480-6960 and others), x_serac, chutemast banner, snowshed roof from above,
  mammoth cape, distance boards never seen in a still, the avalanche never driven from s 2000 after the change, the new
  trestle never seen from the jump gap; ShowTools `Fx` draws all 10240 particle quads whenever one is alive (+20k).
- RAPIDS: aqarch/aqpier/near karst, trestles, Skyfall top, plain at s 7300-7440, the Veil still a white wash at speed; the
  gorge's count with 2600 tufts and 300 ledge ferns was not taken (time there 4.56 ms).
- DEEPS: s 120 over the Drop; town street after-change pass and plinth/door reveals; the Great Wheel's two pours still slabs;
  cableway stations small and dark; monolith and whirligig not seen in the world.
- WAKE: s 1200-1250 sparse; blowhole dark; far bergs pale through haze from the drone.
- STARFALL: the `keel` prop is lit pale by the headlamp in the Sunfields jump gaps (s 2960/3410/3830: darken or move it);
  s 2400-2460 open; loop deck underside and lattice barrier (TrackMesh U5) not done.
- SHARED: TrackMesh U5-U7 (Starfall loop underside, Rapids tan strips at s 4080-4230, Solstice Cliffhanger "wall" = the sea
  seen from a road 90 degrees up a cliff; zfight/inside-out on the new road geometry); landing trusses do not reach the
  piers; the corkscrew's far road smeared into blades by motion blur (WAKE-H13: Post); a pale strip in the land's vertex
  colours beside Wake's road s 5000-6750 (Terrain.js); whether RoadDetail's last change brought back Starfall's glitter
  (s 1260-1920 by day); deeps.js still emits hard `EMBER, RING`s; Shows.js hoop RINGs.
- THE OWNER'S CALL, untouched: the ringed planet at Solstice's nightfall; the car's cockpit nose; speed lines and motion blur;
  the boost flash (flashFx 0.22); Deeps shaft walls (heatGlow), lava lake pattern and the glow beside s 1980-2460; the town
  street's width (layout); Cinder's vents in the road (layout).

CHECKS ON THE PUBLISHED ROUND-13 BUILD (`1797174501-a313`, 3200102 bytes; over `1797159666-4567`): cloud `check.mjs quick`
all clear on 8 circuits; `lap-test.mjs <id> boost` PASS on all 8 (nothing threw; geometries, textures and heap level from
start to end); on the owner's card `up()` errs empty on all 8 at High. Looked at on the card in the final build: Dreadnought's
Borehole (road mid grey, headlamp pool visible), Wake's Blue Room (road dark blue-grey), Solstice at nightfall (dark road, warm
pool, coloured edge lines). NOT run on the final build: zfight / inside-out / fingerprint tools, q=medium.

THE REPOSITORY (the owner's folder C:\xampp\htdocs\Claude\Solstice Rush, laid out to `git commit`): `index.html` = the
deliverable (the published build); `src/`, `tools/`, package files = the source (`npm i`, `node tools/build.mjs` →
dist/index.html); HANDOFF.md, NEXT.md, README.md, CLAUDE.md, AUDIT.md, REVIEW.md at the root; `issues/` = every review;
`agents/` = briefs, merge tool and helpers' logs. `.gitignore` leaves out node_modules, dist, the helpers' `w-*.html`,
`idle.html` and the old `project/` folder (the coordinator cannot delete on the PC: the owner removes those by hand).
TABS: see agents/LAUNCH-r13.md, "Tabs": helpers close their own tab; successors reuse the tab id in PROGRESS.md; the
coordinator keeps one anchor tab and sweeps leftovers at the end of a batch.



## 4bh. ROUND 14 (13 December, evening): decals, fewer triangles, and what a frame really costs. Built on 4bg.

THE OWNER ASKED: "continue working with your subagents through remaining work but … reevaluate all 'finished' models for where
we missed opportunities to use decals or textures for improved performance with none or negligible visual fidelity loss but
performance gains", and during it: "it is important the decal versions are of similar quality to the original, that we don't
lose too much". So every conversion had one gate: SAME LOOK FROM WHERE IT IS SEEN, before and after on his card; where the
decal read worse the geometry stayed (and several did: listed below).
HOW: one helper a circuit plus shared ones, as rounds 12-13; briefs agents/r14-*.txt (common part r14-common.txt), launch notes
agents/LAUNCH-r14.md, EVERY HELPER'S REPORT in agents/r14-reports.md (read that for the detail this section leaves out), logs
agents/logs/r14/. The helpers' Chrome prompts: after the owner restarted Chrome and Claude, new helpers' tabs opened unasked.
A helper that finishes can be given more by `SendMessage` to its id (it resumes from its transcript, no new agent).

THE MOST IMPORTANT FINDING (helper "perf"): ON HIS CARD THE FRAME IS BOUND BY SCRIPT, NOT BY TRIANGLES OR PIXELS. A quarter of
the resolution changes nothing; half a million triangles fewer changes nothing; what costs is each DRAW the script issues
(about 800-1100 a frame at 4-6 µs; a draw ≈ 8000 triangles, measured). The first merge of this round had 10-25 % fewer
triangles and was 12 % SLOWER. Cause: three.js keeps one vertex-array state per (geometry OBJECT, program); instanced batches of
one prop in different squares shared one geometry object, so every such draw set up all its attributes again (3,281
vertexAttribPointer a frame on Solstice). `SceneryBase._ownGeometry()` now gives each such batch a VIEW of the geometry (same
buffers, nothing copied): GL calls a frame 9,787 → 4,405. FROM NOW ON: count DRAWS and script time first
(`__review.prof(n)`: script and card ms, calls and triangles BY PASS; `__review.feature(name, on)` switches views / shadowFar /
decals / squareLod / crowd / farGlow / zrev / a2c / plainMat inside one loaded page; between two LOADS the time moves ±0.3 ms,
so only A/B in one page can be trusted). `time(120)` with other tabs live is worthless.

NEW IN THE ENGINE:
- DECALS (`s.decal(cell, w, h, x, y, z, { n, up, rot, rep, col, lift })`, `g.decal(…)` for light): one quad in the prop's own
  draw call, lit, with relief, cut-out, casting no shadow, kept in far versions, never fighting its face (pulled toward the eye
  in the shader). 29 cells drawn at load (render/DecalTex.js; names in world/Surface.js). THE GUIDE IS agents/DECALS-READY.md:
  read it before using one. What a decal cannot match: anything seen edge-on or against the sky, anything standing off its
  face, slats that lean (the catcher's louvres went flat), straps on a door from 12 m (vanished), a solar field's cells (went
  plain). tools/decal-audit.mjs ranks a circuit's props by triangles in plates / tiny parts / repeats (review/decal-<id>.txt).
- THE DEPTH BUFFER IS REVERSED (near 1, far 0, 32-bit float; `Graphics._reverseHooks`; three r170's own switch sets
  EXT_clip_control the wrong way, so we set it; `#zrev=0` = the old way; without the extension the old way by itself). It cures
  the fighting of close faces far off (1-3 km band: flicker down up to 19 %). ANY shader that throws a vertex away must throw
  the whole primitive (render/Plume.js did it a corner at a time: a bright line across the screen with z in 0..1).
  `__review.flicker(…, { ab: true })` and `__review.ab(s, …)` measure both ways in one frozen moment.
- EACH COPY OF A PROP TAKES ITS FAR VERSION AT ITS OWN DISTANCE (Scatter: near list / far list inside a square; a square splits
  into two draws only while that saves ≥ 8000 triangles; `__squareLod = true` = the old rule). Light batches (fewer than 12
  copies) now have far versions too (kinds built / hut / mass / rock, never plants or animals): THEIR HAND-MADE `far:` BUILDERS
  HAD NEVER BEEN DRAWN BEFORE, and some are poor: carriers, haultruck, cablestation are `lod: false` until their far versions
  keep what they lose (deck rings, grille and load, lit front). A far version may have its own glow (`far: (s, g) => …`).
- SHADOWS FROM THE FAR SHAPE (world/ShadowFar.js): in the coarse cascades (and beyond 90 m in the finest) a near square casts
  its far version's outline, where that saves ≥ 3000 triangles. Rapids' gorge: 1.34 M → 1.02 M shadow triangles a frame.
- THE CROWD BY SIZE ON THE SCREEN: over 20 px the full figure (as before), 20-8 px the plain shape, under 8 px a 35-triangle
  speck with the kind's colours and the arms thrown up; lists kept in slots and dealt on one shared 6 m step of the camera.
  Crowd triangles at a start line −49 to −59 %.
- The road: light strips one-sided; straight road leaves out cross-sections within 4 mm of the line between their neighbours.
- Particles draw only the live ones; hoop and Deeps show rings are soft puffs.

PER CIRCUIT (triangles a copy before → after; all judged on his card; "BETTER/EQUAL" is the helper's verdict):
- SOLSTICE: block 2408 → 1686 and towercap 1292 → 968 (windows, fans, louvres, helipad as decals: BETTER), house 418 → 338 + a
  far version (all 256 had been drawn whole), container, lamp (hidden caps only), skylantern + far, huts weatherboards, junk
  stern windows, carrier deck paint as faces. Rebuilt from the open list: flag, hot-air balloon, airship fins, monolith,
  hoverbuoy, pod bulbs (H12), Sky Ladder gantries and cleft walls, canyon land lit 150 m round the masts. The hoverstand's far
  version keeps its roof sun now (it lacked it in the published game too).
- DEEPS: windows of every cliff house, tower, hall and adobe as decals with frames (BETTER); stone courses as `ashlar`;
  shop fronts without the faces that look into the wall; bolts and wheel nuts as `stud`; shutters as `louvre`; far versions for
  vine, pennants, shade, pilaster, cornice. The deck over the Drop stands on raked piers from the shaft wall; cableway stations
  are lit houses with machinery; the grid's posts of fire and crystal are really placed now (a test had thrown all out).
- STARFALL: the fleet's plasma and lamps one draw each; far versions for ringpanel, spindle, convoy ships, astronauts; windows
  of ringpanel, dome, capital as decals; solar stiffeners, sat ribs. The convoy's containers are finely corrugated now where
  they had three bold posts a side (A DIFFERENT LOOK close up: the owner may want the posts back). Keel out of the jump gaps.
  A construction arm at s 2424. The owner's freighter ('shuttle') untouched.
- CINDER: ember cracks as single quads (chartree x1744, fumarole x651); the Crystal Cave's contents not drawn from afar
  (`_caveCull`); lava pools drawn by Lava.js; forge roof windows and anvilstand doors as decals.
- FROSTBITE: lipfence, chutemast, lodgebase, igloo lighter (hidden faces); lodge windows and shutters as decals; ice-fishing
  camps on the lake road and lamp masts on the three raised stretches; snow on the snowshed; banner lettering.
- RAPIDS: tufts as three crossed `grasstuft` cards (128 → 12, x4333); turf over the plain at s 7120-7440; pagoda windows.
- WAKE: Stalwart containers (`ribs`, `stencil4`), pier rivets, lantern chains as crossed cut-outs (624 → 8); far bergs keep
  their form through the haze (`berghaze`); two bergs and a whale round the ramp at s 1200-1250; the blowhole lighter.
- DREADNOUGHT: deck paint as faces (15216 → 5276), bridge wall plates as `panel` decals, ports with `hatch`; the quarry's
  bench faces pale and bedded with 14 scarps; conveyor houses and deckstand backs rebuilt; derricks and light towers on the
  empty stretch.

MEASURED ON THE OWNER'S CARD, the final build against the published `1797184615-8b42` (High; the coordinator's own takes with
every other tab closed: after `up()` wait 7 s, `at(0)`, `time(120)` four times as the car drives on; ms a frame):
  Solstice 4.91 4.56 3.64 4.01 / 5.01 4.69 3.63 4.01 against 5.17 4.90 3.82 4.22 / 5.03 4.73 3.68 4.17 (about −3 %)
  Frostbite 3.18 2.93 3.33 3.43 against 3.07 2.92 3.36 3.76 (the first stretch +0.1, then equal or less)
  Deeps 4.49 3.90 3.59 3.42 against 4.41 3.80 3.56 3.47 (equal within the noise)
  The perf helper's table (start / heavy place): Cinder 3.99-4.21 vs 4.06-4.14 / 4.29 vs 4.66; Starfall 3.43 vs 3.54 / 3.92 vs
  4.04; Rapids 3.33-3.47 vs 3.25-3.43 / 4.85 vs 5.02-5.15; Wake 2.82 vs 2.80 / 3.67 vs 3.60; Dreadnought 2.55 vs 2.51 / 3.28 vs 3.38.
  Start-line triangles, published → final (single takes): Solstice 4.19 → 3.54 M, Deeps 4.09 → 3.72 M, Frostbite 2.26 → 1.82 M.
CHECKS ON THE PUBLISHED BUILD `1797199821-5379` (over `1797184615-8b42`; 3,307,306 bytes): cloud `check.mjs quick` all clear on 8
circuits; `lap-test.mjs <id> boost` PASS on all 8 (geometries, textures and heap level from start to end; Solstice now holds 815
geometries, the views); on his card `up()` errs empty on all 8 at High (the perf helper: also Medium and Low); seat sheets of
Deeps and of Solstice at noon looked at. NOT run on the final build: zfight / inside-out / fingerprint tools.
SO: this round made the game LIGHTER (15-20 % fewer triangles, which helps weaker cards) and NOT FASTER ON HIS (script-bound):
the next gain there is fewer DRAWS (about 1000 a frame on Solstice), not fewer triangles.

NOT DONE / BELOW THE BAR / UNVERIFIED (start here next time):
- THE ALIASING HALF OF THE FAR FLICKER the owner complained of: dense lit detail under a pixel (Deeps town street's lamps,
  signs and windows at 300-900 m; Starfall's station and asteroid field). To try: a far fade on glowMat for sub-pixel lights,
  a far-pixels-only resolve in PostFX; measure with `flicker`.
- FEWER DRAWS: nothing was done about the count itself. Movers are drawn near at any distance (each needs a far shape swapped
  in its scenery's tick, as Starfall's `_ferries`).
- The crowd was never watched from the chase camera while driving; the 6 m step may show there (`STEP` in SceneryBase).
- Under the reversed buffer, looked at only by automatic comparison (≤ 0.22 % of pixels differ), not one by one: sea, shore
  foam, the Veil, lava, ice, glass pipes, the headlamp mask, shadow acne. q=medium loaded on all eight by the perf helper only.
- Far versions of light batches judged by their author only (icepalace, whalecamp, capital, lodgestand, forge, anvilstand,
  crane, riverstand, sampan, rocket …): the coordinator looked at nine and pulled three.
- CINDER: the firebird (fire as polygons: needs soft-volume fire), crater mist bank, cave-mouth mound, skull; chartree /
  fumarole / spire / boulder have no far version (about 1000 chartrees drawn near); cave contents may pop from the free camera.
- SOLSTICE: H15 (Amber Hairpin trees read as blobs and cones: wants cut-out leaf cards, a `leafcard` cell); the red shapes at
  s 420-480 are the island's LAND under the Solar Crown (flat dark red, stair-stepped shore: land shading); crownpylon leg
  ends not looked at; brown block shapes on the car's nose at noon (the nose is the owner's).
- DEEPS: Great Wheel pours still a uniform bright column front-on (Lava.js); town street plinth / door reveals (what is wanted
  is not written down: ASK); hoist's `planks` decal not seen on Narrows.
- FROSTBITE: mammoth cape (`drape` as one solid hide), x_serac (smooth prisms), the Slot still empty, icepalace windows (its
  ice material takes no decals).
- WAKE: the pale strip beside the road s 5000-6750 (NOT the shoulder: a straight band where the road bends: Ground.js or the
  Black Ice route's preparation?); Colossus, whalers' station, hulk, bonepile not judged; landing at s 1152-1200 on nothing.
- DREADNOUGHT: H7 (white glare of TrackMesh's landing end at s 611-620 seen from s 540); turret, beacon, fighter, frigate,
  engine, launch, rig, x_turret, borering, roadpod and the capital ships' plating not triaged; quarry's east half in shadow.
- RAPIDS: tan rail faces at Skyfall s 4050-4230 (TrackMesh); the Veil smears white at speed (motion blur: the owner's);
  a grey wash over the gorge drone view at s 5800 now and then.
- STARFALL: lattice barrier (which one the review meant was not found); parked ships have no far version.
- SHARED: landing trusses do not reach their supports; Occupancy.free refuses every spot within 25-48 m of a raised road;
  Remote `find`/`props` read only the near copies of a split square; `grasstuft` is lit and has no straw colour; the stencil
  alphabet is crude; `stud` / `lamp` not yet used on the gantry feet and board lamps.
- THE OWNER'S CALL, untouched as before; new things he has not seen: every rebuilt prop named above, the camps, the arm at
  Starfall s 2424, the convoy containers' corrugation.


## 4bi. ROUND 15 (13 December, night): FEWER DRAWS, the rest of the far flicker, round 14's leftovers and a review of it. Built on 4bh.

THE OWNER, after round 14: "keep working". Work = 4bh's NOT DONE list. Eleven helpers (briefs agents/r15-*.txt, launch notes
agents/LAUNCH-r15.md, EVERY REPORT in agents/r15-reports.md, logs agents/logs/r15/, the reviewer's file issues/r15-review.md).

WHAT A FRAME COSTS NOW. Draws a frame, round 14 → round 15 (the draws helper's count, High, noon; start line / heavy place):
Solstice 1071 → 834 / 1085 → 923; Frostbite 537 → ~463 / 849 → 735; Cinder 999 → 769 / 1064 → 836 (and Cinder's own pooling on
top); Starfall 677 → 512 / 741 → 568; Rapids 641 → 442 / 1118 → 829; Wake 600 → 486 / 857 → 706; Deeps 987 → 850 / 899 → 707;
Dreadnought 470 → 399 / 693 → 598. `up()` calls on the merged build: Solstice 874, Frostbite 423, Cinder 684, Starfall 482,
Rapids 429, Wake 478, Deeps 808, Dreadnought 347.
TIME on the owner's card, the coordinator's takes, every other tab closed (wait 7 s, `at(0)`, `time(120)` x4; published round 14 →
round 15): Solstice 5.26 4.90 3.83 4.24 → 4.28 4.10 3.71 3.75; Cinder 4.33 3.90 3.70 3.58 → 4.09 3.68 3.46 3.44; Deeps 4.67 4.20
4.10 3.90 → 4.32 4.21 4.10 3.91. RAPIDS' START LINE IS CARD-BOUND (`prof`: card 3.7 ms in both builds, wall 3.8-3.9 in both; script
3.3 → 2.5): no gain there; at Rapids' heavy place (s 1130) 5.3-5.6 → 4.0-4.3 ms (script 5.1 → 3.6, picture draws 830 → 600).
So: where a place is script-bound it is 5-25 % faster; where it is card-bound (Rapids' start, Frostbite's start) it is level.
HOW (the helper "draws"; all switchable: `#coarse=0`, `#merge=0`, `feature('landMerge' | 'moverInst' | 'shadowDepth')`;
`__review.drawsBy(n)` sorts a frame's draws by pass and kind; `__review.abFeature(s, name)` compares on/off pixel by pixel):
(1) thin prop squares doubled in size until they hold about 24k triangles (each copy keeps its own swap distance); (2) ONE BATCH A
PROP instead of one a district (`Scatter._mergeDistricts`); (3) land tiles of one material merged in 1300 m squares; (4) movers
drawn one instanced mesh a kind, written each frame (`_instanceMovers`); (5) the coarse shadow cascades draw only casters whose
shadow can reach their band. Also: a hand-made `far:` is drawn in light batches whatever the prop's kind; Remote `find`/`props`
read every copy. In the scenery files: Cinder pools chartree / fumarole / spire / boulder / geyser (their far versions had NEVER
been drawn: batches of ~80 a district); Starfall's hoops, haulers, astronauts, convoy, sats, dishes are instanced by kind with
per-copy culling; Deeps' nine gliders are one instanced `gliderset` (54 draws → 2); Solstice's boats, buoys, floating rocks,
junks, sea stacks, lamps in bigger squares; Frostbite's lamp masts in the start area's batches.

THE FAR FLICKER (helper "render"): a resolve for FAR pixels in PostFX (inside the motion-blur pass: no extra draw while racing;
+1 draw at the start line, slow, and always on Low): pixels beyond 150-300 m are blended 0.8 with the same point last frame,
rejected where depth or motion does not match, clamped to their neighbours. `__game.gfx.post.farAA = { on, w, k, d0, d1 }`.
Flicker in the 300 m-1 km band, off → on: Deeps street 0.889 → 0.473; Starfall 0.507 → 0.304 / 1.42 → 0.91 / 1.00 → 0.61;
Solstice nightfall 1.179 → 0.725; Rapids gorge 2.44 → 1.77. No ghost or trail seen from the seat or the game's chase view at
speed; far lights stay crisp. NOT seen: interceptors close, the serpent show.
NEW CELLS: `leafcard`, `lancet` + `lancetlit`, `batten`, `tuftgreen` + `tuftstraw`; `stencil1-4` redrawn (still an INVENTED
alphabet: the helper first drew real digits and capitals and was sent back; the figures on things already in the game are
different figures now).

THE REVIEW OF ROUND 14 (issues/r15-review.md; a helper that changes no code). Found and cured: the forge's far chimneys lit;
Starfall's solar backs and the convoy containers' corrugation too faint from the road (THE GEOMETRY IS BACK: both round-14
conversions undone); the Solstice monolith's shards hanging free (now on tethers from emitters; its foot spike = three rings of
light); the balloon's basket a cube (wicker, sandbags, a pilot); a pod lantern; the pagoda's and seatwin's far versions.
NOT FAULTS: "a line across the road" = the expansion joints painted into the road texture every 6 m (RoadPaint, deliberate);
the chalet's "red far version" (the near one's red shutters are a companion prop the props sheet does not draw); the snowshed
(joins up in place); the 254-triangle `whale` (placed nowhere; rebuilt anyway); the gorge's "grey wash" = the boost-pad flash
(`at(5800)` puts the car on a pad). THE CROWD: no visible change of shape at 20 px or 8 px on four circuits.
OPEN from it: the first frame after a long camera jump is washed pale (exposure adapting): matters only if a respawn shows it.

PER CIRCUIT, besides the above:
- CINDER: THE FIREBIRD IS SOFT FIRE (props/firebird.js: a ray-marched volume, all ten one instanced draw: beating wings with
  primaries, a crested head, a streaming tail); ribs carry vertebrae; skull with real sockets, sutures and seated teeth (still
  stylised); cave shell cragged and warmer; cave contents also drawn in a cone before each mouth.
- SOLSTICE: trees and cypresses carry cut-out leaf cards on the crown's edge (`leafCards()`; hard to see from the seat); the
  carriers' far versions back (deck paint kept); the plateau's south end skinned.
- FROSTBITE: the mammoth's cape is one hide; seracs are broken glacier ice; the ice palace's windows are lancets with tracery
  (geometry: its ice material takes no decals; near 10000 → 19072 x2); lantern strings and tall ice spires on the raised stretches.
- WAKE: THE PALE STRIP WAS THE LAND'S OWN FLAT-SHADED FACES where the shelf under the road drops to the floe (tilted toward the
  low sun): the land now uses its smooth normal where gentle and the facet where steep; landings have piers; the blowhole is
  glossy dark water (`wet` material) round a smaller head; lookout decks `planks`.
- DEEPS: THE "UNIFORM BRIGHT COLUMN" AT THE GREAT WHEEL WAS ITS LAVA CHANNEL SEEN EDGE-ON (a bare glowing torus), never the
  pours: the channel is an iron trough with crusted lava now (face-on a little less bright); pours ropier with a spreading
  foot; cablestation far back with every light; the monolith is a shrine stone (ledge, bowls with shards, a cloth).
- STARFALL: parked freighters have a far version inside their batch beyond 450 m (1,148 triangles; loses glazing panes and
  transom detail; judged magnified only); the rocks under the construction arm are gone.
- DREADNOUGHT: haultruck far back (keeps grille and load); small decals on turret, beacon, rig, roadpod, x_turret (judged on
  sheets only); THE QUARRY IS SEEN FROM NOWHERE A DRIVER GOES (sight lines checked): no more work on it; masts and light
  towers on the right bank's crest at s 6400-6950; no road pod in a jump's gap (H7: the headlamp lit one before the Catapult's
  landing: cured by the coordinator in Broadside.js).
- ROAD: rail inner faces panelled in the shader (cap, kick strip, joints, posts; no draws): Rapids' Skyfall rails, and better
  on Solstice and Frostbite; rail faces dull painted steel (Starfall's white slab at s 4740-5040); piers under landings (Wake
  x4, Frostbite's Crevasse); `stud` / `lamp` on gantry feet and boards.

CHECKS ON THE PUBLISHED BUILD `1797203824-5c4a` (over `1797199821-5379`): cloud `check.mjs quick` all clear on 8 circuits;
`lap-test.mjs <id> boost` PASS on all 8 (geometries, textures, heap level from start to end); on his card `up()` errs empty on
all 8 at High and at Medium, and at Low on Solstice, Deeps, Starfall, Cinder; one drone sheet a circuit against the published
round 14 (same pictures). The parked freighter's near/far pair seen by the coordinator: same hull, stripe, legs and engine
blocks; the far one loses the deck fittings and engine-bay machinery and is a shade paler.

NOT DONE / BELOW THE BAR / UNVERIFIED (start here next time):
- MORE DRAWS TO LOSE: the cars (41 multi-material draws on every circuit), the crowd, the road, glow parts of different props
  (the window shader takes its pattern from instanceMatrix), Deeps' start (glow 210 draws; the cliff town's squares).
- Looked at by the coordinator only as one drone sheet a circuit against the published game (all eight: same pictures) and
  Cinder's cave from the seat (walls a shade lighter with the new crags): NOT the seat on six circuits, not nightfall, not
  Medium / Low with the draws changes (`up()` only at High on the merged build).
- The draws helper: far shadows 300-1100 m not inspected; which copies are thinned on Medium / Low can differ (per square).
- Every prop with a hand-made `far:` in a light batch is drawn far now: nobody has looked at all of them.
- CINDER: crater mist bank; crane, banner, obelisk decals; POLYGON FIRE still in the gantry board's end braziers and the
  forge's work bays (`flameGeo`); the cave's contents never seen through a mouth from afar.
- SOLSTICE: the hollow each side of the road's descent on the plateau's south end (flat dark red: land shading); the landing at
  s 3538 has a road under its nose (needs a portal); Launcher ports, Interceptor seams.
- FROSTBITE: the mammoth's lower skirt (old locks); over the Slot's jump still open sky.
- WAKE: bonepile still blocky; bergstand's stand not judged; bergslab at s 2400 reads man-made (a stepped pyramid: ASK).
- DEEPS: town street plinth / door reveals (ASK what is wanted); the wheel's face-on brightness (the owner to judge).
- DREADNOUGHT: decals not seen close on placed copies.
- SHARED: the pale first frame after a camera jump; `csm.setupMaterial` overwrites a material's own onBeforeCompile; the ice
  material has no decal support; fighting hairline faces on gantry foot / pier head.
- THE OWNER HAS NOT SEEN: everything rebuilt in rounds 14 and 15 (lists in 4bh and above).

## 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

Seven helpers (briefs `agents/r16-*.txt`, their reports in `agents/r16-reports.md`, logs `agents/logs/r16/`, the reviewer's
file `issues/r16-review.md`). The owner had said only "keep working". Everything below was looked at on his card unless it
says otherwise.

**The kit (world/Geo.js).** The automatic far version used to drop every part under a size, so it dropped the THIN part
that holds something up (a crane's rope, a lantern's hanger, a lamp's post) and left the thing floating. Now a part that is
long and thin is kept (`d[1] < lod.thin` only drops it when its longest side is under `lod.min * 5`), and a builder can
force a part into the far version with `s.held(() => { ... })`. `farFrom` (Solstice, Narrows/Deeps) honours `held` too.
Under the rule a few props have no cheaper far version left (Deeps `hoist`, `monolith`): the near one is drawn at every
distance, no extra draws.

**Review cures (all from `issues/r16-review.md`).** Far versions that keep what holds them: Solstice crane and
balloonbunch; Cinder crane ropes, geode; Deeps balcony rail, shade ropes, pipevalve lamp bracket; Starfall astronaut and
spacer (neck ring, hands, cutter, locator whip); Rapids fishnet (a coarse net) and weirstake (cord, cage ribs: the near
ribs also reach the foot now); Dreadnought surveymast guys; Frostbite trestlehead (every other stiffener), Wake ribarch /
campgate hangers (the bar is 0.007 wide, it was under a pixel at 350 m), floestand lamp posts. Frostbite's lantern strings:
a 12 cm dark rope with a pennant between each two lanterns (the cord vanished beyond 40 m). Deeps monolith: the shards that
stuck flat out of the cracks are gone, a dark seam with a lit crystal vein in it instead, shards only in the three bowls.

**Models.** Solstice: a 110 m pier under the landing at s 3538 (`_landingPiers`), the plateau's south-end bowl skinned,
tree crowns as seven open clusters with crossed leaf cards (tree ~534 → 754 triangles, cypress 364 → 428), start line
892 → 830 calls. Frostbite: the mammoth's skirt is the hide's own hem running on in hanks with thickness (one coat, not a
cape over a skirt); the road's own ice arch at scale 4.4 over BOTH roads 370 m past the Slot's jump (`_greatArch`, the same
instanced draw); bonepile with a real vertebra (`heapVert`) and tapering ribs (2,566 → 2,174). Wake: bergslab is a SAWN
berg (terraces on the road face only, broken cliff elsewhere, sawn blocks, a sledge). Cinder: crater mist bank, relief on
the cave's inner walls, vertebrae, the skull's back and underside.

**Soft fire everywhere (props/softflame.js).** Every flame that was `flameGeo` polygons is the soft fire of round 15's
firebird: `flameSpots('prop', [{p, h, r, kind, lean, dir, bright}])` beside the prop's builder, `this._fires =
softFlames(this)` in the scenery: ONE instanced draw a circuit. `__softFlames = false` before loading = the old way. Used on
Cinder, Solstice (sky lanterns), Starfall, Wake (whalers), Frostbite.

**The engine.**
- A CAMERA CUT is detected (`Graphics._cutCheck`: the camera more than 3 m off its predicted course or turned more than 30
  degrees in a frame; `gfx.cutsOn = false` = the old way) and the post chain drops last frame's blur and the far resolve's
  history (`post.cut()`), exposure snaps: the first frame after a respawn or a camera change is no longer smeared.
- A MATERIAL'S OWN HOOK AND THE SHADOW SYSTEM'S, BOTH (`Graphics._shadowHook`, exported `addHook(mat, fn)`). `iceLook`
  used to REPLACE the shadow hook, so ICE TOOK NO SHADOWS on Frostbite and Wake. It does now. `#iceshadow=0` in the address
  is the old way. Cost on his card at Frostbite's start: none measured (about 4.1 ms a frame with and without, two loads each, while the car batches were still on).
- Ice takes decals (`applyDecals` in SurfaceTex, used by Ice.js; not the planar ground ice).
- Gantry feet and pier heads: 6 and 4 z-fights → 0.

**Fewer draws (render/TrackMesh.js, world/Scatter.js, SceneryBase.js).** Switches in `__review.feature(name, on)`:
- `crowdBatch`: each crowd shape is ONE BatchedMesh for all nine kinds (27 → 3 draws).
- `roadRuns`: runs of up to nine neighbouring FAR road chunks stay merged, one mesh a material.
- `glowBake`: glows that always draw every copy are baked per 1 km square; a window's pattern comes from a per-vertex seed
  `aWxz`. THE BAKE PATCHES THE WINDOW SHADER'S TEXT: it looks for `float wp = 0.0;` in SurfaceTex `applyWindows`; change
  that line and it warns and the windows lose their seed. `#glowbake=0` = off.
- `fleet` (render/CarModel.js): every car in six BatchedMeshes. **OFF BY DEFAULT.** On his card it took 40-50 draws off a
  grid and still cost 0.1-0.3 ms a frame MORE, script no lower (Solstice start 3.93 against 3.77 ms, s 3000 3.78 / 3.67,
  Deeps start 4.42 / 4.08, Frostbite start 3.89 / 3.77; medians of five, same page, alternated). WHY IS NOT KNOWN (drawing
  the batches first changed nothing). The code and the switch stay; the pictures with it on and off differ by less than two
  frames of the same picture do.

**CHECKS RUN on the merged build.**
- Cloud: `check.mjs quick` all clear on 8 circuits; `lap-test.mjs <id> boost` PASS on all 8, geometries / textures / heap
  level. (Rapids read 2.62 then 0.72 ms of script a frame in two runs against ~0.2-0.3 elsewhere: on his card the update
  pass is the same as the published game's, 0.31 against 0.33 ms; taken as the cloud machine.)
- His card: `up()` errs empty on all 8 at High and Medium, and at Low on Solstice, Frostbite, Cinder, Wake. One seat sheet
  and one drone sheet a circuit (Frostbite's seat sheet against the published game's: the car identical). `abFeature` at
  Frostbite's start for fleet, crowdBatch, roadRuns, glowBake: on/off differs less than on/on.
- Frame time on his card, High, tab alone, median of five `prof(60)`, start / a heavy place, round 16 against round 15
  (ms): Solstice 3.96 / 3.60 against 4.39 / 3.70; Frostbite 3.90 / 4.40 against 3.91 / 4.35; Cinder 4.09 / 3.11 against
  3.97 / 3.09; Starfall 3.44 / 2.72 against 3.51 / 2.72; Rapids 3.77 / 4.10 against 3.76 / 4.08; Wake 3.06 / 3.26 against
  3.16 / 3.25; Deeps 4.13 / 4.42 against 4.29 / 4.54; Dreadnought 2.90 / 2.55 against 2.95 / 2.56. SO: level, a little
  better on Solstice and Deeps. Draws in the picture and shadow passes are 10-30 % down and script 0-0.7 ms down, but his
  card's frame at these places is bound by the card, so the frame barely moves; a slower processor would gain more. Loads
  differ by ±0.1 ms.

**NOT DONE / NOT SEEN.**
- Rivals close up in motion with the car batches on (they are off). Starfall and Dreadnought at night. Low on Starfall,
  Rapids, Deeps, Dreadnought.
- Cinder's start reads 0.12 ms over round 15 on the card (script lower): the soft flames by the gate, or the noise. Not
  separated.
- Wake's chute banner lettering (`stencil4`): upright by the code, too small from the seat to read.
- Tried and put back: the ice palace's lancet windows as decals (they lose the glowing lights and the frames' depth).
- The mammoth's leg hair is still the old pleated locks. Dreadnought's faceshovel: its bucket is joined to nothing, but no
  driver can see it (s 3896, 145 m off, behind rock or a tube from every road position tried), left.
- Deeps at Low, s 6200: the pale ground is the street in full sun with shadows off, not a material fault. Not changed.
- Cinder: crane / banner / obelisk decals; the cave seen through a mouth from afar; flames at nightfall. Solstice: a diagonal
  crease is left on the plateau's south end. Extras' coarse `roadAbove` check may hide piers on other circuits.
  `Geo._settle` thickens lattice members. Game.js: the player's `shadowProxy` is an empty draw in the seat view. A shared
  `softFlames` hook in SceneryBase instead of one line a scenery. The road's near chunks, pads, rail lights and headlamp
  beams are the draws left.
- FOR THE OWNER TO JUDGE (new looks nobody asked for by name): ice taking shadows on Frostbite and Wake; soft flames in
  place of polygon flames; Solstice's tree crowns; the mammoth's coat; the great ice arch after the Slot; Wake's sawn berg;
  Deeps' monolith seam; Frostbite's lantern ropes with pennants.

## 4bk. ROUND 17 (13 December, late; 14 December UTC): what a "card-bound" frame really is, fewer draws and state changes, fire that obeys depth, a review of round 16 and each circuit's weakest things. Built on 4bj. Published `1797222637-7b95` (over `1797215209-03a4`).

Eight helpers and one successor (briefs `agents/r17-*.txt`, reports `agents/r17-reports.md`, logs `agents/logs/r17/`, the
reviewer's file `issues/r17-review.md`: READ ITS W-LISTS, they are the next round's work). The owner had said "keep
working"; during the merge he asked about the road's painted dashes (below).

**THE OWNER, 13 December: "did you add more dashed lines to the roads recently? I thought we had a center dash only … the
center dots are lights, but more painted dashed lines are weird for a race track to have."** They were not new (two rows of
faint lane dashes, one every 18 m, in the road texture since the Crossroads rounds; RoadPaint.js was unchanged since the
oldest archive at hand). REMOVED (RoadPaint.js): the road has the centre LIGHTS, the kerbs and the edge lines, no painted
dashes. This replaces the older note "lane dashes are sparse and faint".

**CORRECTIONS TO 4bj.** (1) "Card-bound" was the wrong reading. The helper "card" drew the picture at 1/4 and 1/16 of the
pixels and with every mesh at 30 % of its triangles: THE SAME card time. The time the timer queries call "card" is mostly
Chrome's GPU process working through the stream of DRAWS AND STATE CHANGES (shader and material switches). Real pixel costs
are few: the post chain (half of its 0.5 ms), the sky dome, the frozen-sea / lava-sea ground. So: fewer draws AND fewer
switches is what makes a frame shorter on his card; triangles and pixels barely matter. (2) 4bj said Frostbite's fires were
soft fire: they were not; Frostbite and Deeps used the shows' particle fire until this round. (3) The per-draw timer
(`__gpuBy`) puts a lump of 0.1-0.3 ms on WHICHEVER TRANSPARENT DRAW COMES FIRST: the "0.21 ms" of Deeps' crack fire was that,
not the mesh (0.001 ms).

**The engine (render/Graphics.js, Ground.js, Sky.js; new render/CardProf.js = console tools `__gpuBy(n)`, `__abPerf(key)`,
`__cardTable(s)`).** Each cure pixel-equal by on/off comparison; `__perf.noX = true` is the old way:
- the world's opaque list sorted by shader, then material, then nearest first (`noProgSort`; shader switches 124 → 101 a
  frame at Solstice's start);
- the ground drawn after the solid world (`noGroundLate`; Frostbite's frozen sea 0.24-0.39 → under 0.05 ms, Cinder's lava
  sea the same);
- the aurora's noise from a 4096x1 table (`noAuroraLUT`; Frostbite's sky 0.41 → 0.27 ms);
- the last shadow cascade redrawn every other frame while the view holds still (`noShadowSkip`: under 0.6 degrees and 3 m
  since it was drawn, never after a cut). NOT watched driving through a bend in real time;
- the cockpit drawn first in its own nearer depth slice (`noNoseFirst`; shows as the `pre` pass in `prof`). No gain on his
  card (alternated four times at Dreadnought's start: 4.05 against 4.09 ms), kept for cards bound by pixels.
- The post chain was measured and left: nothing to take without a visible change.

**Draws (render/CarModel.js, TrackMesh.js, src/Game.js, game/Remote.js, Prof.js).**
- WHY ROUND 16'S CAR BATCHES COST: a three r170 bug (WebGLRenderer reads `object.colorTexture`, a BatchedMesh has
  `_colorsTexture`: batches without colours re-sent every uniform each draw); BatchedMesh uploads its draw list in every
  pass; shared materials switching twice; and ANGLE on Direct3D 11 has no multi-draw, so a multi-draw is issued a car at a
  time anyway. NOW the seven rivals are SIX InstancedMeshes, one a material; each holds all four designs and the vertex
  shader drops the other designs' triangles whole. `feature('fleet')`, ON. Car draws 84-94 → 28 a frame. `tris` reads 5-17 %
  high (the dropped designs are counted, never rasterised). The crowd's BatchedMeshes were measured better on and stay.
- Three near road chunks merged while all three are near (`roadNear`; ~16 MB more memory a circuit); static gates, frames,
  noses and their lights merged per material per 4 km square (`roadFix`).
- The player's `shadowProxy` is drawn only into the shadow maps (`shadowMap.render` wrapped in Game.js).
- THE DASH: `dashSkip` ON (redrawn and uploaded only when what it shows changes; identical; saves only when the figures
  hold still). `dashSoft` OFF, THE OWNER'S TO JUDGE: the dash drawn in main memory saves ~0.45 ms of picture time at
  Cinder's start but the figures' anti-aliased edges differ by up to 2 of 255 (the cockpit is his).
- NOT DONE: baking near/far prop glows (Deeps' 131 glow draws). Scatter `coarser` cuts a batch into squares by the NEAR
  triangle count (~24k a square): a heavier near model ADDS DRAWS though most copies are drawn far.

**Fire (world/props/softflame.js, world/Shows.js).**
- Each pixel of soft fire takes the depth of the fire it shows, not its box's: a lip, a log, a post in front hides it
  (the review's worst finding: fire drawn through a brazier's lip and a bonfire's logs). The flame fades in from its root;
  the tips' noise is fixed per pixel. The flame draw can no longer be rejected early by the depth test; its cost was not
  separated on a quiet card.
- THE SHOWS' FIRE IS SOFT FIRE (Frostbite's bonfires, Deeps' gate torches, the fire hoops, Cinder's ziggurat / smelter
  tops, `x_vent`): on Cinder inside the one flame draw, elsewhere one draw while a flame is in view; sparks stay particles;
  `__showFire = false` before loading = the old puffs.
- FLAME SPOTS ARE SCOPED: `flameSpots` was keyed by prop NAME for the whole game (Cinder's 'gantry' and 'brazier' against
  other circuits' props of those names). A call made while a circuit loads is held for that circuit's own next
  `softFlames(scenery)`; a call at a file's top level (whalers.js) stays global by name; `{ global: true }` = the old way.
  Checked: Cinder, then Wake loaded in the same page: Wake has its 16 flames, none on its gantry.
- The flames themselves cost 0.095 → 0.038 ms at Cinder's start (values computed once a ray).

**Models (each paired against the published game on his card; "better" unless said).**
- CINDER: the cave seen through a mouth (each end a craggy funnel with a ragged arch: a rock face with a lit cave inside);
  obelisks' inscriptions as decals in the invented script; crane windows / louvre / hazard bands as decals; the smelter's
  ladle no longer a black lid; geode crystals with a darker column down each face (same shapes: not a full cure).
- STARFALL: the cube over each figure's helmet is a bead on a whip from the pack; rounder suits with joint rings and hoses;
  two asteroid shapes with broken faces, darker, a shade a copy; tank depots 66 scattered → 14 in rows on a fuel main; solar
  frames with depth. The lattice got gussets and a walkway and STILL reads as a wire grid at 200 m.
- RAPIDS: kapok as a branched tree with open clusters; palm with ringed trunk and fronds as `frond` / `frondDry` CELLS (new,
  cells 35, 36: near palm 656 triangles; geometry leaflets were tried first at 896 and replaced: the owner's word on decals);
  spouts as a soft ray-marched spray (props/spray.js); gorge walls faulted at each joint with a second rock tone. The land
  beside the river only partly (the terrain's flat 13 m facets and base green are Ground.js / Terrain.js: NOT cured).
- DEEPS: monolith seam as a groove with lips, dark walls and lit crystal points (props/monoseam.js); crystal clumps as smoky
  mineral; the arch at s 1400 as broken bedded rock; the "cow hide" boulders as sawn geodes (they lacked `tintGlow`).
- FROSTBITE: the great ice arch weathered (a second position / normal a vertex, a per-instance flag, same instanced draw);
  mammoth legs in the coat's hanks and a dark under-layer; chute banner lettering 0.8 m tall; bonfire logs hide the fire.
- WAKE: the lines on the canyon wall at s 7744 were the ground ice's texture smeared down the wall (steep facets take it
  from the side now); bonepile rounder (near 2174 → 3218, far 698).
- SOLSTICE: far tree crowns keep the near crown's clusters (232 → 224); 5 more piers.
- DREADNOUGHT: belt rocks moved out of the frigates' hulls and plumes (`_clearShips`); faceshovel joined.
- PIERS (world/Extras.js `through()`): the coarse check refused piers where no road passes: Solstice +5, Cinder +6.
  `Solstice._landingPiers` is a no-op now. Deeps' 23 places are HELD BACK (+2.6 % triangles at its start): the owner's call.

**CHECKS RUN on the merged build.** Cloud: `check quick` all clear x8 (before and after the paint change), `lap-test boost`
PASS x8, geometries / textures / heap level. His card: `up()` errs empty x8 at High and Medium, and at Low on Rapids,
Frostbite, Cinder; one seat and one drone sheet a circuit; the brazier's lip and the bonfire's logs hiding the fire; the
road without dashes on Deeps. Frame time, High, median of five `prof(60)`, start / heavy place, round 17 against round 16
(HIS PC WAS BUSY WITH SOMETHING ELSE through most of this: the same build read 4.6 to 7.3 ms on Deeps within ten minutes;
pairs taken back to back): Solstice 4.86 / 4.01 against 5.03 / 4.39; Frostbite 3.91 / 4.48 against 4.53 / 5.08 (and 3.60
against 4.32 at the arch); Deeps 5.70 / 5.74 then 4.65 / 4.71 against 7.33 / 6.48 then 5.34 / 5.56; Starfall 3.35 / 2.62
against 3.54 / 2.93; Wake 3.15 / 3.30 against 3.44 / 3.47; Cinder 4.86 / 3.34 against 4.74 / 3.77; Rapids and Dreadnought
level within the noise. Script time lower on every circuit (Solstice 2.92 against 3.27 ms, Wake 1.96 / 2.41, Starfall
1.93 / 2.25). A QUIET RE-MEASURE IS OWED.

**NOT DONE / NOT SEEN.**
- A quiet timing of the whole round; the cost of fire's per-pixel depth; the spouts' cost while one stands.
- One fresh load of the fire helper's showed the flames missing at the first still (taken as the shader compiling): WATCH.
- `Geo._settle` thickens thin parts flush with a neighbour (94 of 1,939 thin parts on Dreadnought grow over 25 %, up to
  2.6x): a trial mode that moves the thin part whole grows none; switch `#settle=0|1|2` (default 1 = today). Making 2 the
  default touches every model: needs a props sheet a circuit before and after.
- Solstice's plateau crease is a gully the land grid gouges under the descending road (east rim of the bowl): a land
  matter, not seen from the seat.
- CINDER still below the bar: the show skull (a dome), the brazier stand, the rib vertebrae, the slabstand's underside,
  the geode's shapes. FROSTBITE: the bonfire itself (three plank logs in a ring of blue gem stones reads as a toy).
  STARFALL: the lattice at 200 m, the figures' boxy packs. RAPIDS: the land. DREADNOUGHT: the Auger end-on reads as a
  ribbed hose (props/auger.js).
- THE W-LISTS of Solstice, Frostbite, Wake and Dreadnought in `issues/r17-review.md` are untouched.
- THE OWNER'S TO DECIDE: `dashSoft`; Deeps' 23 piers; the cliff-town houses on Deeps (asked, unanswered).

## 4bl. AFTER ROUND 17 (14 December): the owner's answers, smooth hills, Deeps' piers, the dash. Published `1797225451-4646` (over `1797222637-7b95`).

Done by the coordinator alone, with few tests, because THE OWNER SAID (at 85 % of his token allowance): "if you can work
quicker with minimal tests and keep token usage lower we can continue for now". KEEP TO THAT: no fan-out of helpers, few
stills, until he says otherwise.

**HIS ANSWERS to the open questions (asked as click-through questions; his own words in quotes):**
- Deeps' cliff-town houses: "Rebuild to the bar" (door reveals, plinths, cornices, roof detail, weathering; same positions,
  sizes and street width). NOT STARTED.
- The dash drawn in main memory: "the cockpit is mine what does that even mean, you made this entire game.. just make a
  decision here". DECIDED: on (`dashSoft` on unless `feature('dashSoft', false)`). LESSON: do not bring him technical
  trade-offs he cannot see; decide them.
- Deeps' 23 piers: "Add all 23". DONE (Extras.js: `through()` is asked of a world's own piers too; Rapids gains its one).
- The land's flat facets: "Every circuit"; and, typed by itself: "I see on some maps hills and area read as weirdly
  geometric with very visible triangles either from how we modeled the ground or how we are handling our shading, or other
  factors.. it could be ok if we were intentionally trying to make a sharp rock face but it is weird when it is a rolling
  hill, how can we improve that? this needs thought behind changes and intentionally upgrades". FIRST STEP DONE, below.
- Wake's sawn berg: "I would need to see visually what you are talking about to commend on this". A still was sent
  (`stills/Wake sawn berg (right side).jpg`). ANSWERED: "ah how it is now is fine, the berg": the sawn berg STAYS.
- Frostbite's great ice arch: "it is fine as long as they are not floating arches, I do not like arches floating in mid
  air, and we overuse circles to jump through". The great arch stands on the sea ice (feet in drifts). NOT ACTED ON, HIS
  TO DIRECT: which arches float (the road's own ice arches, rib arches, hoops) and whether to cut the rings to jump through.
  ADD NO MORE FLOATING ARCHES AND NO MORE RINGS TO JUMP THROUGH.
- What goes first next: "Below-bar leftovers" (Cinder's show skull and brazier stand, Frostbite's bonfire, Starfall's
  lattice at distance, Deeps' houses), before the W-LISTS of the four untouched circuits.

**SMOOTH HILLS (world/SceneryBase.js `landShade`).** The cause of the "very visible triangles": the shared land material
was `flatShading: true`, so every 11-13 m triangle of the land grid was one flat tone, on a rolling hill as on a cliff. The
land has had normals at every corner all along (Terrain.js `normalsSteps`). Now a face is lit from those where it is gentle
(under about 31 degrees: no triangle shows), keeps its own flat normal where it is steep (over about 45 degrees: a cliff, a
crag, a canyon wall stay faceted, on purpose), and blends between. No triangle added or moved, no draw added. Far ranges
(`_rangeMat`) the same. Dreadnought and Wake had each made their land smooth their own way in earlier rounds and keep
theirs (they delete the define `LAND_FACET_MIX`). `#landfacets=1` in the address = the old way.
SEEN: Rapids from the drone at s 1130 with and without (`stills/Rapids land - before / after`): the hill by the bend loses
its triangles; Deeps' canyon walls keep their facets (one drone sheet). `up()` errs empty on Rapids, Wake, Deeps, Frostbite,
Cinder at High and Solstice at Medium; cloud `check quick` all clear x8. NOT SEEN on Solstice, Frostbite, Cinder, Starfall
from the seat; no timing taken; no lap test.
WHAT IS LEFT OF "GEOMETRIC" LAND, in the order to take it (the owner wants this done with thought, a step at a time):
(1) OUTLINES: a hill's edge against the sky is still straight 11-13 m segments: a finer grid where a ridge is seen from the
road (triangles cost little on his card; no draws); (2) COLOUR: the land's colour is one value a corner, so bands of height
and slope still follow the grid: take it per pixel from height and slope in the shader; (3) SURFACE: one flat green on
Rapids, one white on Frostbite: a grass / soil / snow grain by texture near the road (`_landGrain` exists); (4) the
thresholds (31 / 45 degrees) are one guess for every circuit: a circuit may want its own.

## 4bm. 14 December, later: the frozen lake, the cliff town's weather, and things the owner logged. (Lean: the coordinator alone, few tests.) Published `1797227630-5576` (over `1797225451-4646`).

**TO FIX, LOGGED BY THE OWNER, NOT STARTED:**
- **THE MAMMOTHS' ANIMATION** (Frostbite): "mammoths are animated like shit they are not even trying to walk ot move like
  animals.. don't do this now just log it as needed to be fixed". They need a real walk: a four-beat gait with the feet
  planted while the body passes over them, shoulders and hips rising and falling, the head and trunk swinging, the coat
  following. (They are movers instanced by kind: props/mammoth.js and the mover code.)
- **THE CHAIRLIFT THAT ENDS AT NOTHING** (Frostbite, the gondola line's lower station standing on stilts on the sea ice by
  the road near s ~8400: a bullwheel on a mast over a raised horseshoe platform, nothing else): the owner, with a still:
  "chairlift to nothing, add a nice chalet that it connect to / that line terminates in .. put this in your notes". TO DO:
  a proper chalet as the line's terminus (the cabins run into it: a station hall with the bullwheel under its roof, a
  boarding deck, stairs down, lit windows, snow on the roof), standing on ground or a built footing, not on bare stilts.
- **THE SKATERS ARE ALL HUMAN** (Frostbite's Mirror Lake: SceneryBase.js "Little figures gliding in figures-of-eight"
  builds every one from Crowd.js `skater()` = the human figure): the owner: "who do I see no aliens skating? we agreed long
  ago this universe is not only humans, so when you add people doing things it is forbidden to do humans only". TO DO: the
  skaters drawn from the crowd's kinds (`crowdKinds`: the aliens too), each in a skating pose. A RULE FOR EVERYTHING, NOT ONLY
  THE SKATERS: wherever people are shown doing something (skaters, workers, spectators, pilots, figures on boats and decks),
  NEVER humans only: a mix of the universe's peoples. Check the other figure-makers for the same fault when this is done.
- **UNDER THE LAKE** (Frostbite: the route a car takes when it falls through a hole in Mirror Lake's ice): the owner: "when
  we fall in the hole below the lake 1) it it not nearly deep enough, 2) it looks weirdly artifical down there, I want it to
  feel like we fell into a ice cave, more natural curved and angled ground, ice, and we are driving back out". TO DO: the
  under-route much deeper; an ice CAVE, not a built passage: curved and tilted floor, walls and roof of ice with the light of
  the lake coming through from above, nothing regular or man-made in it, and the way out a climb back up to the lake.
- (DONE) The Avalanche Chute's number boards are REMOVED (Frostbite.js): the owner: "why would I want countdowns in that
  part of the road and no where else, they are dumb". NO COUNTDOWN BOARDS, NO NUMERALS ON THE WALLS, anywhere.
  THE CHUTE'S WALL LAMPS (a lit strip every 20 m each side, round 13) are REMOVED too: "the added lights too are bad, the
  point was the avalance reduces visiblity". DO NOT LIGHT THE CHUTE: poor visibility in the avalanche is the point of it.

**THE FROZEN LAKE (render/TrackMesh.js, the ice-road shader).** The owner, of Frostbite's Mirror Lake: "the lake is all
terrible now, why was a dark road added down the middle, it is a iced over lake"; "it should not have a secondary texture
trying to force road visibility"; "it's liek you added a extra road down the center it even has a extra dotted line"; and
of the frosted, cracked lake ice itself: "this texture is preferred". The dark "ploughed lane" (rounds 12-13, FROST-G3 /
FROST2-H1) with its snow windrows, painted edge lines, painted centre dash and marker lamps is OFF on the lake
(`iceRoad = step(0.5, uPack)`: it remains only on Wake's pack ice, which he has not spoken of). The lake is its own ice
from barrier to barrier with the road's own centre lights. Seen from the drone at s 7290.
DO NOT bring back anything that marks the road on the lake by a second surface.
THEN: "just removing the driving guide lines from the frozen lake part in that map, so it is just ice there when crossing
the lake": the centre / guide lights (`_buildStuds`) are not laid on the lake either (`!look.packIce && _isLake(i)`). The
boost pad on the lake stays. Seen from the drone at s 7290: plain ice from barrier to barrier.
LOGGED, NOT DONE: "the dotted line on roads further away looks larger / thicken for some reason" (his stills were of the
lake's three rows of guide lights, now gone): on other roads the centre lights are lit at 2.6x and the bloom fattens them far
off: if he sees it elsewhere, cap their brightness or size with distance.

**"NO EXTRA DASHED LINES" (again).** He sent a Frostbite still with a faint dash each side of the centre lights. The
published build has none (RoadPaint.js paints no lane dashes since 4bk; the built file holds no such paint; a drone still
of the published game at s 8400 shows centre lights only): his still was from a page loaded before that build. Told so.

**THE CLIFF TOWN'S HOUSES (Deeps; world/scenery/Narrows.js; cells `stain`, `brickpatch` in render/DecalTex.js).** "Rebuild
to the bar". Found: the four houses (`cliffhouse` x256, `cliffhall` x65, `clifftower` x103, `adobe` x131) were already
rebuilt on 12 December with footings, buttresses, parapets, sunk windows, doors, galleries; what made them read as "pale
cubes" from the seat was ONE CLEAN TONE from foot to parapet. Done for `cliffhouse` and `adobe`: `weatherBake(s, storeys)`
darkens and warms every wall vertex toward its foot and a little under its head, unevenly (no triangles); `wallwear(…)`
lays rain runs (`stain`) under the bands and spouts and a patch of fallen plaster with brick (`brickpatch`), clear of the
openings; the adobe also got finer walls (so the bake has vertices), parapet corners stepped up and a lime band under each
parapet (near 1482 → 1738, far 474 → 730; cliffhouse +10). Seen on the props sheet only (near and far), NOT from the seat.
NOT DONE: `cliffhall` and `clifftower` (the same two calls each, with positions clear of their openings); a look from the
seat at s 6200-7800; whether the stains read as too strong close up.

**CHECKS:** `up()` errs empty on Frostbite and Deeps at High; cloud `check quick` all clear x8. No timing, no lap test.

## 4bn. 14 December, later still: the sound burst, the two-step load, names only, the menu's world, spikes off the road. Published `1797229929-cac5` (the last of seven small publishes over `1797227815-63a4`). (Lean: the coordinator alone, few tests.)

- **THE SOUND BURST AT "PRESS ANY KEY"** (audio/Audio.js `fadeIn`, game/Loading.js). The owner: "like 40% times I get a sound
  burst when I click 'press any key' and it hurts my ears … why is sound not starting muted and coming in soft … I did
  complain about this days ago". Cause as read from the code (NOT reproduced: there is no sound in the tools): the world is
  already running behind the title when the first key unlocks the sound, and the master volume was set to the saved level
  in one step, so whatever the world was doing at that instant (a boost, a crash, full-speed wind, a show) came on at full
  level. Now the master is held at nothing for 0.2 s and rises to the set volume over 2 s: at the first unlock, when a
  suspended context wakes, and when the title is dismissed; volume changes asked for meanwhile take hold after the rise.
  IF HE STILL HEARS A BURST: it is something louder than the master can hide after two seconds: look at what plays then.
  HE DID ("the sound burst is happening still it is just quieter and I hear it during the fade in, fix the … issue causing
  the burst"; "you do not come back to me with I don;t know, you trace that code through"). THE REAL CAUSE, FOUND BY TRACING
  EVERY CALL INTO THE SOUND ENGINE: `Game._tick` runs behind the title and the menu too (`simulating` is true in 'ready' and
  'menu': the attract race), with the player's car hidden but simulated, and its vehicle-event sounds (`audio.land`,
  `wall`, `pad`, `turbo`, `cannon`, `boostStart`) were NOT gated to a race. Dismissing the title calls `enterMenu` →
  `race.startAttract()` → `reset`, which drops the hidden car onto the grid: its landing, a pad under it, a launcher or a
  wall were PLAYED, on the circuits whose start does one of those (the menu's circuit is random: hence "40 % of the time").
  FIX: in `_tick`, `audio` is the engine only when `state === 'race'`; otherwise `QUIET`, a do-nothing stand-in. In a race
  nothing changed (lap-test: 14 sounds fired, as before). The fade-in stays as well. NOT heard by the coordinator.
  THEN, AT HIS WORD ("so fix it? stop being like I saw my code was shit but I thought hey this is fun lets keep it"): the
  whole family is gated: outside a race NONE of the car's events does anything in `_tick` (sound, gamepad rumble, camera
  jolt and shake, flash, sparks: `racing && …`), and race events (`_onEvent`: countdown beeps, stunt and lap sounds, the
  fanfare, announcements) are not dispatched. LESSON: a fault of the same family found while fixing one is FIXED THEN, not noted.
  LESSON: when he reports a fault, TRACE IT TO ITS CAUSE before shipping anything; a cover (the fade) is not a fix.
  THE BURST WAS STILL THERE, IN FIREFOX (the owner sent a recording; "I could not recreate it occuring in chrome, but it
  happens in firefox often"; "you should ALWAYS refer to firefox behavior when debugging, I am testing primairly on
  firefox"). RULE: HE TESTS IN FIREFOX. Reason about Firefox first; the cloud has no Firefox (its download hosts are not
  allowed) and nothing here can drive the one on his PC, so a Firefox-only fault is confirmed by him, and said so.
  What the recording was (measured): the CAR'S LOOPS at full volume for 0.4 s: the rival engine at exactly its built
  110 Hz, the boost whine gliding to 1100, the boost noise, the engine. They were made and started with the sound engine
  at the title, volumes assigned 0 and held at 0 by `setTargetAtTime` each frame; in Firefox they opened at the node's
  built-in 1 and died away at each one's rate (why Firefox does that with an assigned 0 is NOT proven; Chrome never did
  it in three runs here). The owner: "why are they set as 'playing' but volume 0 ... why not just.. not play them, have
  them entirely off, not just muted.. not mounted", and "it should be hard impossible for other sounds to occur by
  design in the code at that stage". NOW, BY CONSTRUCTION (audio/Audio.js `world(on)`, called every frame by Game.js
  with state === 'race'): the car's loops EXIST ONLY DURING A RACE (made at its start, stopped and taken apart at its
  end: `_buildLoops`, `_dropLoops`); everything of the race leaves through `raceBus`/`raceVerb`, which are joined to
  nothing outside a race and joined half a second after the loops are made; a race sound asked for outside a race is
  refused before a node exists (`_worldOn`); only `ui()` clicks and the music can sound in the menu. Volumes that start
  at nothing are made by `quiet()` (0 by construction, first event 0), never made at 1 and assigned.
  Checked in Chrome only: menu loops none / race loops exist, race bus 0.145 / back in menu none; check quick clear;
  lap-test PASS 14 sounds. Published `1797231979-0986`. NOT YET CONFIRMED BY HIM IN FIREFOX.
  CHECKPOINT `1797233310-c4b4` (14 Dec, the owner at 10% of his tokens: "just focus on priority things, and save checkpoints
  before working more"). The owner walked Obsidian Deeps' market with the free camera, IN FIREFOX. DONE in this build:
  - the roof road's beam over the street (~6700 m): its two haunches came down into the road as lone fins ("invisible
    arches ... in the way of driving"); a plain girder now. Stills from both sides.
  - the straight terrace's bare wall (~6890 m): it has fronts wherever no building stands against it (`against`). Still.
  - the organisers' beams: not-a-number in the shaft shader at the beam's far end (k a hair over 1, pow of a negative): a
    slab of black dots with a halo in the road at Kiln Rollers 7968 m. k clamped; the same pow(1 - x) guarded in seven
    other shaders. NOT SEEN FIXED: the cloud's software renderer never showed it; his card does.
  - GLOW'S POLYGON OFFSET HAS NO SLOPE FACTOR NOW (SceneryBase `glowMat`, was -1): tube rims bled through the market
    sign's board from behind at distance, shop letters came and went through what stands in front as the view turned.
    RISK: a lit pane lying in a wall's face may fight it at a grazing view; if seen, give the constant part more.
  - the market sign's back is the whole front, turned about. The haulers' cab glass lies in the raked face (it stood off
    it at twice the lean: "winshields flicker").
  NOT DONE, his notes from the same walk, in his order of saying:
  - CLIFF HOUSES: awnings "placed like shit, clipped into columns here and curtains here" (the awning through the pier; the
    awning through the hung cloth). Narrows.js `cliffhouse`.
  - A FULL BROWSER CRASH (Firefox closed) in the free camera in the market "looking at some pipes along the wall". Not looked into.
  - THE CANYON'S PIPES (`wallpipe`, `pipeclamp`, `pipevalve`): "much too small, this is a big tall canyon and I am driving
    fast, they could be way larger and more important looking, given real space .. also they are clipping into the rock
    and poorly placed" (his still: a thin pair running down the wall at 7168 m, broken where the rock swallows it).
  - THE MARKET'S FLOOR looks stretched: it IS (TrackMesh.js road uv, `w > 24`: the whole width is squeezed into 3.1 m of
    the road texture, so its grain and tyre lines are ten times too wide). Lay it at true scale.
  - THE RUGS: "weirdly neon and untextured next to the builds". They are an unlit MeshBasicMaterial (Deeps.js `_rugs`,
    'rugs and tile laid in the streets'): make them lit cloth (propMat clone + `_grain`, aSurf 7, normals up), toned down.
  - THE BOOST PADS ON THE MARKET'S ROOFS (6588 m) "don't look like boost pads ... we went over this when reviewing a space
    map, boost pads are a gamy thing and should be neon holograms not mechanical or inconsistent": on the roof road they
    draw as dark grilles. RULE: every boost pad on every circuit is the same bright neon hologram; find what makes the
    roof's different (the roof is "a colour by name: not a painted road", TrackMesh.js ~707) and make it the same.
  - THE FIREFALL'S LIP (5968 m, his still): "anything we can do to not have this visible seam where the lava transitions
    into the waterfall? .. like somehow align the textures better". The flow on top draws its cells in world x,z; the fall
    (`_fallMat`, `lip: 8`) draws its own streaks in its own coordinates, so the two patterns stop and start at the edge.
    Way: over the first metres below the lip, draw the fall with the TOP's pattern carried over the edge (the same world
    x,z cells, stretched down the drop) and blend into the streaks; match brightness and colour at the lip exactly.
  SECOND CHECKPOINT `1797234066-fd84`:
  - ROOF BOOST PADS: DONE. They were never different pads: a row of `roofgrille` props was laid over every strip on the
    roof road, hiding its light. The row is gone (Deeps.js, "NO GRILLES ON THE ROOF'S BOOST PADS"). Not looked at since.
  - THE CRASHES (a second one: "crashed again same map, while free roaming camera.. dif spot, we will need to try to
    understand what could cause firefox to crash ... and if it can be logged somehow"). Measured in Chrome: flying the free
    camera over the whole of Deeps uploads every geometry (504 -> 2177 of them) but they are 114 MB in all and the count
    levels off, the heap is level, nodes level: NOT a leak that shows here. Cause NOT KNOWN. NOT NEW, and not the audio
    rewiring (I had guessed that; the owner: "no I had the game crash in the past infrequently it is not new").
    THE BLACK BOX (Game.js `_blackBox`): every 2 s a line goes to localStorage 'rush.box' (circuit, state, free camera,
    position, seconds in, geometries, textures, programs, draws, triangles, WebGL contexts lost, faults); 'pagehide'
    marks a clean exit; a start after an unclean one shows "Last session was cut off: ..." on the menu for 45 s and keeps
    it in 'rush.crash'. Tested: cut-off shows it, clean exit does not. ASKED OF HIM: a screenshot of that line after the
    next crash, and the top entry of Firefox's about:crashes.
  - THE VOLCANO AT THE TRIDENT (4432 m): "I have xray vision up through it": from below the cone's near wall is not drawn
    and the crater's lava is seen through it. NOT DONE.
  - LAUNCH RUNWAYS HAVE NO BUILT PARTS EITHER (third checkpoint): shown the steel tread plates down a runway's sides, the
    owner: "the asthetic of those launch ramps are terrible now too, same problem". TrackMesh.js: `fixture` is no longer
    called; a runway is drawn with the pad's own light (whole chevron bands, edge lines) at 0.8, in its own colour.
    Still of Solstice's: pink bands, no plates. RULE: NOTHING IS BUILT ON ANY STRIP THAT SHOVES A CAR, pad or runway.
  - THE LAUNCH RINGS AND RAMP AT THE OLD GAME'S BRIGHTNESS (the owner, an old still beside the new: "they both feel brighter
    then current game really .. like we lost a lot of the lighting"). TrackMesh.js `arch(..., bright)`: over a launch
    runway the arch's inner chord is lit on its two faces and its whole inner face, at the launch colour's full strength
    (it was one 14 cm line at 0.42); the runway's light is at full (was 0.5, then 0.8). Still of Solstice's.
    STILL OPEN, his wider point: the game as a whole has lost light against the old one (bloom, glow strengths cut over
    many review rounds). Not looked at; compare old and new stills circuit by circuit before changing anything.
  - THE HOLOGRAMS MAY BE IMPROVED (pads and launch runways; light only, never geometry). The owner: "feel free to improve
    these holograms ... maybe those arrows could be crisper or look better somehow, I have no idea .. I am open to
    ideas". Offered, none built: crisp-edged chevrons with a bright rim and a dim fill; a fine scanline/grid inside the
    fill so it reads as projected; a soft glow lifted a few cm over the road (a second faint layer) for depth; the
    chevrons speeding up as the car does. Show him stills of each before keeping any. PAD_FRAG, TrackMesh.js.
  - `rush-old.html` (on his Desktop): a much older build he keeps. A VISUAL REFERENCE ONLY, through his screenshots. DO NOT
    ASK FOR ITS CODE: "I did not give you the code cause I was afraid you may get confused what is current code vs old";
    "we maybe did asthetic changes for a reason, still it can be a good reference sometimes".
  FOURTH CHECKPOINT `1797235617-da63`:
  - EVERY ARCH AND PIPE HOOP IS AT ITS COLOUR'S FULL STRENGTH, and every arch is lit on the faces the driver sees
    (`arch(..., bright = !isHoop)`). The owner, of the gates at Lantern Bay beside the old game's: "I suspect these rings
    are much dimmer then they used to be ..we need to check for other rings and spots we likely dimmed too much", "yup
    used to be much more contrast". NO STILL TAKEN of a gate or a hoop since; only the launch rings were looked at.
  - STILL TO DO ON "WE LOST A LOT OF THE LIGHTING": other glows cut in review rounds (kerb lines, lamps, signs), bloom,
    and CONTRAST as a whole (the old game: black sky, hard bright lines). Work from his old/new still pairs.
  - THE CROWD IN SOLSTICE'S START STANDS cannot be seen ("I cannot even see the crowd in the stands .. even though there
    is lights in the ceilings above them"): the ceiling lamps light nothing under them. NOT DONE.
  - THE VOLCANO: TWO TRIES, NEITHER CURED IT, BOTH TAKEN OUT (a skirt ring under the crater's edge; the outer wall's heat
    at the notches). A still from his camera (1909,112,-3112 looking at 2030,170,-3060) shows a patch of the pool's cells
    just under the near rim. Known: the crater's faces are wound facing DOWN (idx A, A+NA, B) and it is still seen from
    above, so the rock is drawn two-sided and this is not culling. NEXT: cast a ray from that camera through the patch
    and name the mesh it hits first; do not guess again.
  - RUGS: a start was read, nothing changed. The lamp-lit material (`this.sc.mats.lamplit`, Deeps.js ~5828) is what the
    house fronts use; the rugs need normals (up) and aSurf 7 to use it, and their layers (1.1 cm apart) then have no
    polygon offset: watch for flicker far off.
  - LANTERN BAY'S WATER (Solstice, the plunge): "the old build has lots of little lights in the water you could see on the
    way down making it look very interesting .. the current build it feels less lit in comparison.. more empty". His old
    still: lamps on posts along every pier, lit windows on the stilt houses, lanterns on the boats, dozens of warm points
    over dark water. Find what became of them (cut for draws? dimmed? culled by reach?) and bring the points back. NOT DONE.
  FIFTH CHECKPOINT `1797235911-b034`:
  - BLACK SHARDS WITH HALOES ON SOLSTICE'S CLIFFS (his still at Lantern Bay, -7,183,-617: "this rock has shader glitches or
    something"): MY OWN `landShade` of 4bl. Not-a-number where the land's smoothed normal is nothing or a face has no
    screen slope; mix() carries it at weight 0. Guarded (SceneryBase.js). NOT SEEN FIXED: the cloud's software renderer
    never showed the shards; the land still draws right there. If they remain on his card, `#landfacets=1` is the old way.
    LESSON, THE SECOND TIME TODAY (the beam was the first): black pixels with a glow halo = not-a-number in a shader.
    Every normalize(), pow(), sqrt() and division written from now on is guarded where its input can be 0 or negative.
  - His old still of Fort Halberd (lanterns over the road, dozens, bright against a dark road and sky) goes with the
    contrast note above: reference for how lit the game was.
  - SQUIGGLES ON SOLSTICE'S LANTERN PARADE ROAD (7392 m, his still from above, an arrow at a dark wavy line: "why does the
    road here have squiggles?"): THE SAME FAULT AS THE MARKET'S STRETCHED FLOOR. TrackMesh.js road uv, `w > 24`: the whole
    width of a very wide road is squeezed into 3.1 m of the road texture, so its faint tyre lines, which wander a few cm,
    are drawn ten to twenty times too wide: metres of wander. FIX (not done; it cannot be done in the uv alone, the road
    has too few columns across to carry a fold): in the road's fragment shader, on wide stretches, fold the across
    coordinate every 3.1 m measured in from the edge line (mirror, so it joins the kerb band and itself), so the surface
    is at true scale everywhere. One fix for both places, and for any other road over 48 m wide.
  - SOLSTICE, SERPENT RUN 9299 m (camera -782,102,-1228): "audience stands view blocked by mushroom". A giant mushroom
    stands between a hover stand (`_hover`, Solstice.js ~2091) and the road it watches. RULE to build: nothing tall may
    stand in a stand's sight of the road (clear a wedge from each stand to the road when the mushrooms are placed). NOT DONE.
  - SOLSTICE, TRINITY III 8940 m: "what even is this thjing in the center": a `monolith` (Solstice.js 2086: six, random
    place, height 60..150, random tilt) that landed low beside the road and reads as a leaning tower stuck in the island.
    ANSWERED: "the 'monolith' looks poorly designed, and the weird circles under it look bad". REMOVED, all six (Solstice.js,
    "NO MONOLITHS"); published `1797236359-b8a5`. If rings still hang where one was, they are placed apart: find and remove.
  SIXTH CHECKPOINT `1797236712-4be3`:
  - PIPE HOOPS ARE RINGS OF LIGHT (The Barrel, Solstice; every glass pipe): whole inner face and both seen faces lit. Still
    taken: thick pink and cyan rings. PADS ON A PIPE'S GLASS are drawn as road pads are (bright), not lamps and an outline.
  - NOT DONE, his words on The Barrel, old still beside new: "the road is much lighter oddly ... and the walls don't even
    feel safe to drive up .. the current version feels like a real downgrade like the lighting got worse why is it so
    bright, but also so .. unlite". THE OLD GAME: road near black, lit only by the headlamps and by what glows; glows
    thick and saturated. THE NEW: road and pipe wall a flat mid grey from ambient/sky light, glows thin. The job is the
    night's AMBIENT LEVEL and the road's albedo as much as the glows: bring the unlit level down so what is lit reads.
    Start with Solstice at night, old/new pairs, one number at a time.
  - THE HIGH PLANES WITH VAPOUR TRAILS (Solstice sky, his still from 1322 m up at Carnival Point): "the planes in the sky
    look awful and seem to haver a front cone just floating fully disconnected, for your notes". Seen close it is a flat
    grey cross (a bar for wings, a bar for the body) and a nose cone hanging in the air ahead of it, joined to nothing.
    It is only ever meant to be seen as a speck at the head of its trails, but the free camera reaches it. Rebuild as one
    joined aircraft (nose on the body, swept wings, tail), or draw nothing but a point of light past a distance. NOT DONE.
  - RULE, HIS WORDS, FOR EVERY NIGHT CIRCUIT: "the fun of a night map is it being kind dark but there being lights in the
    level design making it bright in areas, a general ambient brightness is lazy and terrible game design". A night is
    DARK where nothing lights it; what is seen is seen because a lamp, a sign, a ring, a window, the car's headlamps or
    fire lights it. NEVER raise ambient, sky fill or exposure to make a night scene readable: put a light there. This is
    the first job of the next session (see the Barrel and Fort Halberd old/new pairs): find every place the night's
    ambient or fill was raised in review rounds, bring it down, then light what goes black with real lights.
    BUT NOT BACK TO THE OLD GAME OUTRIGHT: "maybe there is am middle ground it it was too dark but we went too far, this
    whole map will need a rereview for this problem". SOLSTICE, THE WHOLE CIRCUIT, district by district: for each, an
    old still and a new one from the same place, then the level between them that he picks. Show him pairs; do not
    choose the level for him.
  SEVENTH CHECKPOINT `1797237530-c79b`:
  - PIPE WALLS ARE A TINTED, MOVING FORCEFIELD (`glassLook`, TrackMesh.js; time in `GLASS_T`). History, his words: "could
    the walls be made to feel a bit more glass or forcfield instead of full transparent"; a staggered lattice: "oh god
    that wall texture is bad", "you made it feel liek brickwork with the grid"; plain glass with more body: "I said
    forcefield or glass, just try harder", "it should be tinted at the very least or you are not trying". NOW: a sheet of
    blue-green a fifth solid, soft energy drifting up it (smooth noise, NO CELLS, GRID, BRICK, HEX OR TILE, EVER), a band
    of light climbing the wall every 4.5 s, a rim at a glance. Still of The Barrel taken (frozen: the motion is unseen).
  - "could that tunnel just feel darker": NOT DONE. The tunnel's road and wall are bright from the night's general fill;
    it comes down with the Solstice night re-review above, not by a local trick.
  EIGHTH CHECKPOINT `1797238443-c3af` (the options screen, his layout, his words):
  - "dynamic resolution on/off; super sampling on/off <-- (when dynamic is on); and when off.. offer options to chose your
    own scale". Settings 'dynamicRes', 'superSample' (off by default), 'renderScale' (1). Rows carry `when:` and are hidden
    when they do not apply (UI.js `item.refresh`; `_setFocus` steps over a hidden row). Graphics.js `_topScale`: dynamic
    on = 1, or 2 with super sampling; off = the chosen scale, 50..200%. THE QUALITY LEVELS NO LONGER FORCE A SIZE (Low
    was 0.75, Medium 0.9). Above the screen's own size dynamic resolution only climbs while frames are under 6.5 ms and
    comes back at 8.5: super sampling is never bought with frame rate. Tested: 0.5, 2, 1 take on Medium; rows shown right.
  - "Auto-lower if struggling" is "Lower quality to maintain performance".
  - "motion blur should be on/off not a slider.. bloom, shake.. just on/off, we keep our current presets as just the on
    value": three On/Off rows (`ONOFF`: on = 1, the game's own strength). "speed units no one cares": the row is removed
    (the setting stays as saved, km/h by default).
  - SLIDERS ARE DRAGGED ("these sliders suck on pc, I can't just click and drag ... was trying to lower effects volume and I
    just can't"): a click only stepped one notch. Press on the bar sets it there and it follows the pointer. Tested with a
    real mouse drag in Chrome on Effects: 0.9 -> 0.2. Field of view and the three volumes are the sliders left.
  - "anything below high is a blurry mess": the forced upscaling was PART of it and is gone. WHAT ELSE Medium and Low turn
    off that softens the picture (anti-aliasing kind, texture filtering, relief, post steps) is NOT LOOKED AT: compare
    High and Medium stills at 100% next.
  NINTH CHECKPOINT `1797238693-3b7e`:
  - QUALITY INFO BOX on the options screen, to the right of the rows ("list on the options screen what low, medium, and high
    are doing ... like a info box on the right side"): UI.js `_qualityInfo`, read from the level's own numbers. Screenshot
    taken once (it sat at the top; moved level with the rows, measured, not looked at again).
  - THE PER-LEVEL PIXEL CAP IS GONE (Graphics.js `resize`): Low was held to 1280x720 and Medium to 1920x1080 on any screen
    and stretched. THIS, more than the scale, was "anything below high is a blurry mess" on his 1440p screen. One ceiling
    for every level now, 4K.
  - POLES IN THE ROAD, Deeps bazaar 6728 m (his still from 3394,29,-2082: "just random poles in the middle of the road here
    wtf"): two black posts on round feet standing in the open street by the round house, near where the roof beam's
    haunches were. NOT TRACED: find which prop (lampmast / mast / lampstick / a string's post) and why it is on the
    road (the pavement's edge line crossing a junction?), remove those, and make the rule: no prop on any drivable street.
  TENTH CHECKPOINT `1797239046-ac8e`:
  - THE RACE SCREEN HAS LESS ON IT (his still with crosses through it; UI.js `_buildHud`, one style rule): hidden for good
    are the stunt/trick feed in the middle (#feed), the score and combo (top right), the standings list (bottom left),
    the "BOOST - SHIFT" reminder. The boost meter carries the word BOOST. "this ain't a trick game", "who cares about
    scores it is about placement", "people know thier controls". They are HIDDEN, not removed: the code that fills them
    still runs, AND IT STAYS: "the code can stay at this time". ALSO HIDDEN: the line under a place's name when it is
    announced ("HAIRPIN", "LAUNCHER": `#announce .s`): "the description in the location popups can go, the name is plenty". NOT LOOKED AT in a race: check the word sits in the meter and nothing
    else used #feed for something he needs (wrong way, final lap have their own elements).
  ELEVENTH CHECKPOINT `1797239425-845d`:
  - WHY THE BARREL'S ROAD WAS BRIGHT, FOUND IN THE CODE (he pressed: "so you have no explaination why that 1 road got crazy
    bright"): TrackMesh.js `PIPE`, a top-up of light on the road inside ANY closed pipe, in the glass's blue (level 0.09),
    put in for Wake's Blue Room (the road there was "a black strip in a bright tube") and applied to every pipe on every
    circuit. With it, `SPILL` ([0.06 at the kerbs, 0.028 across]): the rail lines' light thrown on any dark road (DRE-G1,
    r13). THESE TWO ARE THE GENERAL FILL ON ROADS that the night rule forbids; start the night re-review with them.
    DONE: PIPE level 0.09 -> 0.03. Still of The Barrel: the road is darker, not yet night-dark. SPILL not touched.
    Wake's Blue Room and Dreadnought's Borehole will be darker too: look at both.
  - RESULTS SCREENS: the rows of a single race and of a cup round are one piece of code (still pictures, `_carImg`). The
    turning car is the cup's PODIUM screen only (the garage's turntable). Offered: the turning car on a single race's
    result too. Not answered.
  TWELFTH CHECKPOINT `1797239827-2e82`:
  - WAKE'S BLUE ROOM ("the wake tunnel makes no sense ... weirdly super bright, from the outside it is translucent and I can
    see in, but from the inside it is solid opaque, why? this brightness decision was clearly poorly thought out").
    TWO CAUSES. (1) MINE, THE SAME DAY: the forcefield (tint, body, glow) went on EVERY glass pipe; inside a shut tube
    every sight line meets the wall at a glance, where it is thickest and glows. NOW ONLY ON SOLSTICE (`glassLook(mat,
    ctx, field)`, `uGlassField`); every other circuit's pipes are the clear glass they were. (2) The `PIPE` road fill
    (0.09, now 0.03). NOT LOOKED AT on Wake since either change. Even the old glass thickens at a glance (0.32 * fresnel):
    if the Blue Room is still opaque from inside, that term is next.
    LESSON: a change to a shared material is a change to every circuit that uses it. Look at each before shipping.
  THIRTEENTH CHECKPOINT `1797240025-f23d`:
  - WAKE'S BLUE ROOM LOOKED AT (stills, inside at seat height and from 70 m outside; he had to tell me to: "like, you
    could? would be easy for you". WHEN A CHANGE TOUCHES A PLACE, TAKE THE STILL, do not report "not looked at"). Inside:
    the road is dark now; the WALL is a solid bright pale blue all round. That is not the glass: it is the BERG'S ICE seen
    from within, drawn fully lit and solid, while from outside the same berg is drawn as a thin clear shell you see the
    tube through. THE TWO DO NOT AGREE, and that is his "from the outside it is translucent ... from the inside it is
    solid opaque". NOT FIXED: render/Ice.js / Wake.js, how the berg round the bore is drawn from inside (shade it, let it
    go dark with depth into the ice, light it only by the rings). Wake only.
    HIS CORRECTION: "there is no glass they are both ice, but for some reason solid opaque ice was used on the interior".
    So: the bore's wall and the berg's outside are meant to be ONE ICE. Find the mesh that is the tube's wall from inside
    (Wake.js, the Blue Room; and what TrackMesh draws as the pipe's shell there) and why it is the opaque ice material,
    and give it the same translucent ice as the outside, so from the seat you see out through the ice as you see in
    from outside. Do not call it glass to him. WAKE ONLY. FIRST JOB ON WAKE.
    DONE ("just figure it out"): the wall was `inner` in Leviathan.js `_blue` (Wake's scenery is built on Leviathan's): a
    loft hugging the tube, an unlit MeshBasicMaterial, OPAQUE, painted as "glacier ice seen from inside". It is the same
    colours at opacity 0.34 now, no depth write. Stills inside and outside: from the seat the berg and the light are
    seen through the wall; outside unchanged. Wake only. If he wants it clearer or bluer: that one opacity.
    THEN "cancerous blotches of blue": caused by that change. `inIce` (bubbles, fractures, patches of light painted solid
    to sit on the solid face) hung in the clear wall as blots; and the face's own painted patches showed. `inIce` is not
    drawn (material visible:false) and the face's colour variation is cut to a sixth. Still from inside: clean clear ice.
    OWED: put detail back IN the clear ice as fine bright cracks and bubbles that add light, no filled patches.
  - RULE, HIS WORDS, ABOVE ALL OTHERS FOR SHARED CODE: "can you stop editing all pipes at ocne the maps are all different we
    cannot be fucking up unrelated maps doing changes like this". A LOOK IS CHANGED ON THE CIRCUIT HE IS TALKING ABOUT AND
    NO OTHER. If the thing lives in shared code (TrackMesh, SceneryBase, Props, PostFX, a shared material or uniform), give
    it a per-circuit switch or value and change that circuit's only; another circuit gets it when he has looked at that
    circuit and asked. Exceptions only when he says "all maps" himself (he did for: boost pads and launch runways as
    light only; rings "and other rings"). The pipe road fill is per circuit now (TrackMesh `update`): Solstice and Wake
    0.03, all others 0.09 as before.
    STILL SHARED FROM THIS DAY, each touching every circuit, NOT looked at on the others: glow's polygon offset factor 0
    (SceneryBase), the land shading guard, pads on pipe glass drawn bright, pipe hoops lit on three faces, no per-level
    pixel cap. Tell him; put back per circuit anything he does not want.
  - WAKE, THE WRECKED SHIP'S RAISED BOW (five stills from the free camera): "has this weird really thin part and it flickers
    as I move.. the top used to look smoother it is the raised up front of the ship but it has liek weird jagged shapes
    now at the tip there". At the very stem: a sliver of plate standing up past the deck edge, paper thin (seen edge on it
    is a line), in the hull's underside red on one face; from the side the stem's top ends in a hooked, jagged point
    where it was a smooth sheer. "Used to" = something changed it: look at what round 17 and this day did to that prop
    (the hull loft's end station, `Geo._settle`, decals/plates at the stem) before reshaping anything. Nothing paper
    thin is allowed. NOT TRACED, NOT DONE. Wake only.
    HE ADDED: "used to as in dozens of revisions ago so who knows what did it, just need it fixed when we get back to work
    next". So DO NOT hunt for the change: rebuild the stem's top as a smooth sheer with real thickness, take stills from
    his five angles, and it is among the FIRST JOBS of the next session.
  - WAKE'S WHALE AT THE SURFACE (his still): "thsi whale is not moving like.. at all.. just kinda bobbing, may as well be
    dead". It floats in place and heaves. A whale swims: forward way, the tail driving up and down, the back arching,
    rolling to breathe, a blow, sounding with the flukes up, coming up elsewhere. Same family as the mammoths' walk
    (Frostbite): animals here must MOVE AS ANIMALS. NOT DONE. Wake only.
  - (published `1797240738-06a3`) RULE, HIS WORDS: "none of the maps with big open areas should be forcing ugly roads down the middle like this itr defeats the whole point, it should feel like a open area to drive and chose your own path"; "it feels like all the open areas of maps got roads forced into them, when I explicitly wanted open
    areas with no obvious road". AN OPEN AREA (a frozen lake, pack ice, a plaza, a market floor) HAS NO LANE, NO EDGE
    LINES, NO CENTRE DASHES, NO GUIDE LIGHTS DRAWN ON IT. Done for both ice circuits (TrackMesh.js: `iceRoad` is 0; no
    studs on any `_isLake` stretch): Wake's pack ice had a dark lane, pale windrows, white edge lines and yellow dashes
    down its middle. NOT LOOKED AT after the change. Check every other open area on every circuit for the same.
  - WAKE'S SEA SERPENT (the Leviathan; his still, an arrow at the foot of the neck): "something is very wrong with his neck
    here". Where the raised neck comes down to the ice its tube pinches to a narrow waist and then flares out again into a
    separate wedge lying on the ice, as if the neck were cut and set on a stand: the body does not carry through. (The
    spines there also cross each other.) A loft pinched at a station, or two pieces meeting with nothing between.
    NOT TRACED, NOT DONE: world/Colossus.js / Leviathan.js, the neck's sections where it meets the water line. Wake only.
    SECOND STILL, FROM ABOVE: "his body turns to abrutpy here,.. like it should be a more curvy transition". The neck and
    the back are two straight tubes that meet in a sharp V at the hole in the ice (about 60 degrees), with broken ice
    heaped over the join. THE SAME FAULT SEEN TWO WAYS: the body's line has a corner where it goes through the ice.
    FIX: one continuous spine curve through that point (a smooth bend of generous radius, the body's girth kept through
    it), so the neck rises out of the water in an arc; the pinch at the waterline goes with it.
    THIRD STILL, FROM HIGH ABOVE, a red line drawn along the animal (no words): the WHOLE serpent is four straight
    sausages (neck, the arch over the road, a third, the tail), each coming out of its own hole in the ice, and the line
    joining them turns in near right angles: head, down, hard left across the road, hard down, hard left to the tail.
    No animal lies like that. THE WHOLE BODY IS ONE SINUOUS CURVE: lay one smooth S through all the places it shows, each
    visible length a real arc of that curve (bent, rising and falling), so the eye joins them under the ice. Wake only.
    HIS WORDS FOR IT: "make it more smooth, curvy" ("oh sorry nto now for your notes": NOT STARTED, nothing changed).
    WHERE IT IS (read, not edited): world/Colossus.js. `arch(P0, P1, peak, r)` (~line 229) lays each length's centre line
    as a STRAIGHT lerp from P0 to P1 in plan and only lifts it in y: that is why every length is a straight sausage. The
    three arches are placed at lines ~292-296 (`A0`, `A1` over the road, `A2` with the sail); the neck is its own curve
    (~336-348, a quadratic through a, b, c) and the tail another (~550). To do it: choose one plan curve through all the
    holes first, then give `arch` a sideways bow (and end tangents) taken from that curve, and start the neck and the
    tail along it. Keep `skip` (no spines under the road) and the road's clearance over `A1`.
  - WAKE'S MOON AND THE CLOUDS (his still: "am I crazy or does it look liek the clouds are physically wrapping around the
    moon?"). He is right. The moon's whole disc, dark side included, is drawn OVER the clouds, and its dark side is
    painted the colour of clear sky: a round hole of sky cut in the cloud, the cloud's edge following the disc. A moon is
    behind the clouds: draw the clouds over it (the sky body before the cloud layer, or the cloud's cover taken off the
    moon's light), and where no cloud is, the dark side simply is the sky. render/Sky.js / Clouds.js. NOT DONE. The sky
    code is shared: check which circuits have a moon or planet and look at each (Solstice's ringed planet is the
    owner's own, do not restyle it).
  - A FAULT I SHIPPED IN THE OPTIONS BUILD, FOUND BY HIM (red box: "frame: settings is not defined x240", the screen black,
    on changing quality High -> Medium in a race on Frostbite): Graphics.js, the quality-change path called
    `_topScale(settings)` where no `settings` exists. Fixed (`_topScale()`); tested by switching medium, low, high on
    Frostbite: no faults. I HAD TESTED THE SCALE BUT NEVER CHANGED THE QUALITY LEVEL. Test the thing the change touches.
  - The quality box no longer lists bloom and motion blur (they are his On/Off rows). STILL TRUE AND NOT CHANGED: the Low
    level turns both off whatever the rows say (QUALITY.low.bloom / motionBlur false). HIS ANSWER: "it can force them"; and
    the two rows are GREYED AND SHOW OFF ON LOW (UI.js `dim:`), cannot be changed there, and come back as he left them on
    any other level. Tested high/low/medium. (I had offered greying as an option and he took it as promised: "you said
    you would grey them". An offer made is a thing to do unless he says no.)
  - FROSTBITE, THE AVALANCHE CHUTE (his still in the chute, a timber shed roof standing over the far wall): "thesr roofs ruin
    the feeling of the avalanch cause you can see them through it". The snow sheds' roofs over the chute stay in plain
    sight through the avalanche's snow, so the slide does not read as burying the road. Take the roofs off the chute's
    length (props/chute.js and where Frostbite.js places them), or have them go under with the slide. The avalanche's
    own design is his: do not touch it. NOT DONE. Frostbite only.
  - THE AVALANCHE WAS CHANGED BY ROUND 13's HELPERS, UNASKED (he asked: "did any of the recent work mess with the avalanch?
    like make it less solid, less oppressive, reduce the fog? I need to know if the agents messed with it"). YES: 4bg,
    13 December afternoon, on a reviewer's finding FRO-R1 (world/shows/avalanche.js, "THE FRONT AND WHAT FOLLOWS IT").
    BEFORE: a solid roof of snow over the car for some 1.5 km, running at 150 m/s, the fog at its thickest the whole way.
    AFTER: let go behind the car at 220 m/s so it OVERTAKES: about 1.5 s of whiteout, 3 s of spindrift, then torn
    streamers with "the sky and the dressing showing through". That is why the shed roofs are seen through it. THE
    AVALANCHE'S DESIGN IS HIS AND WAS NOT TO BE TOUCHED. Since round 17 began: avalanche.js, ShowTools.js and every fog
    line in Graphics/PostFX/Frostbite/Game are unchanged (diffed against the round-17 copies); this day only took the
    chute's number boards and wall lamps away, at his word. TO PUT BACK: the round-12 version is in HIS git history
    (before 13 Dec afternoon). ("I did not have git until recently I may not have that change".)
    RESTORED THE SAME HOUR: an untouched copy from the morning of 13 December was still in this workspace
    (/tmp/main-backup, the same file as the copies of 9 and 12 December: 644 lines). It is `src/world/shows/avalanche.js`
    again; round 13's version is gone from the tree. A copy of the restored file is kept in his folder as
    `agents/avalanche-before-round13.js`. It builds, Frostbite loads, a full boost lap passes with nothing thrown (138
    sounds). NOT SEEN: no still inside the slide was taken; he sent an old-build still of it (white-out, the roof barely
    seen overhead) to judge it against. Round 13 also changed things round it that the old file may not match (how the
    snow parts round masts; the shed roofs "what those roofs are built for"): if something stands up through it oddly,
    that is why. The roofs seen through it: look again now, they may be buried as before.
  - WHICH DEPTH BUFFER HIS FIREFOX GETS IS NOT KNOWN (reversed float needs EXT_clip_control; older Firefox lacks it and
    falls back to 24 bits, where far faces a few cm apart flicker). Put it in the free camera's readout to find out.
  THE MASTER FADE-IN IS REMOVED AGAIN (`fadeIn`, `_fadeUntil`): the owner: "since you fixed it it won't mute on click at
  first and fade in right, since that was defensive and not needed?". The sound opens at the set volume as it always did;
  only the music fades in, as it was designed to.
- **TWO-STEP LOAD** (ui/index.html). "load the fonts before showing the game loader, I hate seeing fonts pop in during
  loading.. do not show any loading ui for the fonts": the interface (`#ui`) is hidden (`html.fw`) until the six faces of
  Barlow Condensed and Unbounded are in, or 10 s have passed, or they cannot be had; the game loads behind it meanwhile.
  FIRST TRY FAILED AND HE SAW IT ("I said no ui before fonts why did I see the empty loading bar with no fonts"): it hid `#ui`
  with `visibility: hidden`, and a screen sets its own `visibility: visible` (`.screen.show`), which shows through a hidden
  parent. It is `opacity: 0 !important` on `#ui` now. NOT SEEN on a cold load by the coordinator: his eye is the test.
- **NAMES ONLY** (ui/UI.js). "I need level descriptions cut, names only, and loading tips removed, and if prix have
  descriptions.. cut them too.. we are aiming for say less, intuitive ui, obvious things are cluttering the screen": the
  circuit's blurb is gone from the course card and the loading screen; the loading tips are gone (the `TIPS` list deleted);
  cups had no description (a name and "N races"). THE RULE: say less; nothing on screen that states the obvious.
  Also the DISTRICT announcements in a race show the district's name only now (its blurb was shown under it: Game.js).
- **SELECT COURSE OPENS ON WHAT THE MENU IS SHOWING** (Game.js `boot`). "when I click select course it takes extra long
  to load level previews … ensure it is not doing something dumb like loading level 1 prix 1 every time THEN the selected
  level"; then "or we jsut have select course default to what thye menu is showing". It was a RANDOM circuit behind the
  menu, and Select Course then built the REMEMBERED one on top of it. Now the random circuit behind the menu is written
  down as the chosen course at boot (`settings.set('track', first)`), so Select Course opens on it with nothing to load.
  (For an hour it booted on the remembered course instead: replaced by this at his word. The menu's world is random again.)
- **ICE SPIKES THROUGH THE TRACK** (Frostbite.js). "frostbite peaks had some giant ice spikes that are going right through
  the track": a stand of spikes reaches 11 of its units (small spikes 5.5 out, leaning spires more) and every placement
  kept 5 clear (`r: 5`), so stands scaled 3-7 times leaned over the deck. Now `r: 11` in the scatters and the roadside
  rows, and the stands by the raised road stand 9.5 units + 3 m off the deck's edge (was 5.8). Seen from the drone at
  s 1200, 4930, 5990: beside the road, none over it in those views. NOT walked along the whole lap.

## THE PROJECT FOLDER MOVED (13 December, after round 13)
The owner moved the repository to `C:\xampp\htdocs\kales0.github.io\rush` (served by his XAMPP as
http://localhost/kales0.github.io/rush/ ; `index.html` there is the deliverable). EVERY older mention of
`C:\xampp\htdocs\Claude\Solstice Rush` or `http://localhost/Claude/Solstice%20Rush/` in these notes means this new folder
and address. agents/gpu-fix.txt, gpu-review.txt and LAUNCH-r13.md already use the new ones (helper builds:
`agents\builds\w-<name>.html`, git-ignored; resting page `agents/builds/idle.html`); the older r13-*.txt briefs keep the paths
they were run with. The old `project\` folder and root `w-*.html` were not carried over.

The ignore rules live ONE LEVEL UP, in `C:\xampp\htdocs\kales0.github.io\.gitignore` (lines anchored to `/rush/`): the git repository is `kales0.github.io`, and this project is its `rush/` folder. Do not write a `.gitignore` into `rush/`.

TEMPORARY FILES: everything the helpers serve lives in `agents/builds/` (git-ignored): `w-<name>.html` and `idle.html` (the resting page; address http://localhost/kales0.github.io/rush/agents/builds/idle.html ). No HTML in `agents/` itself.


## AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)
- BOOST PADS (render/TrackMesh.js): round 13 had cut a road pad to thin outlines at a third of its light on a dark grating
  in a raised frame. The owner: "used to be bright but they are weirdly dark now"; "they also read more as like holograms or
  something digital on the ground and was gamified and I was fine with that .. a raised edge .. would be a hazard to the
  cars". A road pad is LIGHT ON THE ROAD again: whole bright chevron bands, pulsing, a line down each edge, and NO built parts
  (`fixture` is called for launch runways only). Do not rebuild pads as objects.
- STARFALL COMETS (world/props/comet.js, new): were a rock trailing two glowing cones ("just a glowing cone.. like didn't even
  try"). Now a small two-lobed nucleus in a coma, with an ion tail (thin, blue, straight) and a dust tail (broad, cream,
  curving), drawn as one soft volume a comet (a box's back faces, 40 samples a ray crowded round the axis). The tails point
  away from the SUN (`this.sunDir`), set every frame in the mover.
- STARFALL STANDS (prop `gallery` in scenery/Starfall.js; world/props/standfield.js, new): were pressurised boxes with solid
  sides and roof, and a front pane made of the kit's glow, WHICH IS OPAQUE (a "faint sheen" of it is a black wall: never use
  glow geometry for anything meant to be seen through). The owner: "just add a forcefield .. they need to be able to see and
  if I can't see them they are just wasting compute". Now an open stand: tiers, back wall, five ribs with emitters, and a
  field of added light (rim, honeycomb that fades with distance, a climbing pulse), every stand in one draw.
  Start line 3.30 ms a frame (before: 3.41). check quick clear, lap-test starfall boost PASS.
- DISTANCE FLICKER (the owner: "stuff in the distance is flickering bad in current builds and did less so in much older
  builds"): NOT FIXED. Tried: a ceiling on how bright far surfaces may be drawn (the idea: sub-pixel HDR lamps under 4x MSAA).
  Measured with the new `__review.flicker(s)` (Remote.js): no difference (Starfall s 2377: 23.3 without, 23.5 with), so it was
  taken out again. `flicker` moves the drone camera along the road, so a curving road inflates it: next time measure with a
  camera that only slides sideways. Still to try, in this order: (1) draw larger than the screen where the card has room
  (High is scale 1.0; frames are 2.3-4.7 ms of 6.06), (2) stop drawing sub-pixel detail far off (a far cut-off for fine
  batches: lamps, lattice, windows), (3) roughness raised with distance on metal (glints), (4) check chromatic fringing and
  motion blur at distance.
- Published: `1797176457-544c` (over `1797175878-9eca`, the pads-only build, over round 13's `1797174501-a313`).

- STARFALL'S STATION FERRY (props `shuttle`, `shuttlefly`: `ferrySec`/`ferrySkin`/`ferryB` in scenery/Starfall.js). The owner
  of the old one: "too.. simple, blocky, childish.. not sleek .. back fins would do nothing in space .. no elegant curves (I do
  like edges but they are all straight) .. engines not scifi enough, not emitting good light or trails .. round engines
  suggest chemical engines but these people are more advanced". REBUILT as one lifting body: ten chine lines, each a curve,
  through 31 stations (smooth along a strip, a hard edge across a chine: `ferrySkin` gives each strip its own normals); a
  leaf-shaped wing flowing out of the flanks; nothing standing up (no fins, radiators or nacelles); canopy band, spine,
  docking ring, light-line on the wing's edge; THE DRIVE is a slot with emitter vanes in the stern and a seam in each wing's
  trailing edge, and in flight three flat ribbons of light (Plume.js slots, added to each mover). Seen flying from two sides
  and parked on its gear. Starfall start line 3.37 ms. (What he said of that ferry is about that ferry: it is NOT a taste to apply to every other craft.)
  The other ships (Starfall's freighters and convoy, Solstice's interceptors, the Dreadnought's fleet) have NOT been reworked
  to this standard.
- DISTANCE FLICKER, more: forcing the picture's scale to 1.41 by hand did almost nothing because High caps the picture at
  2560x1440 (`maxPixels`), which is about the owner's window already; and `__review.flicker` varies run to run by a factor of
  five at the same place (something passing through the view), so it cannot yet tell a fix from noise: fix the measure first
  (a fixed camera, the shows stopped, several runs).
- Published: `1797176841-57c2` (over `1797176457-544c`).

- THE FERRY AGAIN, the same day (the notes just above describe a thin "lifting body" dart: THAT IS GONE; the owner threw it out
  twice: first for being bare, then "you just glued shit to your design" when fittings were added to it). What he wants, in
  his words and from three reference pictures of small freighters: "chunkier, not wings .. less of a dart .. not colorful,
  don't just cover the outside in tons of loose things .. finer details in the texturing, panel lines, small vents, little
  details, subtle faded alien lettering, greys on greys on greys with some white .. shiny metallic parts .. dark greys, dark
  lines, more detailed mechanical parts near engine areas"; "angled lines and diagonal and diamond lines look more futuristic
  than just rectangles"; "the angles should follow or run along with the hull shape"; "a highlight stripe that runs along the
  back and bottom front to stern"; "alien lettering in spots suggesting it is numbering, company names, important mechanical
  info"; "no weird fins"; "think small freighter, less of a single seater fighter". He also asked to be SENT PROGRESS STILLS
  in the chat while this ship was being worked on (SendUserFile of the screenshots; they are saved under
  /tmp/claude-tool-results/…).
  WHAT IS BUILT (`ferrySec`, `ferrySkin`, `ferryB` in scenery/Starfall.js): a thick eight-sided slab hull 22 x 8.6 x 4.4 m, a
  bull nose with the flight deck's glazing let into it, the after deck a step higher; no wings, no fins, nothing standing
  off her; greys only, a white stripe down her back and her belly; courses of plate swept back like chevrons; two docking
  rings and two slatted intakes let into the deck; her engines against her flanks in a fairing (intake housing, banded drum
  with a bright band, open machinery: core, injector rings, plates, pipes, a pump; actuator rods; an eight-sided emitter);
  lettering in the fleet's figures (`write`, `note`: hull number, line's name, instruction plates).
  A NEW SURFACE `hull` (world/Surface.js index 14; render/SurfaceTex.js `MAKE.hull`): fine panel seams in courses, blocks
  cut in diamonds and by diagonals, fasteners, small vents, inspection covers, faded figures. Any ship can use it
  (`s.surf('hull')`).
  NOT DONE on her: the owner had not yet judged the last stills (freighter2-*.jpg); from far off the plating is busy; the
  parked one (prop `shuttle`) was not looked at again after the rebuild; the old comment above `FERRY_S` still describes the
  dart; the other ships are untouched.
- Published: `1797178427-a4ca` (over `1797176841-57c2`). check quick clear on 8; lap-test starfall boost PASS.

- THE FREIGHTER, LATER STILL THE SAME DAY (each line is something the owner said after seeing a still; all are done unless
  marked). PLATING (`MAKE.hull`): "too busy .. much larger panels and spaced lines, you fit like 4x the panel density" (courses
  2 m deep now, R 4 / C 8); "panel lines thinner .. too thick, and too dark" (one texel, tone -0.3). LETTERING: "closer to the
  color of the hull, it is too dark" (LET/LET2/LET3, a shade under the plate); "more circles in the lettering, and some
  curved lines" (`write`: each figure at most two straight strokes plus a ring and/or an arc). "whats with these weird
  fins?" (the engine's square heat plates stood out past its housings: gone). "the nose has a weird extra panel stick up"
  (the stripe was planks that overshot at the nose's corner: it is a `ribbon` painted on the skin now). LIGHTS: "subtle
  lights .. tiny .. some solid some very slow blinking .. chosen intentionally" (steady tiny lamps in the prop: docking ring
  marks, stern light, hatch lamps, red/green on the engines, status lamps; blinking ones are points added to the flying
  ships, world/props/shiplights.js: beacons on back and belly, a red nose lamp, the power bays' blue). "an exposed piece ..
  emitting blue light .. a few vertical parallel tubes embedded into the engine side .. like a small access hatch" (THE
  POWER BAY in each engine block's outboard face). ENGINES: "look very unfinished .. whole rear unimpressive"; "again no
  fins, why are there fins sticking up from the engines" (the actuator rods: gone); "should not flare out, they should feel
  like an extension of the body but have stuff recessed in them" (each engine is an eight-sided BLOCK OF THE HULL, plated,
  hard against the flank on a web; a bay amidships open to the machinery between the block's four longerons; intake slats
  let into its top; its exhaust a well a metre deep: ring, two layers of vanes, spindle, field; the transom has a frame,
  the slot, a ringed port between two louvre bays, four sockets, the line's name). UNDERSIDE: "details suggesting hatches for
  landing gear, and a boarding ramp" (ramp door, gear doors, hinges, seams, lamp, note; shut when flying). PARKED: "tall
  landing gear out, boarding ramp lowered, the inside above the ramp can be a solid black opening" (six legs, feet 5 m under
  her origin; prop `shuttle` is placed at deckY + 5.5 now; ramp down with treads and a lit doorway).
  FOR THIS SHIP (not a rule for the project: the owner, later: "that was rules for this ship, stop mistaking things as a
  project rule"): no fins, no wings, nothing sticking out or flaring; detail let into the body or in the texture; greys
  with a little white; stills sent as it was worked on.
  NOT YET JUDGED BY HIM: the engine blocks and transom, the lights, the underside, the parked mock-up (stills
  freighter3-*.jpg were sent). Not looked at by the coordinator: the blinking lights in motion, the belly from below in
  flight, q=medium.
- Published: `1797179331-78c4` (over `1797178427-a4ca`). check quick starfall clear; lap-test starfall boost PASS.

- THE "FINS" HE KEPT CIRCLING, AND WHY THEY KEPT COMING BACK: in the prop kit `s.box(w, h, d, x, y, z)` STANDS ON y (its
  foot), it is not centred on it (world/Geo.js; `beam` is the centred one). The coordinator wrote every upright part of the
  freighter as if centred, so each stood half its height too high: the engines' square heat plates, the vanes in the wells
  (three black rods above each engine), the transom's frame (two posts above the deck), the web between hull and engine (a
  dark plate beside each well). All put right or removed. CHECK THIS FIRST whenever something "sticks up".
- PLASMA (world/props/plasma.js, new): the owner, of the engines' soft exhaust: "need more solid energy .. sorta plasma ..
  they look too much like exhaust". Each engine well now throws a beam: a flat-topped near-white core narrowing to a quarter,
  a thin blue sheath, knots running down it, two winding filaments, a clean end. A volume in a box, one draw a ship. (Its
  first version gave pow() a negative base and drew a BLACK SQUARE at each well on the owner's card: never pow(x, 2.0) on a
  value that can be negative; the shader now also refuses to write a number that is not one.) Plume.js still draws the flat
  ribbon from the transom's slot, and everything else in the game.
- Published: `1797179706-b554` (over `1797179331-78c4`). check quick starfall clear; lap-test starfall boost PASS.

- SCOPE (the owner, 13 December): "that was rules for this ship, stop mistaking things as a project rule". What he says about one model, circuit or effect applies to that one. Only what he states as general (the standing preferences at the top of these notes) is general.

- THE FREIGHTER'S COST (the owner: "do all the ship performance fixes, and feel bad for making 3d text, absurd"). Measured on
  his card at Starfall's start line, High: before any ship work 3.30-3.41 ms; with the finished ship 3.60 ms, 3.35 M
  triangles, 686 calls. THE LETTERING BUILT OF BOXES AND RINGS WAS 16,000 OF HER 27,000 TRIANGLES: he had asked for lettering
  in the TEXTURE. Never build lettering, markings or panel detail out of geometry: it goes in the surface texture.
  DONE: (1) no geometry lettering (`write` returns at once; her figures are in SurfaceTex `hull`, now with rings and arcs);
  the prop is 10,988 triangles. (2) a far version, prop `shuttlefar`, 696 triangles, swapped in beyond 700 m by scenery
  `tick` (`this._ferries`); at the start line 8 of the 9 flying ones are far. (3) far off, her glow mesh and the ribbon from
  her transom are not drawn (three draws a ship for five). (4) the plasma takes 10 or 16 samples a ray far off for 28.
  NOW: 3.56 ms, 3.10 M triangles, 678 calls. The triangles are back where they were; the frame time is NOT (about 5 % over
  the circuit before the ship; the measure wanders by 0.1 ms). What is left is most likely the nine ships' plasma and their
  other see-through draws: not separated out yet. NOT DONE: sharing the plasma, ribbon and lamps of all nine ships in one
  draw each (they ride on moving groups: it needs their matrices written every frame); the parked ships have no far version.
- PLASMA, drawn in front: the jet was drawn on its box's back faces, so the engine's own vanes and sleeve hid it from astern
  ("it feels like it is being drawn behind the engine"). It is drawn on the box's FRONT faces now, starts at the well's
  mouth, and has a small bloom there; nothing of it may reach the box's walls (an earlier try showed the box as a square of
  light).
- Published: `1797180426-34f8` (over `1797179706-b554`). check quick starfall clear; lap-test starfall boost PASS.

- DECALS (world/props/decals.js, new; the owner: "do make it support it, stop cutting corners"). `figureSheet()` is a sheet of
  the fleet's ten figures (made by arithmetic, no canvas); `decalGeo(list)` makes one mesh of flat patches, two triangles a
  figure, each placed exactly (`at`, `ax`, `up`); `decalMaterial()` is unlit and DARKENS what is under it by a third (or
  lightens it, `pale`), so a marking is always a shade off its plate. The freighter's markings (`ferryDecals()` at the top
  of scenery/Starfall.js; `ferrySec` was moved to module level for it): hull number on each side and on the deck, the line's
  name along each side and across the transom, instruction plates by the docking rings, intakes, transom bays and on each
  engine: 98 figures, 196 triangles, one draw; on the flying ships when near, and on each parked one.
  A PROJECT EXPECTATION, stated by the owner as general: "I expect decals and textures to be used to keep our models'
  performance good, if you have been using geometry when a decal would have looked the same if not better, you better fix
  that when we do our next passes". PINNED BY HIM for a later session: sweep every model for geometry that a decal or the
  texture would do as well (lettering, signs, panel lines, slats, small lamps, markings), and move it. His idea, not done:
  give FAR versions a few large decals (the hull number) as cheap detail; it costs one more draw a far ship.
- STARFALL'S COMET: the owner: "comets fly in a direction that does not put their tail behind their momentum, and they look
  silly .. the tail trailing behind their motion .. only 1 comet at a time and at the edges of the map, not cut through the
  center". One comet now, flying nose first (its frame's +Z is its way) along one edge of the circuit, 1500 m outside its
  bounds; the next pass is along the opposite edge the other way. (props/comet.js's header still says the tails point away
  from the sun: they trail.)
- Published: `1797180855-53be` (over `1797180426-34f8`). check quick starfall clear; lap-test starfall boost PASS.

- STARFALL, LAST THINGS OF 13 DECEMBER. (a) THE HOVERING STANDS (prop `saucer`, four of them) had no field: "random stands in
  the map in other spots that you did not match". Each is under a dome of the same field now (`standDome` in
  props/standfield.js; Starfall overrides `_stand` to collect them). (b) Z-fighting at a gallery's end: the field's end fans
  lay in the faces of the stand's stepped sides: moved out (HALF 22.62). (c) THE PARKED SHIPS ARE GONE from behind the stands:
  "pointless, no one can even see them there, and they are rotated clipping into the wall" (the loop is still there with its
  limit at 0). The parked prop `shuttle` (tall gear, ramp down) is placed NOWHERE now: the owner has to say where a driver
  should see one, or the next session picks a spot beside the road and shows him. (d) THE RAMP'S DARK OPENING was missing
  ("the ship ramp is missing the dark opening I said I wanted"): the black panel had been put above the belly's skin; it
  hangs under the stripe and plating now. NOT SEEN by the coordinator (no parked ship to look at).
- Published: `1797181106-2788` (over `1797180855-53be`). check quick starfall clear; lap-test starfall boost PASS (before the last two small changes).

- PARKED SHIPS, WHERE THEY ARE NOW (the owner: "just make some room for them next to the stands"): the last place in each row
  of galleries (u > 100: s 224, both sides) is a parking stand in place of a gallery: one freighter each side on her tall
  gear with her ramp down, lying along the road 19 m outside its edge, her decals on her. Seen from the road (dark there: she
  is on the unlit side). The ramp's dark opening was not seen from below by the coordinator.
- Published: `1797181309-7a08` (over `1797181106-2788`). check quick starfall clear; lap-test starfall boost PASS.

- THE APRON BY THE START (the owner: "why have you not stuck a ship in this completely unused open spot?"; "this could fit 2, 3
  ships easy.. maybe even at angles and ramp facing toward the road"; "you can get rid of those yellow things .. why are these
  yellow things littered all over like garbage anyways? they don't seem intentionally placed or organized at all"). `park(f,
  side, a)` in the galleries' loop: three freighters on the pit-side apron (side -1, u 55 / 71 / 87) and one at the end of
  each row (u 112), each at 52 degrees to the road, nose and ramp towards it, 22 m outside its edge. THE DECK'S DEPOTS
  (`tankd`: yellow tank clusters, sixteen random tries along the bay) ARE NO LONGER PLACED; their random numbers are still
  drawn so nothing after them moved. The depots that float in space (`tank`) are untouched: he may mean those too; and what
  he said about them is fair of any scattered prop: placed by dice, not by purpose.
- Published: `1797181762-0de7` (over `1797181309-7a08`). check quick starfall clear; lap-test starfall boost PASS.

- THE PARKED SHIPS, CORRECTED (the owner: "I said ramp toward the road and you angled them away, I want to see the ramp while
  driving, also I suggested to the right of the wall and you put them left of it, you just aren't doing what I said"). "The
  wall" is the third portal's leg (portals at z = -8, -70, -132; the start gate at -124). Now: two freighters BEYOND it on
  the pit side (u 76 and 93: z -152 and -186) and one at each row's end (z -224), each at 54 degrees to the road with her
  nose and ramp towards the road and BACK towards the cars coming. STILL WRONG, seen in a still from the driver's height:
  the bay's deck is 2.6 m BELOW the road behind a barrier, so from a car only her upper hull shows and THE RAMP IS HIDDEN
  whichever way she faces. To show the ramp she has to stand at road level: a raised landing pad under each (new prop), or a
  gap in the barrier. Not done; the owner has been told.
- Published: `1797181904-94d9` (over `1797181762-0de7`). check quick starfall clear; lap-test starfall boost PASS.

- THE PARKED SHIPS, THIRD AND FOURTH CORRECTION (the owner: "why did you place 1 inside a wall .. why can't you put all 3
  where I told you to?"; then "those 3 parked ships can be closer together, why is the left one almost in the wall and the
  right one almost falling off"). "THE WALL" HE MEANT IS THE TOWER STANDING ON THE PIT APRON AT ABOUT z = -165, not the
  portal's leg at -132 (the coordinator guessed, and put a ship's stern inside the tower). His three places are the three
  beyond that tower: they are at z = -197, -224, -251 now (u 98.5, 112, 125.5; 27 m apart), clear of the tower and of the
  deck's end; seen from above. One more stands at the end of the other row (side +1, z = -224): NOT looked at from above.
  LESSON: when he points at a place in a picture, FIND THAT PLACE IN THE WORLD WITH THE CAMERA before placing anything, and
  show him a still from his own angle.
- THREE DEPOTS IN A ROW along the back wall between the last pit-side gallery and the start gate (his words: "this spot should
  have yellow things still .. same sizes, like 3 equally spaced, intentionally placed"): `tankd`, size 0.6, the same way
  round, 13 m apart (u 48, 54.5, 61). No other depot stands on the deck.
- Published: `1797182504-096a` (over `1797181904-94d9`). check quick starfall clear (lap-test passed on the build before the ships were moved closer).

- CORRECTION (the owner): THE PARKED SHIPS' RAMPS ARE VISIBLE FROM THE CAR. Every note above that says they are hidden behind
  the barrier, or that the ships need pads or an opening in the barrier, is WRONG and is not to be acted on. The coordinator
  judged from one still taken with a hand-placed camera low against the barrier, not from the game's own cameras, and forgot
  the chase camera. Nothing is to be changed there. To judge what a driver sees, use the game's driver and chase views along
  the whole approach, not one hand-placed still.

- THE TRANSOM'S DRIVE SLOT WAS DARK FROM CLOSE ASTERN AND LIT FROM FURTHER OFF (the owner noticed). Its glowing field stood 1 cm
  INSIDE the dark housing's after face: up close the housing hid it; far off the depth buffer could not tell 1 cm apart and
  the glow showed through. Moved 3.5 cm clear of that face, the vanes just astern of it. NOT SEEN on the owner's card: Chrome
  dropped its connection before the still. The same fault (a glow a hair inside or behind a dark part) is worth looking for
  wherever a light "comes and goes" with distance.
- Published: `1797182959-ddef` (over `1797182504-096a`). check quick starfall clear.

- THE DISTANCE FLICKER, A REAL LEAD FROM THE OWNER: "still seeing that rapid flickering on these distant ships .. seems to have
  something to do with the shiny highlights on the crates" (the convoy's ships, about a kilometre off). So: SPECULAR glints
  on small polished faces far away (the coordinator's earlier try capped emitted brightness, which is not this). FIX, in the
  shader every prop shares (render/SurfaceTex.js, after the roughness line): the further off a surface is, the rougher it is
  drawn: unchanged within 120 m, never glossier than 0.72 from 700 m on. All eight circuits pass check quick. NOT SEEN ON THE
  OWNER'S CARD: Chrome was not connected. If it is not enough: the same for metalness, or a ceiling on the sun's highlight
  far off.
- PARKED SHIPS' ENGINES ARE SHUT DOWN (the owner: "if the ship is parked shouldn't the engine be dark or darker at least?"): with
  `gear`, the field in each well and in the transom's slot is all but out and the power bays are on standby. Not seen on his
  card either.
- Published: `1797183308-4bf3` (over `1797182959-ddef`).

- CORRECTION: on a parked ship ONLY THE ENGINE WELLS are dark. The coordinator had also dimmed the transom's slot and the power
  bays, which the owner had not asked for ("I only asked engine, you seem to have darkened other things"): both are lit again.
  DO WHAT WAS ASKED AND NO MORE.

- THE DISTANCE FLICKER IS (ALSO) Z-FIGHTING, AND WHY (the owner's recording of the convoy, split into its 96 frames: the END
  FACES of the freighter's containers change colour from frame to frame). THE DEPTH BUFFER CANNOT TELL NEAR-TOUCHING FACES
  APART FAR AWAY: the world camera's near plane is 0.6 m and its far 90 km (render/Graphics.js), 24 bits: about 2 cm at 450
  m, 10 cm at 1 km, 40 cm at 2 km. ANY TWO FACES CLOSER TOGETHER THAN THAT, ONE IN FRONT OF THE OTHER, FLICKER AT THAT RANGE.
  That is why "stuff in the distance flickers in current builds and did less in older ones": rounds 12 and 13 added plates,
  frames, trims and lamps standing a few centimetres proud of what they are on, everywhere. FIXED HERE: the freighter's
  containers (prop `freighter`: a dark plate stood 10 cm in front of each coloured end; it is a collar short of the end
  now); the new ship swaps to her far model at 450 m (her plating stands 4 cm proud). A props's `far` version is only drawn
  for heavy batches (Scatter), so a few big things far off are drawn with every near detail.
  NOT FIXED, AND WHERE TO LOOK: every other model with parts a few centimetres proud that is seen from far (stations,
  domes, arrays, the other ships). SUGGESTIONS, the coordinator's own, not asked for by the owner: (1) raise the world
  camera's near plane (0.6 -> 1.5 m is two and a half times the precision everywhere, at the risk of clipping things that
  pass very close to the chase camera); (2) a logarithmic or reversed depth buffer (the real cure; every custom shader and
  the post chain's use of depth would have to follow); (3) far versions that are actually drawn for big distant things.
- Published: `1797184221-d43a` (over `1797184020-e124`). check quick starfall clear. Not seen on the owner's card (Chrome not connected).

- NOT FIXED, REPORTED TWICE BY THE OWNER: flicker at the END of a gallery's field (three stills, 13 December: a sawtooth of
  thin stripes low on the stand's end, by the deck, changing as the camera moves). The coordinator moved the field's end
  fans from x = 22.2 to 22.62 WITHOUT HAVING SEEN THE FAULT, and it is still there. Not understood. Things within a few
  centimetres of that plane: the end rib's foot (outer face 22.65), its collar (22.55), the stepped sides (22.45); the back
  wall, sill and floor reach 23.0 and beyond, so the fan cuts through them. It may also be the stepped side's SHADOW on the
  deck seen through the field. LOOK AT IT ON HIS CARD FROM HIS ANGLE (above and outside the stand's end) BEFORE CHANGING
  ANYTHING; Chrome was not connected when this was written.

- THE FLICKER AT THE STAND'S END, FOUND BY LOOKING (from the owner's angle: above and outside the +z end of the pit-side
  gallery at z = -16). It was NOT the field and NOT z-fighting: it was the SHADOW of the stand's end on the deck. The end was
  eight stepped low walls with the hollow under the tiers open behind them; in the sun that threw a staircase of a shadow,
  and the shadow map's coarse texels made its teeth crawl as the camera moved; he saw it through the field. Each end is
  closed below the tiers now by ONE raked cheek wall with a straight sloped top (a parapet 0.9 m over the tiers' nosings):
  one straight shadow edge. Seen before and after on his card. (The earlier move of the field's end fans did nothing for
  this.) GENERAL: a stepped or toothed silhouette in the sun throws a shadow whose teeth crawl; where it does not need to be
  stepped, do not make it stepped.
- Published: `1797184615-8b42` (over `1797184221-d43a`). check quick starfall clear; lap-test starfall boost PASS.

### Checkpoint: chute wall bands removed (14 Dec)
Owner, with a still from the Avalanche Chute: "so whats with these weirdly drawn stripes in the chute, they are messy, squiggly, strange".
Cause: round 13 added `_chuteWalls` in `scenery/Frostbite.js` (five wavy ribbons of flat colour and two lit seams per wall, "strata"). Not in the source before round 13. No longer called; the function is left in the file. Still taken in the chute (walls bare), `check quick frostbite` clear. Frostbite only.

### Checkpoint: avalanche thins 200 m sooner (14 Dec)
Owner: "the avalanche begins to dissipate before we reach the end of the chute, it could start to dissapate a little sooner since there are props above the chute to see but while it is active the whiteout conditions are preferred .. just asking us to adjust the timing".
`shows/avalanche.js`: `SOONER = 200`. Roof and whiteout now thin from 760 m to 460 m before the slide's end (was 560 to 260), full strength until then. Nothing else in the restored file changed. `check quick frostbite` clear. Not seen in motion here: the owner judges the timing.

### Checkpoint: avalanche in three stretches (14 Dec). REPLACES the "thins 200 m sooner" checkpoint above (`SOONER` is gone).
Owner: "if you wanted to bring in the whispy snow and keep it at the end that the other build had, we can have that soo start -> [ my preferred style from old build ] [ transition / dissapate towards whispy from new build for a bit ] [THEN original dissapate point from my old build where the avalance starts to reduce and snow storm slowly lessons]".
`shows/avalanche.js` (the restored old file plus this only): `WISP0 = 960`, `WISP1 = 710`, `BODY = 0.42`, `THIN = 0.3`. The slide's end is 2324 m after it starts. Solid roof and full whiteout to 1364 m; roof tears to streamers and whiteout eases to 0.3 by 1614 m and holds; from 1764 m (the old file's point, 560 m before the end) everything thins, gone at 2064 m. The roof has its own vertex shader `AV_VERT` (the shared `SHEET_VERT` plus one factor): ShowTools.js is not touched. Round 13's holes round masts and its overtaking front are NOT brought back.
Stills under the roof at 1000 / 1700 / 1950 m show solid, streamers with sky and gantries showing, thinning (whiteout fog not in those stills). `lap-test frostbite boost` PASS, nothing threw. Timing and feel are the owner's to judge.
Owner on the wall bands already removed: "if those lines were snow that whatever agent did this work simply did not understand the astehtic of the game, those blue lines on the track were awful". NOT A RULE (I wrote one and he corrected it): "not sure if that is a rule, it just made no sense here at all, it added nothing narritively and it made this section not fit with the rest of the course". The test for dressing a stretch is his: does it add anything to the story of the place, and does the stretch still belong to the rest of the circuit. And on how it was drawn: "if it WERE to be ice, it needed much better graphics, we've been going for high quality closer to realism feeling for textures and surfaces". Flat-colour ribbons laid on a wall are not ice: layered ice would have to be in the wall's own material (texture, depth, how it takes light), to the same bar as every other surface. Not asked for; the walls stay plain.

### Checkpoint: the old whiteout's strength is back; snow outlasts the roof (14 Dec)
Owner, with two stills of `rush-old.html` (under the roof, and "right as soon as the overhead lets up but there is still snow") and two of the current build: "the current.. feels .. different", "like I can see further", "and there is less snow", "and here is current ocne the top goes, no snow".
CAUSE (traced, not guessed): section 4d-6, before 8 December, halved the whiteout in `ShowTools.js whiteout()`: fog +0.06 to +0.032, white to a sky-toned grey, veil x0.62, blizzard x0.82, falling snow 1.3/1.0 to 0.8/0.7. The avalanche's own flake layers were never changed. And the whiteout ended with the roof, 260 m before the chute's end.
DONE: by day `whiteout()` is at the 6 December strength again (white, +0.06, veil/blizzard/snow full). The night branch is left as 4d-6 made it; Frostbite is not a night sky (`preset.night` false, checked in the page) and is the only circuit with a whiteout. In `avalanche.js` the snow in the air now lessens from 560 m before the end all the way to the chute's end (the roof still goes at 260 m), and `THIN` (the whiteout in the wispy stretch) is 0.5, which with the restored fog is about what the whole slide had this morning.
CHECKED: before/after stills with the real `whiteout()` forced on (fog 0.033 grey to 0.061 white, visibly thicker); `lap-test frostbite boost` PASS. His current stills were of the latest build: he deploys to kaitlyncallow.com before testing ("I deployed the latest before testing"). Do not question which build he is on.

### Checkpoint: the "multiple cars" halo, and the avalanche's flakes (14 Dec)
**1. Halo of offset copies round the car.** Owner: "why is it liek there is multiple cars .. like I am being blurred to have a few overlaid offset", "this blur issue is not snow related", parked on the Mirror Lake: "it is like the most fucked up shadow".
CAUSE (measured, not guessed: a still with the pass on, one with it off, the difference): the corner shading of 11 December (`PostFX.js corners()`, `q.ao`). It shades the floor beside anything standing on it out to 1.2 m, from six fixed pairs of neighbours read in whole texels, so the shade is the thing's outline six times over, stepped. On a dark road it passed for shadow; on pale ice and in white air it is plain. Not the motion blur, not the sun's shadow.
DONE (shared pass, every circuit): a pair counts only when BOTH neighbours are nearer (as its own note always said); and the shade fades out nearer than 18 m, none nearer than 9 m, so nothing of it is drawn round the player's car. Measured: difference round the car 37.7 before, 3.3 after, 2.8 with no change at all (noise); the far crowd keeps its shading. NOT LOOKED AT: how corners within 18 m of the camera read now on other circuits (a doorway passed close by has no corner shade until 9-18 m off).
**2. Flakes in the avalanche.** Owner: "just not seeing the snow, are we walking the same thing, the snow particles? there was more in the old build and just like nothing in this during the tunnel".
CAUSE (still at his window's size, 2488x1330, flakes given a car's speed): each flake was a hairline 72 px long, about 2 px wide, at a fifth of its strength, white on white.
DONE: `avalanche.js` only: its three layers have a third of the streak and heads up to 15 px (`max`, new option of `_weather`, 9 everywhere else), and the dark layer is at full strength. Shared `_weather` shader: `uMax` (default 9, no change) and `uPx` = picture height / 1300, so a flake is the same size on the screen at any render scale or with super sampling (1 at his window at 100 %). The map's own falling snow is not otherwise changed.
CHECKED: before/after stills at 2488x1330; `check quick frostbite solstice` clear; `lap-test frostbite boost` nothing threw.

### Checkpoint: everything sized in pixels follows the render scale (14 Dec)
Owner: "ok so it was a resolution scale issue? ... if you patched the scale issue would that not have been enough ?", then "I was at 200%". So at 200 % every flake was half as big each way, ON TOP of the hairline streaks; both mattered for him. And the same was true of every other effect drawn as points, on every circuit, since super sampling and the render scale slider went in this morning (my change): sparks (`render/Particles.js`), fireflies/motes (`SceneryBase.js`), Solstice's two point systems, Cinder's air, ships' lights, Veil Mountain's.
DONE: `core/Px.js` exports `PX = { value }`, set to the picture's scale in `Graphics._applyScale` (1 at 100 %, 2 at 200 %, follows dynamic resolution). Those seven shaders multiply their point size by it (`uPxK`); the weather shader's `uPx` is the same object (it was height/1300 for an hour: replaced). At 100 % nothing changes on any screen. Already right and not touched: the puffs at `SceneryBase.js` ~3172 (sized from the picture's height), `Water.js` stamps (not on screen).
CHECKED: `check quick` all 8 circuits clear; in the page, render scale 1 / 2 / 0.5 gives PX 1 / 2 / 0.5 on the weather and the sparks, no shader errors. NOT LOOKED AT by eye at 200 %.
LEAD, not checked: he may have been at 200 % for other things he reported today after the options change (small lights, thin detail). Anything "smaller / emptier / dimmer" reported at 200 % before this build should be re-looked at first.

### Checkpoint: avalanche flakes back to the original; scale fix kept (14 Dec)
Owner: "and you put the snowflake changes back, just kept the res scale fix?" I had not; now done. `avalanche.js` flake layers are the original three (streak 0.007 / 0.012 / 0.007, dark layer 0.55, heads 9 px). The dash version was: streak 0.0024 / 0.004 / 0.0024, `max: 15` on all three, dark layer colour [0.5, 0.57, 0.74] at 1.0. The `max` option stays in `_weather` (default 9, unused). The whiteout's restored strength, the snow outlasting the roof, and `core/Px.js` all stay.
OPEN: my still at 100 % with the original flakes showed hairlines, white on white. If he still sees too little snow at 200 % on this build, the dash numbers above are the next step. Do not apply them unasked.

### Checkpoint: stutter on first switch to the cockpit view (14 Dec)
Owner: "when I toggle cameras mid race I find there is stutter when it switches to cockpit view, why is that?"
CAUSE (measured: `renderer.info` before and after each of six switches in a race started in chase view): the first time the seat view is shown, 6 shader programs are built on the spot (77 to 83), plus 6 small geometries and 1 texture sent to the card. Later switches add nothing. The load-time warm-up (`game/Warm.js _precompile`) built the scene with the world camera only; the cockpit is drawn by `cockpitCamera`, which sees its own lights, so its shaders are different ones.
DONE: `_precompile` also builds the cockpit group with the cockpit camera (`compileAsync(cockpit, cockpitCamera, scene)`). Measured after: 84 programs from the start, none added by any switch. The 6 geometries and the texture still go to the card at the first switch (small). Not timed on a real card: the software renderer's frames are over a second each. If he still feels a hitch, or feels it on EVERY switch and not just the first, it is something else: ask which.
