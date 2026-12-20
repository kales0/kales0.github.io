# Solstice Rush

A stunt racer, driven from the cockpit or from behind the car, that runs in the browser from one self-contained HTML
file. Eight circuits in two cups. A cup
is a Grand Prix played for a gold, silver or bronze trophy; any circuit can also be raced alone from Select Course, as a
standard race or a time trial. The roads have vertical loops, corkscrews, ceiling runs, full pipes, wall rides and jumps,
other routes to find, and one set piece (a "show") per circuit. Sky, worlds, textures, cars, sound and music are made by
code when the game runs; the one stored picture is each circuit's still on the course select screen
(`src/ui/thumbs.js`, made by `tools/thumbs.mjs`).

| Cup | Circuit | id | Place | Sky | Show |
| --- | --- | --- | --- | --- | --- |
| Crossroads | Solstice Circuit | `solstice` | Halcyon | nightfall (`dusk`) | `serpent` |
| Crossroads | Frostbite Peaks | `frostbite` | Boreas | `aurora` | `avalanche` |
| Crossroads | Cinder Crown | `cinder` | Kessra | `ashfall` | `dragon` |
| Crossroads | Starfall Station | `starfall` | High orbit | `orbit` | `convoy` |
| Frontier | Jade Rapids | `rapids` | Halcyon | `monsoon` | `spouts` |
| Frontier | Leviathan's Wake | `wake` | Boreas | `midnightsun` | `breach` |
| Frontier | Obsidian Deeps | `deeps` | Kessra | `emberdusk` | `deeps` |
| Frontier | Dreadnought Run | `dreadnought` | High orbit | `armada` | `broadside` |

Each world's sky is set in its own file under `src/world/scenery/` (`WORLD`). Solstice has no sky of its own: it is
always played at nightfall (`skyDefault: 'dusk'`) unless a debug link names another time of day. `node tools/circuits.mjs`
lists what is in the game now.

The owner's rules for any work on the game are in `docs/02-owner-rules.md`.

## Build and run

    npm install
    node tools/build.mjs                                   # -> dist/index.html, minified
    node tools/build.mjs src/main.js dist/dev.html --dev   # unminified

Open `dist/index.html` in a browser. The build first runs `tools/registry.mjs`, which writes the index files of the
circuits, worlds, kits and shows from what is in their folders.

## Where things live in src/

    main.js         the game and its worker threads (one script: with no page it is a worker)
    Game.js         owns every system, runs the fixed-step simulation and the frame
    core/           Settings (quality levels, saved options), Input (keyboard, gamepad, touch), Benchmark (first-boot
                    GPU test), Jobs (worker threads), Slice (time slices for long builds), Px, math
    jobs/           index.js: the jobs a worker thread can run
    track/          cups.js (the cups), layouts/ (one file per circuit; kit.js holds shared road pieces), tracks.js
                    (gathers circuits and cups), TrackBuilder, Track, Routes, Section, Carry, constants
    physics/        Vehicle (arcade dynamics on any surface), tuning.js (all handling numbers)
    game/           the parts of Game kept in their own files: Race, AI, Stunts, Flow (menu, race, results, cups),
                    Loading, Warm, Previews, Wakes, FreeCamera, Driver (the test driver), Remote, Prof, districts,
                    shared (what every part reads, the URL hash among it)
    render/         Graphics, PostFX, Sky, Clouds, Ocean, Water, Lava, Ice, Ground, TrackMesh, RoadPaint, CarModel,
                    CameraRig, Particles, Trophy, World (builds and tears down a circuit's world), surface and decal
                    textures, and more
    world/          scenery/ (one file per world, each exporting WORLD: sky, ground, look, districts, its Scenery
                    class), kits/ (the props on routes, gaps and open stretches, one per circuit), shows/ (one
                    set piece per file), props/ (props kept in files of their own), SceneryBase (machinery every world
                    shares), Shows.js (the runner for the shows), ShowTools.js (what the shows are made with: the
                    particle system, tube geometry), themes.js (themeFor: a world's WORLD with the circuit's own
                    meta.theme laid over it), Scatter, Terrain, Occupancy, Props, PropDef, Geo, Extras, Creatures
    audio/          all sound synthesised with WebAudio: engine, effects, adaptive soundtrack
    ui/             UI.js (menus, options, HUD), styles.css, index.html, thumbs.js, Fx.js

## Checks and tools

Every script in `tools/` is listed by purpose, with what it needs before it can run, in `tools/README.md` (written by
`node tools/index.mjs`). What the tools have found and how much to check for a change: `docs/shared/tools-and-testing.md`.
The five used most:

    node tools/build.mjs                                  # build dist/index.html
    node tools/check.mjs quick [circuit ...]              # build, then every circuit must load with no errors
    node tools/lap-test.mjs <id> [plan ...]               # real races with shows, rivals and sound, nothing drawn
    node tools/cam.mjs <id> "cx,cy,cz:tx,ty,tz" ... [q]   # stills from given cameras -> dist/tour.png
    node tools/eval.mjs <id> "<js>" [q]                   # run an expression in the page once a circuit is up

`<id>` is a circuit id from the table above. Browser tools open the built page, so build first.
For the render rebuild: `node tools/shader-inventory.mjs` (every place shader text is written and every shader made, by
parser); `node tools/shader-usage-card.mjs build` then its runner page in Chrome (which circuits, tiers and skies use each, on
the card; `tools/shader-usage.mjs` does the same headless by coverage); `node tools/program-share.mjs` (no two materials
with different hooks share a compiled program); `node tools/det-test.mjs` (two headless loads give the same pictures).

## Debug URL hash options

Add them after `#`, joined with `&`, for example `dist/index.html#track=cinder&q=low&fps`.

    q=low|medium|high|ultra   start on that quality level; turns off "Lower quality to maintain performance"
    track=<id>                load that circuit first (it is not saved as the Select Course choice)
    autostart[=race|timeattack|cup]   start as soon as loaded: a race (the default), a time trial, or the first cup
    auto                      autopilot: the player's car drives itself
    tod=golden|dawn|noon|dusk pin the time of day for this visit, over a world's own default (Solstice's nightfall);
                              worlds with a sky of their own are not changed
    sky=<size>x<steps>        sky bake size and step count, in place of the level's
    nodr                      dynamic resolution off
    fps                       frame counter in the top left corner (F3 toggles it too)
    pump=1                    frames driven by a 16 ms timer, not the browser's frame call (for tabs driven from outside)
    zrev=0                    the old depth buffer in place of the reversed float one
    det=<seed>                DETERMINISTIC: seeded random, a virtual clock, frames run only by the harness
                              (__review.up, __det.step), render size 1280x720, settings at defaults and not saved,
                              workers off; for the reference pictures (__review.base: docs/shared/render-architecture-plan.md,
                              "Checking a stage"). Never for timing.
    detsize=<w>x<h>           with det: render at that size in place of 1280x720
    noclip                    act as a browser without EXT_clip_control (to see the fallback to the old depth buffer)
    settle=0|1|2              flush parts: 0 not moved apart, 1 the default, 2 a thin part steps out whole
    landfacets=1              land drawn flat-shaded everywhere, the old way
    noshfar                   near prop squares do not cast their far shape's shadow
    glowbake=0                props' lights not baked into one draw per square
    landmerge=0               ground tiles not merged
    moverinst=0               moving parts drawn one by one, not instanced
    nosurf                    no surf where the sea meets the land (worlds whose ground is ocean)
    coarse=0                  prop squares not made coarser
    coarse=1                  squares of shadow-casting props with a far shape not made coarser
    merge=0                   district prop batches not merged
    iceshadow=0               ice drawn without the shadow system's hook (to measure what its shadows cost)
    nolazycull                Jade Rapids: plain prop culling every frame (scenery/Monsoon.js)
    debugcull                 Jade Rapids: compare the lazy cull with the plain one every 60th frame, in the console

## Quality levels and the options screen

`src/core/Settings.js` holds the four levels, Low, Medium, High and Ultra. A level sets shadows, anti-aliasing, corner
shading, surface relief, light rays, scenery and crowd density, track detail distance, the sky bake and cloud steps, and
how far dynamic resolution may take the picture down. It does not set the size of the picture. On first boot
`src/core/Benchmark.js` times a fixed GPU workload and picks a starting level.

The options screen (`src/ui/UI.js`) has:
- Graphics quality: picking one applies it live a moment after the last change; a box beside the rows lists what the
  chosen level does, read from its own numbers. The sky is baked again only when moving up.
- Lower quality to maintain performance (On/Off): when on, the game drops one level, live, if frames stay slow with the
  picture already as small as dynamic resolution may make it (or with dynamic resolution off).
- Dynamic resolution (On/Off). On: the picture is drawn at most at screen size and comes down under load; Super
  sampling (On/Off) lets it go up to twice screen size when there is time to spare. Off: Render scale, 50% to 200%.
- Motion blur and Bloom (On/Off; off on Low), Camera shake, Field of view, Master volume, Music, Effects, Auto
  accelerate.

## Adding a circuit or a cup

Nothing is entered by hand in a list: `tools/registry.mjs` finds the files. The full steps are in
`docs/03-circuits-and-cups.md`.

- A circuit is one file, `src/track/layouts/<id>.js`, exporting `meta`, `build()`, optionally `routes()`, and
  `layoutOpen()` and `FLEX` for the tools. The file name is the id. After a build it is in Select Course (under "More
  circuits" until a cup names it). Then `node tools/thumbs.mjs <id>` for its picture, and build again.
- `meta.world` names its world, a file in `src/world/scenery/` exporting `WORLD` (the id is the file name in lower case).
  `meta.theme.extras.kit` and `meta.theme.extras.show` name a file in `src/world/kits/` and `src/world/shows/`.
- A cup is an entry in `CUP_LIST` in `src/track/cups.js`: `id` (results are saved under it), `name`, `trophy`, `colors`
  and `tracks` (any number of circuit ids, in running order). Trophy designs are in `src/render/Trophy.js`
  (`TROPHY_DESIGNS`: `chalice`, `outlands`, `tworoads`).
- To delete a circuit, delete its file and build. `node tools/retire.mjs <id>` moves it to `attic/` with everything only
  it used.

## Documentation

Start with `NEXT.md` (where things stand), then `docs/README.md` (what to read for which job).
