# Goals and intended behaviour

What the game is, its world, and what it must do. (Sections 1-3 of the old HANDOFF.md, written early December; where a circuit file or `02-owner-rules.md` says otherwise, they are newer and win.)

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
