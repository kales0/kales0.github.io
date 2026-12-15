# Set pieces: the shows, their particles, and the creatures and rings that go with them

This is the "Set pieces" part of the engine guide, `04-engine.md`, in a file of its own since 15 December 2026 (that file
had reached the size limit). It says how things are now; every name in it was looked up in `src/` that day. What the owner
has settled about any one show is in that circuit's file (`circuits/<id>.md`), which wins where it says otherwise. Edit it
in place when a show or the machinery changes.

## How a set piece is built (`world/Shows.js`, `world/ShowTools.js`, `world/shows/<name>.js`)

A circuit's `meta.theme.extras.show` names its set piece. Each show is one file in `world/shows/`, found by the build; delete
the file and the show is gone. `Shows.js` is only the runner (`showSetup` builds it after the other extras, `showTick` runs
from `SceneryBase.update`); the particle system and helpers are `ShowTools.js`.

The eight, each as `show` (the feature it is anchored on): what happens, from each file's own header. The circuit's file is
the authority.
- Solstice Circuit, `serpent` (Harbour Slalom): the leviathan breaches, arcs over the road and dives the far side; the
  player drives under it.
- Frostbite Peaks, `avalanche` (Avalanche Chute): one slide, released once as the player comes up to the chute; a roof of
  snow over it and a whiteout inside. Its design is the owner's: `circuits/frostbite.md`.
- Cinder Crown, `dragon` (Dragon's Spine): a ribcage over the rollers lights rib by rib ahead of the car; the skull past it
  lifts and breathes fire across.
- Starfall Station, `convoy` (Solar Sweep): freighters light their drives and jump in turn while still ahead.
- Jade Rapids, `spouts` (The Rapids): columns of spray go up out of the river either side of the road just ahead of the
  car; `always` is the spray a car throws.
- Leviathan's Wake, `breach` (Breach Bay's two hops): a leviathan comes out of the sea beside each gap and goes over it.
- Obsidian Deeps, `deeps` (the whole canyon): not one set piece: the Kings, the eruptions, the pour, the Great Wheel, the
  Cinderback and more, each looking after its own distance in `always` (`reach: -1`).
- Dreadnought Run, `broadside` (Gun Deck): each turret holds its fire until the car is almost level with it.

How it is built, and what to keep if you add one:

- **`Fx`: GPU particles, one draw call** (`ShowTools.js`). Each particle is sixteen floats written once at birth into an
  instanced interleaved buffer; only the range written this frame is uploaded. The vertex shader does all motion in closed
  form. Colour over life comes from a small ramp texture (`ROWS`), alpha from a tileable noise texture.
- **Premultiplied alpha** lets light (fire, sparks, warp) and matter (smoke, snow, water) share one material unsorted.
- **Shapes**: `PUFF`, `STREAK`, `RING`, `DISC`. `delay` on `emit` schedules a birth for free. `due(obj, key, rate, dt)` says
  how many are due this frame at a steady rate. IT KEEPS ITS COUNTER ON THE OBJECT UNDER `key`: a key of `'m'` once overwrote
  a spout's own mesh `q.m` and threw only when the set piece woke.
- **Timing follows the player.** `showTick` tracks where the player is along the lap and how fast, and hands each show
  `ahead(u)` (samples) and `eta(u)` (seconds). Stations trigger on ETA, not distance.
- **Asleep unless near.** Outside `reach` samples of the show nothing is drawn or ticked, except a show's `always`. Everything
  is drawn once at load so no shader is built mid-race.
- **A dense mass is a mesh, not a pile of particles** (the avalanche's roof: `SHEET_FRAG`).
- **Fire.** `FLAMES` in `Shows.js` lists prop points that burn in any world; a fourth field names a prop only the right world
  has, because prop names like `gantry` exist in every world. The fires themselves are the soft fire of
  `world/props/softflame.js` since round 17; only the sparks are particles. Fire is never a cone. (Two rows of the table name
  `bridgehead`, a prop that no longer exists: skipped, harmless. `flameGeo` is still in `Geo.js`; no prop calls it now.)
- **Whiteout** (`whiteout(S, sh, w, sn, shade)` in `ShowTools.js`; the avalanche in `shows/avalanche.js`): three fades. `w`
  takes the scene fog to white and fills the air round the eye with snow BY DEPTH (`gfx.air`, drawn by `air()` in
  `PostFX.js`); `sn` is the flakes (camera-wrapped layers made with `_weather`), which may outlast the fog; `shade` turns
  the sun and the sky's light down under a roof of snow (`Graphics.setShade`). THE TWO SHELLS ROUND THE CAMERA ARE GONE (they
  drew a hard ring across the road): do not bring back any shell or sphere round the camera. `VEIL_VERT` and `VEIL_FRAG`
  are still exported from `ShowTools.js`; no show builds anything with them. Strengths, and what the owner settled:
  `circuits/frostbite.md`; `tools/taper.mjs` measures it along the chute.
- **Mirror Lake** (`TrackMesh._buildLake`, `_isLake`; the look is `render/Ice.js iceLook()`): rows of the circuit over an
  `under` route with an open hole become one translucent sheet with no belly beneath, and the hole is a smooth union of the
  physics circles. What the owner has settled about the lake is in `circuits/frostbite.md`.
- **Jump-gap rings** (`hoop()` in `Extras.js`, `hoopTick` in `Shows.js`): one `x_hoop` prop per world kit, placed as a mover;
  the camera passing through the ring's plane inside its radius sets it off. A ring may turn in its own plane, never tumble
  through the racing line. (The owner has since said "we overuse circles to jump through": `02-owner-rules.md` Part C.)
- **Creatures**: `world/Crabs.js` (an instanced rig; feet driven by distance travelled so they plant), `world/Creatures.js`
  (`turtle` on Jade Rapids, `fin` on Leviathan's Wake; `drake` is still in the file but no layout has a `drake` obstacle
  now), `world/Beasts.js` (the leviathan), `world/Colossus.js`. All fall under the animal rule; every animal in the game is
  listed in `shared/animals.md`.
- Nothing here has physics. Keep set pieces out of the driving envelope and check `S.roadNear` when placing.
- AFTER ANY CHANGE TO A SHOW: `node tools/show-stress.mjs <track> 0 lap` and `node tools/lap-test.mjs <track> boost`. The
  simulator's driving tests do not run shows, and a show's fault throws only when it wakes.
  `tools/show-shot.mjs <track> <s> [frames] [ms] [speed]` films an approach as a strip of stills.
- Audits for where things stand (`full-audit`, `ray-audit`, `clip-audit`): `shared/tools-and-testing.md`.
