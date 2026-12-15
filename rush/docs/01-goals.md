# Goals and intended behaviour

What the game is, its world, and what it must do. These were sections 1 to 3 of the old HANDOFF.md, written in early
December. On 15 December 2026 every statement was checked against `src/` and the newer documents, and the file was put right
where the code or a later quotation of the owner's proves a change. The goals and each circuit's story are the owner's: they
were NOT rewritten. Where a line could not be checked it says "not verified"; where a story line is kept as it stood and may
have moved, it says "(early December wording; confirm with the owner)". Where a circuit file or `02-owner-rules.md` says
otherwise, they are newer and win.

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

Said since, and to be read with the brief (the owner's words are in `02-owner-rules.md`): the look he is going for is near
photo realism in textures and surfaces, not arcade; every circuit has a story and every prop decision stems from it; the
crowds and figures of this universe are not humans only; animals must move as animals.

## 2. World and narrative

Once a year four worlds set everything else aside and settle it on the road. That line is the
tagline; the strapline under the logo is the four worlds' names. The small text above the logo
must not repeat the logo.
(In the code: `LORE` in `src/game/districts.js` holds both. The strapline is drawn as the small line inside the logo block, on
the loading screen and the main menu; the tagline is the main menu's.)

Each world has two circuits: one in its showpiece country (the Crossroads Cup, which replaced the Concord Cup) and one a
long way from the grandstands (the Frontier Cup, which replaced the Outlands Cup: see the note under the table). The two on a
world share the planet and nothing else: a different hour and sky, a different palette, a different prop kit, and a hook the
other does not have.

There are eight circuits. Ids and names are from each layout's `meta` in `src/track/layouts/<id>.js`; cups from
`src/track/cups.js`. Look and Signature are the owner's story as written in early December.

| Circuit (id) | Cup, round | World | Look | Signature |
| --- | --- | --- | --- | --- |
| Solstice Circuit (`solstice`) | Crossroads 1 | Halcyon, an ocean moon | golden hour, warm stone, amber and cyan | loops over a lantern-lit bay, a city crossed on the ceiling, a cannon |
| Frostbite Peaks (`frostbite`) | Crossroads 2 | Boreas | polar twilight, snow, timber, aurora | black ice, an avalanche chute, a summit under the northern lights |
| Cinder Crown (`cinder`) | Crossroads 3 | Kessra | ash sky, cool grey basalt, vivid lava | the rim of a live volcano, a dark cave of glowing geodes and lava falls |
| Starfall Station (`starfall`) | Crossroads 4 | High Orbit | no ground, station hardware, violet and teal | a ring city above Maelor, a storm giant, gravity flips |
| Jade Rapids (`rapids`) | Frontier 1 | Halcyon, inland | the morning after rain: emerald, jade water, teak, coral blossom | the road runs in a river and goes straight up the waterfall; a log flume; a leap off a second falls; a wall ride behind a third |
| Leviathan's Wake (`wake`) | Frontier 2 | Boreas, the sea ice | midnight sun: rose and apricot light, lilac ice, painted timber | a tube through a berg, hops over open water with whales going over the top, a frozen breaking wave ridden inside the curl, an icebreaker's deck |
| Obsidian Deeps (`deeps`) | Frontier 3 | Kessra, the highlands | dusk: violet slate, rose plaster, green copper, amber windows | off the mesa into a canyon with a town in its walls and a river of fire in the bottom; wall then ceiling; out on the updraft |
| Dreadnought Run (`dreadnought`) | Frontier 4 | High Orbit, the fleet | red and gold nebulae, gunmetal, cream and signal red | off a carrier's catapult, down a battleship's gun deck while she fires, once round the outside of her hull, out of her bow gun onto a cratered asteroid |

What has provably changed under that table since it was written:
- THE FOUR FRONTIER ROWS were written for the Outlands Cup's circuits: Monsoon Falls, Leviathan Sound, Obsidian Narrows and
  Broadside Belt. Those four layouts are deleted. `cups.js` says the Frontier Cup "replaced the Outlands Cup, whose four
  circuits were its first drafts and are gone; their worlds live on as the parents of these four". Each Frontier circuit is a
  NEW lap in its parent's world (the scenery classes `Rapids`, `Wake`, `Deeps` and `Dreadnought` extend `Monsoon`, `Leviathan`,
  `Narrows` and `Broadside`), not the old lap renamed. So the Look and Signature in those rows are the parents' (early December
  wording; confirm with the owner). The owner's brief for each Frontier circuit is in `03-circuits-and-cups.md`, and each
  circuit's file has what he has said since.
- Each landmark in a Signature was looked for in today's layouts, and all but one are there: Solstice's cannon (The Cannon),
  Frostbite's Blackice Bend, Avalanche Chute and Summit Spiral, Cinder's Caldera Ring and Glowstone Deep, Starfall's Docking
  Ring and Gravity Flip, Rapids' Skyfall, Log Flume, The Leap and Veil Wall, Wake's Blue Room, the hops with the breach, The
  Great Wave and The Icebreaker, Deeps' Drop and Updraft, Dreadnought's Catapult, Gun Deck, Keelhaul and Bow Gun.
- THE ONE THAT IS NOT: Obsidian Deeps' "wall then ceiling". The circuit was rebuilt from nothing on 9 December to a brief of
  his that the notes record as no upside down, no loops and no corkscrews (recorded, not quoted), and today's layout has
  none. Its story should be rewritten with him: `circuits/deeps.md`.
- Solstice Circuit is always played at NIGHTFALL now (`skyDefault: 'dusk'` in `world/scenery/Solstice.js`). The owner, 13
  December: "I love the map 1 of prix 1 in this time of day can we just make this the default". "Golden hour" above is the
  early wording. His later words on how its night should be lit are in `02-owner-rules.md` and `circuits/solstice.md`.
- Leviathan's Wake has a landmark the row does not name: the Colossus, a leviathan a third of a mile long lying under the
  viaduct with its head up beside the jump (`world/Colossus.js`; `circuits/wake.md`).

Lap lengths today, from the layouts (`node tools/flex.mjs <id>`): Jade Rapids 9.0 km, Cinder Crown 10.0, Dreadnought Run 10.1,
Leviathan's Wake 10.3, Frostbite Peaks 10.7, Starfall Station 10.8, Obsidian Deeps 12.5, Solstice Circuit 15.0. (The early
text said 7.0 to 8.7 km: that was the first cup.) Each lap is divided into named districts. Entering one shows its NAME only:
the one-line blurb is still in the data but is no longer shown (the owner, 14 December: "I need level descriptions cut, names
only"). District lists are in `src/game/districts.js` for Solstice and in each world's `WORLD` export in
`src/world/scenery/<World>.js` for the others. Jade Rapids and Dreadnought Run take theirs unchanged from their parent worlds
(`Monsoon.js`, `Broadside.js`), so some of their district names are the old laps'.

Things that are meant to stay unique to one world:

- Crystal geodes belong to Kessra. The early text said "Crystal geodes and the cave belong to Cinder Crown only": that is
  stale. Obsidian Deeps, on the same planet, has crystal and split geodes all through it, and the owner asked for them there:
  on 11 December he faulted its surface houses for having "no crystal / geode details" and said of a crystal on a roof that
  "it should be emitting some light" (`geodecrown` and `geodeeye` in `world/scenery/Deeps.js`). No other world has them. The
  cave of geodes (Glowstone Deep) is still Cinder Crown's alone. The
  second-cup circuits have tunnels of their own: clear blue ice on Boreas (the Blue Room), an ore seam on the asteroid (the
  Borehole; not verified that it reads as an ore seam). Neither has crystals. Halcyon's pipe section is the Armillary: great
  brass rings with paper lanterns drifting round them. (Since 14 December its barrel's wall is a tinted moving field, by his
  decision: `circuits/solstice.md`.)
- Each world has its own palette and its own prop kit. Reusing a theme or a set piece across
  worlds has been called out as a mistake before.

**The Grand Prix** is four races, one per world. There are two cups: the **Crossroads Cup** (it plays for the chalice with
loops for handles and a ringed sun, which was the Concord Cup's) and the **Frontier Cup** (it plays for the design called
`tworoads`: two roads leave one plinth, wind round each other all the way up and part at the top). The Outlands Cup's trophy (a
twisted spire with a road wound round it, a ring on edge and a wayfinder's star inside it) is kept in `render/Trophy.js`,
unused. Cups must not be named after the game. Each cup has its own 3D trophy design.

**Cars.** One per world, visual only, identical handling: Sunchaser (Halcyon, a conventional
racing car), Snowglobe (Boreas, a glass-ball cockpit on a sled), Firebrand (Kessra, three rocket
engines in a triangle), Wishbone (High Orbit, a U with a wheel at each tip and one at the back).
The volcanic world is KESSRA (it was Pyre; renamed by the owner, 15 December: "pyre nees a better name too on the nose", then
"Kessra"). Shown to players as MAELOR HIGH ORBIT (the Wishbone's world, Starfall's and Dreadnought's labels: "like it could be Maelor
High Orbit instead of just high orbit"), and as just MAELOR in the line of four worlds under the logo on the loading screen and
the menu ("loading screen can just be maelor", "and menu"). The docs keep High Orbit for short. High Orbit is the station and fleet circling MAELOR, the storm giant (named by the owner, 15 December: "Maelor"; the name is
not shown anywhere in the game yet).
(The four names and worlds are `CARS` in `render/CarModel.js`. The shapes were not re-looked at. The car's shape, colours
and cockpit nose are the owner's call only.)

## 3. Intended behaviour

Checked against the code on 15 December where a reading of the source can settle it. A line with a remark was looked up. A
line with no remark is the early December text, kept: it is intent, nothing found contradicts it, and it was not confirmed
one by one. "Not verified" means only that: nobody ran the game for this pass.

### Boot and loading
- Fonts first: no interface at all is shown until the menu's fonts are in (or ten seconds have passed), and the game loads
  behind that. The owner, 14 December: "load the fonts before showing the game loader, I hate seeing fonts pop in during
  loading.. do not show any loading ui for the fonts". Then the loading screen, then "Press any key to start".
- The first load is ONE circuit's worth, however many circuits there are. The early text said everything slow, the shaders of
  every world included, belongs behind the first loading screen: that grew with every circuit and was changed on 8 December.
  Now the other worlds are prepared after the game is up: a slice a frame behind the menu where the browser can compile
  shaders quietly (Chrome, Edge), and behind loading screens only where it cannot (Firefox, the owner's browser). See
  `04-engine.md` 6.6 and `shared/firefox.md`.
- The circuit behind the menu at boot is a random one, and Select Course opens on it.
- No loading tips and no circuit descriptions on the loading screen: names only (the owner, 14 December).
- Music fades in from silence starting at its first note. It must never arrive at full level,
  including after any gap. Nothing but music can sound on the menu: the cars' sound loops exist only during a race.

### Main menu
- Items: Grand Prix (may keep its own colour: it is gold), Select Course, Garage, Options, Controls.
- A race runs behind the menus at all times.
- Rows react to the mouse only on hover. Keyboard and controller use a separate "selected"
  state. Both must work; the UI tracks which was used last. Hovered or selected rows on the
  main menu grow and stand out.
- Left and right arrows on a row are clickable in both directions, and never move as the value changes.
- NO RECORDS ON THE MAIN MENU (the early text had them near the top). Under the buttons there is the camera-view toggle and
  the chosen car, turning; the car opens the garage. Best laps and scores belong to the circuit and cup screens. No controls
  hint on screen (not verified).
- The title must fit: nothing in the logo may be cut off at any window size.
- The primary action on any screen (Start) must stand out from the rows around it.

### Grand Prix
- **Grid:** one square per cup (six squares). Empty squares are a plain dark gradient: no "coming soon", no
  placeholder cups. An unwon cup shows its trophy as a flat single-colour silhouette (not grey
  shading), still animated. A won cup shows the best trophy earned at the difficulty currently chosen. A cup's card shows
  its four circuits' pictures side by side.
- **Choosing a cup** may put up the ordinary loading screen first, while its circuits are prepared at full speed and its
  first circuit is put behind the menu. If there is nothing to prepare the cup's screen opens at once.
- **Cup screen:** four rounds in a row, a gap, then Start, Difficulty, Laps, Back in that order.
  Laps defaults to 1. One large trophy on the right half on desktop (silhouette or best earned).
- **Previews:** the cup's rounds take turns behind the menu, in order, with a glowing outline on
  the one showing. A round is also a button: clicking it puts that circuit behind the menu at once (the early text said
  there was no click to jump). A map only appears once it is fully prepared. Preparation must not disturb what is on screen
  (`04-engine.md` 6.6). The preview camera is high, wide and slow so the place is visible; the main menu's own cameras are
  unchanged.
- **After each race:** one centred screen. The big pulsing finishing position at the top, then
  two tabs: "This race" first, switching by itself to "Grand Prix" after a moment because the
  championship is what matters. Rows arrive staggered. Cars in the rows rotate, all at the same
  angle. The Next race button is there from the start. (Not verified beyond the screen and its button existing.)
- **Cups:** Crossroads first (the showpiece four: wide, with branching routes, open areas, moving obstacles, one
  secret and one set piece each), then Frontier (the same four planets, elsewhere on them). Written down in
  `track/cups.js` and nowhere else.
- **Scoring:** 15, 12, 10, 8, 6, 4, 2, 1. First, second or third overall earns gold, silver or
  bronze. Gold should look noticeably fancier.
- **Trophies** are always live wherever they appear: slowly rotating, bobbing very slowly, at a
  slight angle, shiny, with sparkles that may flare past the trophy's edge.

### Select Course
- A grid of the circuits' pictures in rows by cup (a circuit in no cup goes in a "More circuits" row), the chosen circuit's
  card, then Mode (Standard race or Time trial), Laps, Difficulty, Start. Time trial is a mode here, not a main-menu item.
  The chosen circuit comes up behind the menu. The card shows the circuit's name and place, not its description.

### Garage
- Title only, no tagline. Four large car pictures in the current paint as the car buttons, set
  apart from the paint swatches. Paint is chosen by swatch only.
- The chosen car floats beside the menu, slowly spinning, vertically centred, flames lit. It can
  be dragged with mouse or finger and coasts back to its own spin. It must not be see-through.

### Options and Controls
- Options, as the owner set them on 14 December (`02-owner-rules.md` Part B; state in `shared/ui-hud-audio.md`): graphics
  quality with an info box saying what the chosen quality does; "Lower quality to maintain performance"; dynamic resolution
  on or off; super sampling when it is on; a render scale from 50 % to 200 % when it is off; motion blur, bloom and camera
  shake on or off; field of view; master, music and effects volume; auto accelerate. No speed units.
- "Controls" on PC, with rebinding for keyboard (two keys per action) and controller (one
  button). Touch devices get a diagram instead. Menu navigation keys are fixed.
- There is no time-of-day selector. Every world but Halcyon has a sky of its own. Solstice Circuit, whose sky is a time of
  day, is always played at nightfall (above). The game still rolls a time of day at each visit, but as the code stands no
  circuit uses it unless a debug link pins one (`#tod=`).

### In a race
- First person is the default. Each car has its own view from the seat with nothing in front of
  the eye line; the front wheels are visible and steer.
- Boost-strip chevrons point in the direction of travel. Boost pads and launch ramps are light on the road, holograms, never
  built objects (the owner, 13 and 14 December).
- Night is properly dark so emissive lights carry the scene, and cars have headlights. His later words: "the fun of a night
  map is it being kind dark but there being lights in the level design making it bright in areas, a general ambient brightness
  is lazy and terrible game design". By day the headlamps come on only where the place is dark: see `NEXT.md` and
  `issues/headlamps-by-brightness.md` for where that stands.
- The HUD is trimmed (the owner, 14 December): no trick popups, combo, score, boost-key reminder, player list or description
  under a location name; BOOST is written in the meter. The code behind them stays.
- On finishing: the car drives itself, the music rises, effects dim, and the scene behind the
  results darkens slightly. Score screens are quiet, and Escape can never lose one.
- Mix while racing: engine a little lower, music a little higher than in the menus.

### Life in the world
Anything that represents life or would move in the real world should move, at least a little.
"Less is more, but more than nothing."

THAT LINE IS THE EARLY ONE, AND FOR ANIMALS IT IS NO LONGER THE BAR. On 14 December the owner made it a rule that animals move
as animals: "you keep giving me animals that are basically statues and it is pissing me off"; "honestly like 90% of the animals
fail that ruel today". An animal that only bobs, slides or turns on the spot is not done. `shared/animals.md` has the rule and
the method.

The early text went on to list what moved at the time. It is kept as a record of what was built, not as a list of things that
pass, and it has not been checked item by item against today's circuits: chimney smoke, flapping wings, swaying trees,
breathing mammoths with swinging heads and trunks, a waving yeti, waddling penguins, pulsing jellyfish, turning windmills,
bobbing boats, rocking gondolas, flickering fires, running lava, tumbling debris; and on the second cup's circuits leaping
fish, a water wheel, macaws and dragonflies, breaching whales, a sweeping lighthouse, kites, steam vents, spinning whirligigs,
balloons, gliders, lantern strings, radar dishes, patrolling fighters, and guns that fire. Known to be gone or changed since:
the lighthouse and the kites (the owner said of the sea-ice circuit that kites on an ice world and a lighthouse with no water
make no sense, and Leviathan's Wake has neither), balloons on Obsidian Deeps (he did not want them on a hot planet), and the
whirligigs there, which are crystal orreries now ("the theme of the map is not wind").
Cloth flutters, and every flag on a world streams the same way because the wind has one direction.
