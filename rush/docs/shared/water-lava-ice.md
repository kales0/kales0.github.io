# Water, sea, shores, lava and ice: how each liquid and frozen surface is drawn

## Now

Split out of `rendering-and-shaders.md` on 15 December 2026 when that file reached its size limit; the two point at each other.
Checked against `src/render/` and `src/world/` that day. Edit this in place when something changes.
This file says HOW each thing works. WHERE it is used and what the owner decided for one place is in that circuit's file
(`../circuits/rapids.md` for the river, `solstice.md` for the sea and the whirlpool, `cinder.md` and `deeps.md` for lava,
`frostbite.md` and `wake.md` for ice). Light, glow, fire, NaN guards and the post chain: `rendering-and-shaders.md`. Fog and
snow in the air: `sky-clouds-weather.md`. Boost pads on water and the road's own light: `road-pads-pipes.md`.

### Water, sea, shores (`render/Water.js`, `Ocean.js`, `Swell.js`, `Maelstrom.js`, `game/Wakes.js`)

WATER, for any circuit that has it (the mechanisms are shared; Rapids is where cars drive in water today, and the owner has
said other maps may get water, so it is not Rapids only: carried by the coordinator, his exact words are not in the archive):
- Car wakes: each stamp is drawn with MAX blending and weighted per metre driven, so a wake looks the same at any frame rate
  and two crossing wakes are no whiter than one (`game/Wakes.js`, `render/Water.js`). A wake that looked right at 20 fps once
  vanished at 165 Hz: never scale anything by the frame.
- Anything standing in water gets a white collar (`SceneryBase._contactFoam`); a world opts in by answering `waterAt` /
  `waterNear`. Shores get a swash (`shoreMaterial`). The open sea is `render/Ocean.js`; waves crossing still water
  `render/Swell.js`. A circuit lists its liquids in `liquids()`.

RIVER WATER (`waterMaterial`)
- TEXTURES, NOT NOISE WORKED OUT A PIXEL: two 256 square tiling textures baked on the CPU at load (wavelet normals with height
  and noise; a foam web with caustics). A mip-mapped texture does not crawl or sparkle far off.
- IT FLOWS by flow mapping: the normals are carried along by the current in two layers half a cycle apart, cross-faded, so
  the stretch never shows. ONE SPEED from bank to bank: run faster mid-stream, the middle visibly outran the sides on a hill.
- LIT AS WATER: Fresnel between the sky's cube and the bed seen through it (caustics moving on it, tinted and dimmed by the
  depth of water over it, shifted by parallax), a sun glint, and foam that is its own matte white.
- FOAM is a texture eroded by an amount, not a colour faded in: thin foam is a few bubbles, thick foam closes over. Shore
  foam (`edgeF`) along kerbs and banks, drifting patches, foam on falling water, and what cars leave (below).
- FALLS are `fallMaterial`: the same water falling, each strand with its own phase, one speed down the whole slope. Plunge
  pools are `plungeMaterial`. The river ON THE ROAD is the same `waterMaterial`, opaque (`TrackMesh.riverMat`, `alpha: 1`).
- Coordinates are metres, x across the flow and y along it; water runs towards smaller y. A road and the river beside it
  share one coordinate (`riverCoord` in `TrackMesh.js`: `look.flip` names where the current turns round), which is what makes
  them one river.
- All three water shaders clamp their output (no channel over 6, nothing that is not a number) before fog.

WHAT CARS DO TO WATER (a shared mechanism: any circuit whose theme has `look.river` gets it)
- THE FOAM MAP (`WaterInteraction` in `Water.js`): a 512 square target over 144 m that follows the player in whole texels.
  Each frame the old map is copied across, spread a little and faded (gone in about a second: `exp(-dt / 1.2)`; at racing
  speed anything longer is a white road behind every car), and the frame's stamps are drawn on top with MAX blending. Every
  water material reads it (`WATER_FX`).
- IT IS KEPT IN THE WATER'S OWN COORDINATES and carried downstream with the river (`world.waterFlow`, passed to
  `WaterInteraction.update(..., flow)`; the speed is `look.river.speed`, the turn-round `look.river.flip`). Shifted a part of a
  texel each frame it blurred a moving car's wake to nothing at 144 frames a second.
- THE STAMPS (`Wakes._stampWakes`, once a frame, for every car on a water row and not in the air): worked out AGAINST THE WATER,
  so a car standing in the current trails a wake and one drifting with it leaves almost none. A line from each wheel, a stamp
  every 0.3 m of water gone through; the player alone also lays a bow V, a stamp every 0.6 m; the rear wheels throw spray.
  A car just put down (the grid, a respawn) has its wake laid at once. The strengths and the rest: `cars-and-driving.md`,
  'Cars on water'.
- `tools/wake-shot.mjs <track>` takes the car from above and behind, twice (`PARK=1`: standing in the current).

THE OPEN SEA (`render/Ocean.js`)
- IT MOVES. He asked: "the ocean in general on this map does it have waves, swells, whitecaps?" and said "a still ocean seems
  unlikely". Six trains of waves (`TRAINS`: six sines, their slopes had with them), four of them real shape near the eye,
  whitecaps where trains crest together, the whole dissolving into the sky's colour at the horizon. Nothing is simulated and
  nothing is done per frame on the CPU. A train too fine for the pixels that would show it is faded out, so nothing glitters
  falsely far off.
- THE MESH follows the camera: rings 160 round, each 7 % wider than the last out to 1.3 km, then one to the horizon: about
  28,000 triangles (it was 53,000 with the same look). Drawn after the solid world (`renderOrder` 900), so what is behind
  road and land is never shaded.
- A world sets `WORLD.sea = { height, white }`: Solstice 1 / 0.5, Monsoon (Rapids' world) 1.45 / 0.78, Leviathan (Wake's
  world) 0.85 / 0.42.
- THE SEA LIES FLAT WHERE IT MEETS ANYTHING: `SceneryBase._seaChart` hands it a chart (`setCalm`) of how far each place is
  from land or from anything standing in water, and how shallow it is: against them it does not heave, a hundred metres out
  it heaves in full, and the shallows are paler. So surf, collars and boats meet it at its level. A world adds what is
  neither land nor prop with `this.seaCalm.push([x, z, r])`.
- `uHole` (x, z, radius): the sea is not drawn where something else is its surface. The whirlpool (`render/Maelstrom.js`, a
  real funnel, one mesh; Solstice's, `../circuits/solstice.md`) uses it and a `seaCalm` entry round its rim.
- `render/Swell.js`: now and then one long bowed swell crosses STILL water (the liquids a world lists; never a fast river).
- `tools/shore-shot.mjs <circuit>` takes stills of where land meets a liquid, from out over the liquid.

FOAM WHERE THINGS MEET WATER
- The contact collar goes out square to the thing's outline (pushed out from its middle, it thinned to a hair along a long
  hull). His words: "ships are not special I want good foam lines on things in general", "if lava has similar line logic ensure
  it does not have the same bug" (lava's shore crust already used the shore line's own normals).

### Lava (`render/Lava.js`, `world/LavaRun.js`, the sea of fire in `render/Ground.js`)

- LAVA IS ONE SUBSTANCE, AND NOT WATER WITH THE COLOURS CHANGED ("lava is not water"; when flows and falls were two shaders,
  "why is the lava coming down as falls different still?"). `lavaBody(p, open, seed, out heat)` in GLSL: plates of dark crust
  with fire in the cracks, a web of finer cracks, and `open`, how far the skin is torn (nearly closed on a brow, torn down a
  cliff, wide open in a fall). Its own baked texture, `lavaTex` (cells, not wavelets). Everything that is lava is drawn with
  it except the lake (below). Both materials are in `Lava.js`, not `Water.js`.
- `lavaFlowMaterial` (lava on rock): opaque, a body with thickness and a dark rind and a seam of fire at its margins; uv is
  metres across and metres along; more open the steeper the rock. It creeps at ONE speed (`V0`, 2.6 m/s): shearing the
  pattern (faster in the middle) grows without limit.
- `lavaFallMaterial` (lava in the air): the same body; `uv.y` is metres it has come and the first `roll` metres still lie
  on the rock; from the lip it gathers speed, opens and parts into ropes, each dark at its edges. SOLID: nothing shows
  through it, and where there is none the pixel is discarded (a see-through sheet of hair-thin streaks read as a different
  substance). `uReach`: how far down it has got (a fall just let go has a front). `uGain` towards 0 SHUTS IT OFF: the ropes
  thin, part and are gone, it is not a plain fade. `open` (0.12; 0.35 for a river going fast); `adv: 1` makes the ropes
  travel down with the flow.
- GEOMETRY (`world/LavaRun.js`): `lavaCascade` (a fall along a walked path), `lavaStrip`, `joinRuns`, and `lavaRun` (a flow
  lying on ground along a path: defined, called by nothing today).
- ONE PALETTE for the whole game, `LAVA` (`hot`, `mid`, `cool`, `glow`, `bright`), from his words: "adjust the lava hues
  throughout the level to be a bit more red, feels kinda brown in screenshots .. ensure we have a cohesive consistent lava
  coloring". Dim lava is RED; only the brightest goes through orange. Take colours from `LAVA`, never invent one.
- THE LAKE is `LAVA_FRAG` in `render/Ground.js` (`makeGroundMaterial('lava')`), the one lava NOT drawn by `lavaBody`. Within
  900 m of the eye: two trains of swell that the plates ride, streams of melt turning over between them, crests that split
  the crust, bubbles opening into rings. Used by Deeps' lake, Cinder's sea of fire and Cinder's crater lake. ITS PATTERN IS
  THE OWNER'S CALL. It is drawn after the solid world (`renderOrder` 900; `__perf.noGroundLate` is the old way), as the frozen
  sea is: cost in `performance.md`. The lake's shore crust is `lavaShoreMaterial`.
- `heatGlow(mat, opts)` patches a lit material (the land's, the props') so what the lava touches gives light:
  - `level`, `reach`, `gain`: rock within `reach` metres above the lake glows red hot;
  - `attr`: a per-vertex `heat` says where a flow runs by; with `lit` (a direction towards the fire) a NEGATIVE heat is rock
    that is not hot but is lit by the lava, each facet by how it faces the fire. That is how a roof of rock is seen at all
    ("the roof above the cars when going past the lavafall looks too artificial, can it look more like it is natural rock?");
  - `far`, `farGain`: the lake lights the canyon up to `far` metres above it, each facet by how it faces down (Deeps 180 m at
    0.6; Cinder 60 m at 0.45). Before it the canyon walls were black shapes against the sky;
  - `grain: true`: ROCK THAT IS NOT FLAT ("all the rock on the map has a nice coloring and glow but seems very flat what can we
    do to improve the texturing?"): drawn into every facet from world position alone: TIERS 15 m deep, basalt COLUMNS in plan,
    a half-metre grain and a BUMP. It fades out between 150 and 330 m and where a pixel is wider than a joint. The bump never
    leans more than a fifth of the way over and is none on a face seen at a glancing angle ("since we textured them the rock
    walls seem too .. shiny? I get these bright highlights when I look from the side"). Used on land and raised rock on Deeps
    and Cinder; not on props;
  - `spots`: up to TEN lamps a pixel (`uSpotP`, `uSpotD`, `uSpotC`, `uSpotN`), no shadows; a cone whose cosine is -1 lights
    everything under it; the loop leaves a lamp as soon as the pixel is out of its reach. The world picks which ten each
    frame. Deeps: the four nearest organisers' floodlights (fading in from 740 m) and the six nearest roof crystals within
    260 m, each turned down as it becomes the seventh, so none is seen to come on. Cinder: one (its crater walls lit by
    its lake).
  It returns a function that re-installs the patch; the scenery keeps it (`_lifeInstalls`) for when shadows are rebuilt.
- HOT ROCK IS A MATERIAL: LIFE kind `ember` (`anim: 'ember'` on a prop): crust that still takes light, fire in the cracks,
  faces glowing red and hottest low down. It answered "those rocks look too dark from many angles". `beast` is `ember` with
  a level (`uBeast`, `scenery.beastGlow`) for a creature over the lake.
- SMOKE ON THE LAKE (`mistMaterial({ y, k, gain, disc })`): level sheets a few metres over the lava, a drifting pattern of
  wisps, each higher sheet showing what the one below showed a few seconds before; not drawn within 30 m of the eye, gone by
  900 m. Not particles and not fog, so the glow comes through. He asked: "could there be a smokey mist rising off the lava,
  close to the lava surface and rising up dissipating .. careful not to obscure view too much, still want to let that lava
  glow through", and then "not really seeing the smoky fog near the lava maybe it can be more intense". `disc: [x, z, r]`
  keeps a sheet to one crater lake and thins it at the edge.
- Fire on and round lava (soft flames, the shows' eruptions): `rendering-and-shaders.md`, 'Particles and fire'. The lava's
  sounds: `ui-hud-audio.md`.

### Ice (`render/Ice.js`, the ice road in `render/TrackMesh.js`, the frozen sea in `render/Ground.js`)

- ONE LOOK FOR ALL ICE, the Mirror Lake's: `iceLook(mat, { s1, s2, alpha, planar, glow })` gives it to any vertex-coloured
  standard material. Clear deep blue where bare, white where frosted, cracked through; what was painted as snow stays snow.
  `planar: true` maps from above only (ground; Wake's scenery remaps steep facets from the side itself). Used today by
  Frostbite's prop ice and, in Wake's world (`Leviathan.js`), by the land, the prop ice and `iceMat`.
- Ice takes the sun's shadows (its hook is ADDED with `addHook`; before round 16 it replaced the shadow hook). `#iceshadow=0`
  is the old way. No cost measured at Frostbite's start.
- Ice takes decals (`applyDecals` in `SurfaceTex.js`), not the planar ground ice. The ice palace's lancet windows were tried
  as decals and put back as geometry: they lost the glowing lights and the frames' depth.
- The lake's road surface is the ice-road shader in `TrackMesh.js` (`_isLake`, `frostTexture()`). No lane, lines or guide
  lights on any frozen water (`iceRoad` is 0 in the shader; `_buildStuds` skips `_isLake` rows): `../circuits/frostbite.md`,
  `../circuits/wake.md`.
- The frozen sea under a world is `ICE_FRAG` in `Ground.js`, drawn after the solid world like the lava lake.

### The owner's call (not to be changed unasked)

- The lava lake's pattern (`LAVA_FRAG` in `Ground.js`).

### Not verified

- The early water work (one current, shore foam, the clamps) was written before anything was seen on a real card. Rapids
  has been reviewed on his card since, but no note says these were looked at.
- The sea: its mesh count is the note's (the ring spacing is in the code). The whirlpool watched on his card: no note says so.
- Ice taking shadows on Frostbite and Wake is a look nobody asked for by name (round 16): for him to judge.
- Whether every berg and wave on Wake reads as the lake's ice: the code gives them `iceLook`; nobody has gone through them.

### Stale comments in the code (reported to the coordinator; no code was changed for this file)

- `render/Water.js`: the header says the current is 'quicker in mid-stream than at the banks', the `waterMaterial` options
  say `speed` is 'in mid-stream', and a shader comment says 'quickest in mid-stream, half that at the banks'. It is one speed.
- `render/Water.js`: the comment over `WaterInteraction` says 'a 256² target'; the constructor's default is 512.

### The assistant's list, NOT his tasks

- Falling water is still a surface, not a volume, and there are no splash particles where the river meets its banks: both
  written down as owed by the assistant in early December against his river brief (recorded speech, not a quotation: the
  water itself must wow, with currents, particles, noise, waterfalls, spouts). `../circuits/rapids.md` carries them.
