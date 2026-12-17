# Rendering, shaders, lighting, surfaces, glow, fire, post effects

## Now

Distilled on 15 December 2026 from every note that was sorted here from the old log (all read, none left below), and checked
line by line against `src/render/` and `src/world/`. Where a note and the code disagreed, this says what the code does. Edit
this in place when something changes. The raw notes by day are in `../archive/`.
This file says HOW each thing works. WHERE it is used and what the owner decided for one place is in that circuit's file.
His standing rules are in `../02-owner-rules.md`; faults he reports that the cloud cannot show: `firefox.md` first.
THREE PARTS OF THIS SUBJECT HAVE THEIR OWN FILES (split off on 15 December to keep each readable whole):
- `sky-clouds-weather.md`: the baked sky, the clouds, fog, the snow-air pass `air()`, `setShade`, the whiteout.
- `water-lava-ice.md`: rivers, car wakes, the sea, shores and foam; lava and `heatGlow`; ice.
- `road-pads-pipes.md`: the road's surface and centre lights, `SPILL` and `PIPE`, boost pads, runways, arches, hoops, pipe glass.

### The picture pipeline and post effects (`render/Graphics.js`, `render/PostFX.js`)

THE FRAME (`Graphics.render`): shadow maps, then the cockpit, then the world, then the post chain.
- The world is drawn into an HDR half-float target with MSAA (0 / 2 / 4 / 4 samples on Low / Medium / High / Ultra) and a depth
  texture. Tone mapping happens in the composite pass, not in three.
- From the seat the cockpit is drawn FIRST, with its own camera, into a slice of the depth range nearer than any of the world
  (`COCKPIT_DEPTH` 0.02): world pixels under the nose are never shaded, and the post chain can tell car from world.
- Opaque things are sorted by shader, then material, then nearest first (`_progSort`). On his card a frame is bound by the
  stream of draws and state changes, not by triangles or pixels (`performance.md`).
- The ground sheets (`render/Ground.js`: the frozen sea, the sea of fire) and the open sea (`render/Ocean.js`) are drawn after
  the solid world (`renderOrder` 900), and the sky last (1000, pinned to the far plane in `World.js`).

THE DEPTH BUFFER IS REVERSED (near 1, far 0, 32-bit float) wherever the browser has `EXT_clip_control`; without it the old
24-bit buffer is used. `Graphics._reverseHooks` does what three r170 does not: sets the clip control itself (three sets it
the wrong way round), draws the shadow maps the old way, turns every polygon offset round and scales its units by 48.
`#zrev=0` is the old way; `#noclip` pretends the extension is missing. It cured the fighting of close faces far off ("stuff
in the distance is flickering bad .. zfighting at distance maybe?"). TRAP: a shader that throws a vertex away must throw the
whole primitive (`render/Plume.js` once did it a corner at a time: a bright line across the screen).

THE SIZE OF THE PICTURE is the player's, not the quality level's (`_topScale`): with dynamic resolution on it is the screen's
own size, or up to twice that with super sampling; with it off it is the chosen render scale, 50 % to 200 %. One ceiling for
every level, 4K. (`scale` and `maxPixels` in `Settings.js QUALITY` are leftovers the renderer no longer reads.) The forced
0.75 / 0.9 scale and the per-level pixel cap were much of what he meant by "anything below high is a blurry mess".
- Dynamic resolution (`_dynamicRes`): no one frame counts for more than 50 ms (a hitch is not a slow machine); down above
  19.5 ms, up below 12.5; above the screen's own size it only climbs under 6.5 ms and comes back at 8.5. Turned off: full
  size at once. More in `performance.md`.
- Browser zoom: the 3D picture follows the screen's real pixels (soft past 200 %, because the device pixel ratio is capped
  at 2); the HUD and menus are only laid out for 100 %. Not tested.
- Everything drawn as points is sized through `core/Px.js` (`PX.value` = picture scale against the screen, set in
  `Graphics._applyScale`), so it is the same size on screen at any render scale. Sizes are still in screen pixels, so they
  differ between a 1080p and a 4K monitor: not fixed. A new point shader must multiply its size by it (search for `PX`).
  It came from the avalanche's flakes: "ok so it was a resolution scale issue? ... if you patched the scale issue would that
  not have been enough ?", then "I was at 200%" (at 200 % every point was half as big each way, on every circuit). LEAD, not
  checked: anything he called smaller, emptier or dimmer on 14 December before that build should be looked at again first.

THE POST CHAIN (`PostFX.render`), every pass one oversized triangle:
1. `BLUR_FRAG`: camera motion blur by depth reprojection (the cockpit is neither blurred nor a source; constant shutter time at
   any frame rate; 8 / 10 / 12 samples), and in the same pass THE FAR RESOLVE: pixels beyond 150 m (fully from 300 m) are
   blended 0.8 with the same point last frame, rejected where depth or motion does not match and clamped to their
   neighbours. It steadies lit detail smaller than a pixel ("stuff in the distance is flickering bad .. how could we improve
   clarity of the stuff at distance?"). `gfx.post.farAA = { on, w, k, d0, d1 }`. It costs a draw only when the blur is not
   drawn (standing still, and always on Low).
2. Bloom: a 6-level pyramid, 13-tap down, 9-tap tent up. The first level soft-thresholds at 1.35, clamps input to 48, lets
   nothing bloom harder than 5, and drops a pixel that is not a number or over 60000. Off on Low.
3. `COMPOSITE_FRAG`, one draw: boost pinch and colour split, the roar, corner shading, snow in the air (`air()`:
   `sky-clouds-weather.md`), bloom, sun rays and lens ghosts (they read the bloom pyramid, so off with it), boost and speed
   streaks, exposure, vignette that deepens with speed, ACES tone mapping, a warm/teal grade, the white flash, the fade,
   sRGB and dither.
The post chain was measured in round 17 and left: nothing to take without a visible change.

THE BRIGHTNESS METER (`METER_FRAG`, `meterRT`, `meterMat` in `PostFX.js`): how bright the place is, measured from the picture.
One pixel holds three readings of the picture as drawn (after the blur pass; before exposure, bloom and the HUD), each the
mean light of 48 places in a band: top (overhead and far off), middle (ahead at eye height), low (the road). Each is kept as
a logarithm so eight bits reach from pitch dark to the sun. It is drawn one frame in eight while `post.meterOn` and read
back WITHOUT MAKING THE CARD WAIT (`renderer.readRenderTargetPixelsAsync`: a pixel-pack buffer, a fence, a poll; WebGL2 core,
so Firefox has it). The answer is `post.light = [top, mid, low]` in scene units (null until the first), `post.lightAge` frames
old; a reading not back in 240 frames is given up and asked again. It knows nothing of circuits or sections, and anything may
read it. TODAY ONE THING DOES: the headlamps by day (`Game._dayLamp` sets `meterOn` in a race by day). He asked for exactly
this: "can't we just have some measure of brightness for a area and it turns on if it is not bright enogh ?". The switching
rule, its numbers and what was measured on each circuit: `cars-and-driving.md`, 'Headlamps'. Cost on his card (Chrome): 0.005 ms
for the pass and 0.02 ms for the read, one frame in eight.

THE ROAR AS A PICTURE EFFECT (`uRoar`, `uRoarAt`; `Game.roarFx`). He asked: "when it roars could it cause a brief chromatic
blur distortion like it is shaking reality". A show fires it by pushing `{ x, y, z, size, roar: k }` into `S.booms`; within
900 m `Game.js` raises `roarFx` (it dies away in under a second) and works out where that place is on the screen. In the
composite, rings go out through the picture from there, everything is pushed along them and back, and the colours come apart
along them (five taps, red one way and blue the other). It shows from any camera. Used by the Deeps' Cinderback
(`../circuits/deeps.md`).

CORNER SHADING (`corners()` in the composite, strength `q.ao`: 0 / 0.5 / 0.7 / 0.8). Six fixed pairs of neighbours read from
the depth texture; a pixel whose neighbours on both sides are nearer lies in a hollow and is darkened.
- A pair counts only when BOTH neighbours are nearer, and the shade is none within 9 m of the camera, full from 18 m. Before
  that it drew the car's outline six times over on the ground beside it (the owner, parked on the Mirror Lake: "it is like
  the most fucked up shadow", "like I am being blurred to have a few overlaid offset"). Not looked at near the camera on
  other circuits: a doorway passed close by has no corner shade until it is 9 to 18 m off.
- Every depth is `texelFetch`ed from a whole texel, each pair a whole number of texels either side of the pixel; a hollow must
  be deeper than depths can be told apart at that distance; the shade ends by 220 m. Read between texels, on a picture drawn
  smaller than the screen, it made "a weird grid pattern in shadows here not visible when close or very far", "seeing it on
  other things too like this balloon", "and the water". LESSON: the assistant's stills had always been at full size, where
  it does not happen. Check a screen effect at a render scale other than 100 %.

A CAMERA CUT (`Graphics._cutCheck`: the camera more than 3 m off its predicted course, or turned more than 30 degrees in one
frame, or `gfx.cut()` called) makes `post.cut()` drop last frame's blur and the far resolve's history, and exposure snaps.
`gfx.cutsOn = false` is the old way. So the first frame after a respawn or a change of view is not smeared.

THE DRIVER'S-SEAT EFFECTS ARE FOR THE SEAT (`seat` in `Game.js`): blur, the boost's split and pinch, the streaks and the flash
are off when the film-crew camera or the free camera has the picture.

WHEN THE CARD DROPS THE GAME (WebGL context lost) the game says so in its fault box (`Game._fault`), and when the context
comes back the sky is baked again a face a frame (`Sky.rebake`, `World.rebakeStep`), every program is compiled again
(`_precompile`), the box is taken away and a toast says so. `tools/context-loss.mjs` takes the card away mid-race and gives
it back. (Built on 11 December while a frozen picture he reported was being chased; that fault was a show's, `ui-hud-audio.md`.)

Shaders are compiled at load (`game/Warm.js _precompile`), the cockpit's with the cockpit camera, and hand-written shaders are
kept by `_keepShaders` so three does not renumber and recompile them. In Firefox the warm-up cannot be awaited: `firefox.md`.

### Light, shadows and exposure

- The sun is one shared direction (`SUN_DIR`). High and Ultra: cascaded shadow maps (three's CSM: 3 cascades, 4 on Ultra, 2048
  maps, to 1100 m). Medium: one 2048 map, a 240 m box centred 70 m ahead of the camera. Low: no shadows. A hemisphere fill of
  0.25 keeps shadowed cockpit plastics from crushing to black.
- A lit material is registered with `gfx.register(mat)` to take the cascades. The shadow system ASSIGNS `onBeforeCompile` and
  DELETES it at every change of shadows, so: a material's own hook is kept in `userData.ownHook`; a hook added after
  registering goes on with `addHook(mat, fn)` (exported from `Graphics.js`); whoever else patches a lit material registers a
  function in `gfx.rehooks` to put its patch back. Without that, after High to Medium to High, "the road texture breaks".
- The last cascade (300 to 1100 m) is redrawn every other frame while the view holds still (under 0.6 degrees and 3 m since it
  was drawn, never after a cut). NOT watched driving through a bend in real time.
- In the coarse cascades, and beyond 90 m in the finest, a near square of props casts its FAR version's outline
  (`world/ShadowFar.js`, where that saves 3000 triangles or more). A square more than 1200 m off casts nothing
  (`Scatter._cull`). The player's `shadowProxy` is drawn only into the shadow maps.
- LESSON: a stepped or toothed silhouette in the sun throws a shadow whose teeth crawl as the camera moves (the map's texels
  are coarse). A flicker he reported twice at the end of a pit gallery was that, seen through a field, not z-fighting: found
  only by looking from his angle on his card, after a blind fix had failed. Where a thing need not be stepped, do not step it.
- EXPOSURE: the preset's, times 1.06 down to 0.80 as the camera faces the sun, eased over about a second, at once after a cut.
- NIGHT (his rule, `../02-owner-rules.md` Part A): "a general ambient brightness is lazy and terrible game design". Two
  general fills on roads exist in `TrackMesh.js` and are where a night re-review starts: `SPILL` (the same on every circuit)
  and `PIPE` (inside closed pipes: 0.03 on Solstice and Wake, 0.09 elsewhere). How they work: `road-pads-pipes.md`.
- The player's headlamp is one real spot light (`Game.headlight`), placed 0.15 m ahead of the car's foremost point
  (`CarModel.front`) so the car does not light itself. After dark it is always on, and dipped by a whiteout. By day it lights
  at full strength where the meter reads dark, and under a whiteout. Details: `cars-and-driving.md`, 'Headlamps'.
- A PLACE PUT IN SHADE: `Graphics.setShade(sun, sky)` turns the sun and the sky's light down and leaves what gives its own
  light alone (`sky-clouds-weather.md`).
- SHADE WHERE PARTS MEET (`Geo._shade`, at build): a vertex of one part that lies in or against another is darkened; a part
  wholly against another (a frame on a wall) is left alone. Glow is never shaded (`build(false)`).

### Surfaces and materials (`world/Surface.js`, `render/SurfaceTex.js`, `render/DecalTex.js`)

THE BAR, his words, 11 and 12 December: "truly high quality detailed models that are still game efficient .. near photo realism
.. high quality but game", "basic polygonal shapes are not acceptable", "using TEXTURES on our objects and worlds", "no mistakes
like faces the wrong way and seeing xray through objects, or parts floating / disconnected", "mechanical stuff need to LOOK
functional", "subtle lighting integrated", "professional work".
- EVERY PROP VERTEX SAYS WHAT SURFACE IT IS (`aSurf`; 15 kinds in `SURF`: paint, metal, iron, concrete, wood, masonry, rock,
  cloth, foliage, plaster, snow, thatch, ground, tile, hull). A kit hands its palette over once (`registerPalette(P)`) and each
  colour gets a surface by its NAME; `s.surf('metal')` says it outright. The shared prop material gives each surface its
  grain from one stack of 256 square tiling textures made at start (tone, roughness, height, bare metal): three samples a
  pixel, no triangles. Low quality goes without the relief (`relief: false`: one sample).
- The grain lies the same way on every face: level across it and straight up it, from the face's own slope. Of a roof whose
  tiles ran across on one side and up on the next he said: "why does the roof of that house look like it is uneven and
  clipping through the corner .. ensure you are texturing smart, like a roof .. the tiles should be similar from each angle".
- The LAND takes the same stack (`landSurf` on a world: [flat layer, steep layer, how pale a colour is always the first]).
- ROLLING LAND IS SHADED SMOOTH, STEEP ROCK KEPT IN FACETS (`landShade` in `SceneryBase.js`). The shared land material was
  flat-shaded everywhere, every 11 to 13 m triangle one tone ("hills and area read as weirdly geometric with very visible
  triangles"). Now a face is lit from the land's corner normals where it is gentle (under about 31 degrees), keeps its own
  flat normal where steep (over about 45), and blends between; no triangle is added or moved. The far ranges (`_rangeMat`)
  the same. Dreadnought (`Broadside.js`) and Wake (`Leviathan.js`) keep their own versions: they delete the define
  `LAND_FACET_MIX`. `#landfacets=1` is the old way. NOT SEEN from the seat on Solstice, Frostbite, Cinder or Starfall, and no
  timing was taken. His request and the steps left are in `../circuits/rapids.md`.
- THE LAND IS DRAWN FINER WHERE IT BENDS (17 December, `world/Terrain.js` `makeIsland`): a cell whose true land is off its two
  triangles by more than a threshold is cut into four, a neighbour of a cut cell becomes a fan through the shared mid-edge
  points (no cracks); gentle land keeps two triangles. `isl.drawnAt` gives the land AS DRAWN; strewn props stand on the lower of
  that and the land's own height (`SceneryBase._drawnNear`), while where they go is still decided on the land's own heights
  (asking the drawn land there reshuffled Rapids' whole layout). Merged land meshes count grid triangles (`gridTris`), so no
  draw is added. The grain and colour come from the world, not the face (`landGrain`, `aLandA`/`aLandB`). A world may opt out
  with `this.landRefine = false` (the Deeps does).
- SURFACE `hull` (index 14; `MAKE.hull` in `SurfaceTex.js`): a ship's plating (courses of plate cut into panels, some in
  diamonds and diagonals, dark seams with fasteners, small vents, worn figures). Any ship may use it (`s.surf('hull')`). ITS
  NUMBERS WERE SET BY HIM for Starfall's freighter (courses 2 m deep, panels 1 to 4 m): changing them changes her
  (`../circuits/starfall.md`).
- FAR THINGS DO NOT GLINT: in the prop shader (and on decals) roughness is unchanged within 120 m and never glossier than 0.72
  from 700 m. He had found the cause himself: "still seeing that rapid flickering on these distant ships .. seems to have
  something to do with the shiny highlights on the crates". NOT SEEN on his card. If it is not enough: the same for metalness,
  or a ceiling on the sun's highlight far off.
- DECALS (`s.decal(cell, …)` in `world/Geo.js`; cells named in `Surface.js DECAL_NAMES`, 39 today, drawn at load by
  `DecalTex.js`; ADD NEW CELLS AT THE END ONLY, a cell's number is baked into every prop that uses it). One quad in the
  prop's own draw: lit, with relief, cut out, casting no shadow, pulled toward the eye in the shader so it never fights its
  face. He asked: "continue working with your subagents through remaining work but … reevaluate all 'finished' models for where
  we missed opportunities to use decals or textures for improved performance with none or negligible visual fidelity loss but
  performance gains", and "it is important the decal versions are of similar quality to the original, that we don't lose too
  much". So the gate for any conversion is SAME LOOK FROM WHERE IT IS SEEN, before and after on his card; where the decal
  reads worse the geometry stays. What a decal cannot match: anything seen edge-on or against the sky, anything standing off
  its face, lit windows with depth. Guide: `DECALS-READY.md` in the project folder. The last ten cells came in rounds 15 to
  18: `leafcard`, `lancet`, `lancetlit`, `batten`, `tuftgreen`, `tuftstraw`, `frond`, `frondDry`, `stain`, `brickpatch`.
  LETTERING IS THE INVENTED ALPHABET (`stencil1` to `stencil4`): a helper once drew real digits and capitals and was sent back.
- MARKINGS IN EXACT PLACES (`world/props/decals.js`). The kit's textures are tiling grain: nothing in them is at a given spot
  on a given model, so lettering had been built of boxes, 16,000 triangles a ship. His words: "do make it support it, stop
  cutting corners". `figureSheet()` (the fleet's ten figures, made by arithmetic), `decalGeo(list)` (one mesh of flat
  patches, two triangles a figure, placed by `at`, `ax`, `up`), `decalMaterial()` (unlit: it darkens what is under it by a
  third, or lightens with `pale`). One draw a model. First used on Starfall's freighter (`ferryDecals`).
- LIT WINDOWS are not all alike. A glow face a builder marks as a window (`windowOf` in `Geo.js`) is a pane with its own
  number; `applyWindows` on the glow material makes most lit, some bright, some low, one in seven dark, a few the cold light
  of a screen, by that number and where the building stands. Solstice's `block` has a pane for every window.
- THE ROAD, its centre lights, pads, arches and pipes: `road-pads-pipes.md`.
- THE CROWD (`world/Crowd.js`; shader pieces `FIG_DECL`, `FIG_WEAR`, `FIG_CHEER`, `FIG_COLOUR`): each spectator gets its own
  skin or hide, hair, lights and size, and the crowd is lit by the sun. The figures: `general.md`. The cost: `performance.md`.

### Sky, clouds, fog, weather, snow in the air

All of it is in `sky-clouds-weather.md`: the baked sky and which sky a circuit gets, the clouds and his words on them, the
aurora, scene fog and its arithmetic, the snow-air pass `air()` with the lamp's beam, `Graphics.setShade`, the whiteout.

### Water, sea, shores; lava; ice

All of it is in `water-lava-ice.md`: WATER (rivers, the foam map and car wakes, the open sea and its chart, contact foam),
LAVA (`lavaBody`, flows and falls, the lake, `heatGlow` and its ten lamps, `ember`, the smoke on the lake) and ICE (`iceLook`).

### The road, pads, runways, arches, hoops, pipe glass

All of it is in `road-pads-pipes.md`, with the road's own light (`SPILL`, `PIPE`) and how wide roads stretch the road texture.

### Glow and lit things

- What gives light is drawn with the unlit glow material (`SceneryBase.glowMat`), a hair nearer than it is (polygon offset).
  Glow material polygon offset factor is 0 (was -1; units -4). With a slope factor, a glowing face seen nearly edge on from
  far off was pulled metres nearer: tube rims came through a sign's board from behind, shop letters came and went as the view
  turned. RISK, not seen: a lit pane lying in a wall's face may fight it at a grazing view; if so, give the constant part more.
- BAKED GLOW (`Scatter.bakeGlow`, `#glowbake=0`): glows that always draw every copy are baked per 1 km square. TRAP: the bake
  patches the window shader's text, looking for the line `float wp = 0.0;` in `applyWindows`; change that line and it warns
  and baked windows lose their seed.
- LIGHT THAT LIGHTS: beside the sun, the fill, the sky's cube and the headlamp there are no real lights in a race. Things are lit
  by `heatGlow` (lava and its ten lamps: `water-lava-ice.md`), by baked-light materials a world makes (`lamplit` and `lakelit` on
  Deeps, `floodlit` on Solstice for the rocket and jets after dark), or by glow geometry and bloom. A crystal on a roof became a
  lamp because he said "if they have a crystal on the roof it should be emitting some light"; when only the nearest six lit, at
  1.5, he saw buildings brighten as he neared ("are we doing glowing lights only when near or something?"), so a lamp that can
  drop out must already be dark when it does (Deeps: 0.55, faded over six tenths of the way to the seventh).
- BEAMS IN THE AIR are one soft mesh each (brightest looked through, nothing at the edge), from "we could have some additional
  spotlights in the canyon .. casting diagonal light illuminating some of the track and opposing walls .. see the soft
  lightbeams in the air .. physical props as if the race organizers installed spotlights". A dark road takes too little
  light to show it, so a pool of light is laid on the surface.
- VOLUMES, not shells, for anything that is gas or fire: a box or hull whose fragments walk their ray and add up the glow.
  Engine exhaust (`render/Plume.js`, one draw for every engine in a world; he had called polygon flame tongues "low effort
  and unfinished, why is it just some polygon cones? it even is clipping through the engines … these are scifi engines, they
  can be colorful like blue or magenta"), plasma (`props/plasma.js`), comets (`props/comet.js`: of the old ones, "just a
  glowing cone.. like didn't even try"), spouts (`props/spray.js`), fire (below). TRAPS: nothing of the volume may reach the
  box's walls or the box shows as a square of light; a jet drawn on its box's BACK faces is hidden by the engine's own parts
  from astern ("it feels like it is being drawn behind the engine"), so plasma is drawn on FRONT faces.
- LESSON: a glow that is dark from close and lit from further off stands a hair inside or behind a dark part: close up the
  part hides it, far off the depth buffer cannot tell them apart (the freighter's drive slot, 1 cm inside its housing). Look
  for that wherever a light comes and goes with distance.
- THE PROP KIT'S GLOW IS OPAQUE: never use glow geometry for something meant to be seen through (a faint pane made of it was
  a black wall). Use light ADDED in a material of its own, as the field over Starfall's stands does (`props/standfield.js`).

### Particles and fire

- "you must make fire look like fire, small embers, smoke, flickering, particles, you cannot just do a cone". And the standing
  rule: no fire, smoke or exhaust as polygons.
- SOFT FIRE (`world/props/softflame.js`) is every flame on a prop: a small box round each flame, ray-marched (white-hot core,
  tongues carved by rising noise, flicker that never loops, six kinds of colour). A prop says where its flames are with
  `flameSpots('prop', [{ p, h, r, kind, lean, dir, bright }])`; the scenery calls `this._fires = softFlames(this)`: ONE
  instanced draw a circuit. Spots registered while a circuit loads belong to that circuit only (prop names like `gantry`
  exist in every world); a call at a file's top level stays global, and `{ global: true }` asks for that by hand. Each pixel
  of fire is tested at the depth of the fire it shows, so a lip or a log in front hides it. `__softFlames = false` before
  loading is the old way. `Geo.flameGeo` (the polygon flame) is still in the file and is called by nothing.
- THE SHOWS' FIRES (`FLAMES` in `world/Shows.js`: bonfires, torches, hoops, tower tops) are soft fire too (`softFlamesAt`);
  only their sparks are particles. `__showFire = false` before loading is the old puffs.
- Deeps' bowls of fire are still the show's particle fire (`shows/deeps.js`, from `scenery.fires`): tongues gone in half a
  second, slower ones that redden into smoke, sparks; only within 340 m of the eye, 36 pieces a second a fire.
- The shows' particle system is `Fx` in `world/ShowTools.js`. A wave of light round a hoop is `softRing` (overlapping puffs),
  never a hard `RING`. Particles draw only the live ones.
- `render/Particles.js`: `SpeedStreaks` (past the cockpit) and `Sparks` (sparks, landing dust, confetti), fixed pools.

### Why far things flicker, and what was done about each cause

His reports, 13 December: "stuff in the distance is flickering bad in current builds and did less so in much older builds",
and the lead he found himself (under 'Surfaces', FAR THINGS DO NOT GLINT). Four causes, each with its cure:
- TWO FACES TOO CLOSE FOR THE DEPTH BUFFER. The old 24-bit buffer (near 0.6 m, far 90 km) could tell apart about 2 cm at
  450 m, 10 cm at 1 km, 40 cm at 2 km, and rounds 12 and 13 had added plates, frames, trims and lamps a few centimetres proud
  everywhere. Cure: the reversed float buffer (top of this file). Per model: parts that are not proud; `Geo._settle` grows
  the later of two parts in one plane at build (`general.md`).
- LIT DETAIL SMALLER THAN A PIXEL. Cure: the far resolve. Measured flicker in the 300 m to 1 km band, off to on: Deeps'
  street 0.889 to 0.473; Starfall 0.507 to 0.304, 1.42 to 0.91, 1.00 to 0.61; Solstice at nightfall 1.179 to 0.725;
  Rapids' gorge 2.44 to 1.77.
- GLINTS ON GLOSSY FACES. Cure: roughness raised with distance. A GLOW A HAIR INSIDE A DARK PART: move it clear.
- A STEPPED SHADOW CRAWLING (under 'Light, shadows and exposure'): do not step what need not be stepped.
Tried and taken out: a ceiling on far brightness (no difference by `__review.flicker`). Forcing the picture's scale by hand
did little. THE MEASURE ITSELF IS WEAK: `flicker` moves the camera along the road, so a curving road inflates it, and it
varied five-fold from run to run; fix the camera, stop the shows and take several runs before trusting a number.
He has not said the flicker is gone, and three of the cures were never seen on his card: `../circuits/starfall.md`, Open.

### Shader safety: NaN guards and other traps

- BLACK PIXELS WITH A GLOW HALO ON HIS CARD MEAN A NaN IN A SHADER (bloom draws the white edge round the black). The cloud's
  software renderer almost never shows them: once it did, at Medium, in a still nobody looked at. The cases so far:
  - `pow(1.0 - vAl, 1.6)` in the beams' shader, where a value that is 1 at every corner comes out of the card's interpolation
    a hair over 1 ("I am seeing glitching solid black things with white outlines something is wrong"); the same line had a
    `smoothstep` with its edges the wrong way round, also undefined;
  - `pow(1 - k, 1.4)` at the far end of a floodlight's pool on the road, at Kiln Rollers on Deeps ("big glitched thing in
    the road here ... seems to be from the spotlights"): `k` clamped, and the same `pow(1 - x)` guarded in seven other
    shaders (the note's count, not recounted);
  - `normalize()` of nothing in the land shading, which `mix()` carries even at a weight of 0 ("this rock has shader
    glitches or something");
  - `pow(x, 2.0)` of a negative in the first plasma shader: a black square at each engine well. That shader now also
    refuses to write a number that is not one. `Plume.js` has no `pow()` of a base that can reach zero.
  The beam, land and plasma guards are NOT SEEN FIXED on his card. RULE FOR NEW SHADERS: clamp what goes into `pow()`; guard
  every `normalize()`, `sqrt()` and division whose input can be 0 or negative; never `smoothstep(a, b, x)` with a > b.
- One NaN or overflow pixel far off is a flash across half the screen once bloom has it: the bloom prefilter rejects them and
  the water shaders clamp before fog.
- Inside a loop the card cannot work out a texture's blur: say it (`textureLod`, `textureGrad`), or it draws dots (clouds).
- A change to a shared material or shader is a change to every circuit that uses it. His rule: a look is changed on the
  circuit he is talking about and no other; give shared code a per-circuit value (declared in that circuit's own file, not a
  test on its name) and look at each circuit before shipping.
- A material that patches its shader must say so in `customProgramCacheKey`, or it is handed another material's program.
- GLSL words that are taken and cost a build each: `flat`, `cast`.

### The owner's call (not to be changed unasked)

- Speed lines (`SpeedStreaks` in `render/Particles.js`; the streaks in the composite) and motion blur (`BLUR_FRAG`). Known,
  left for him: the corkscrew's far road smears into blades and the Veil smears to a white wash at speed. Both are the blur.
- The boost flash (`fx.flash`, the white flash in the composite).
- The lava lake's pattern (`water-lava-ice.md`). The avalanche's design and Solstice's ringed planet
  (`sky-clouds-weather.md`).
- FOR HIM TO JUDGE, new looks from round 16 that nobody asked for by name: ice taking shadows on Frostbite and Wake; soft
  flames in place of polygon flames. (The other items of that list are per circuit.)

### Open, asked for by the owner

1. Night: the Solstice re-review, district by district, he picks the level (`NEXT.md` item 6). `SPILL` and `PIPE` first
   (`road-pads-pipes.md`). His night rule is said of all maps and Starfall and Dreadnought are night circuits too, with the
   pipe fill at 0.09: not in `NEXT.md`, and nothing there is to change until he looks at that circuit.
2. His wider point of 14 December, not in `NEXT.md`: "they both feel brighter then current game really .. like we lost a lot
   of the lighting". Glows, bloom and contrast were cut over many review rounds. Arches, hoops, pads and runways are lit
   again; kerb lines, lamps, signs, bloom and contrast are not looked at: compare old and new stills circuit by circuit
   before changing anything.
3. The distance flicker (13 December, reported twice): cures are in, he has not said it is gone. Not in `NEXT.md`.
4. In the other files of this subject: the moon and the clouds (`sky-clouds-weather.md`); the stretched texture on wide
   roads, the dotted line that thickens far off, the hologram invitation, the Barrel's light (`road-pads-pipes.md`).

### The assistant's list, NOT his tasks

- What else Medium and Low turn off that softens the picture (anti-aliasing, relief, post steps) was never compared with High.
- Point effects are sized in screen pixels, so differ between a 1080p and a 4K monitor.
- One fresh load showed the soft flames missing at the first still (taken as the shader compiling): watch for it.
- Not measured: the cost of fire's per-pixel depth (the flame draw can no longer be rejected early); the spouts' cost; the
  cost of ten lamps in the land's and props' shaders; a quiet timing of round 17.
- A PROMISE NOT KEPT: on 14 December the assistant wrote that it would tell him which shared changes of that day reach every
  circuit and were not looked at on the others, and put back per circuit anything he does not want. No sign he was told.
  The list: the glow's polygon offset, the land shading and its guard, no per-level pixel cap, and on the road the bright
  pads on pipe glass, the hoops lit on three faces and the arches at full strength.
- For the flicker, suggested by the assistant and not asked for: a nearer plane further out (0.6 m to 1.5 m).

### Tools and switches

- Round 17's engine cures each have a switch, pixel-equal on and off (true is the old way): `__perf.noProgSort`, `noNoseFirst`
  (no gain on his card, kept for cards bound by pixels), `noGroundLate`, `noAuroraLUT`, `noShadowSkip`.
- In the address: `#zrev=0`, `#noclip`, `#iceshadow=0`, `#landfacets=1`, `#glowbake=0`, `#nosurf`. Before loading:
  `__softFlames = false`, `__showFire = false`. Live: `gfx.cutsOn`, `gfx.post.farAA`.
- Measuring (`render/CardProf.js`): `__gpuBy(n)`, `__abPerf(key)`, `__cardTable(s)`. The per-draw timer puts 0.1 to 0.3 ms on
  whichever transparent draw comes first. `__review.flicker(…, { ab: true })` and `__review.ab(s, …)` compare both depth
  buffers in one frozen moment.
- `tools/quality-flip.mjs [track] [sample]` changes the level and back and shows whether a shader hook was lost;
  `tools/context-loss.mjs` takes the card away and gives it back. The sky's tools: `sky-clouds-weather.md`.
- To prove a screen effect is the cause: render the same frame with it on and off and difference the two.
More in `tools-and-testing.md` and `performance.md`.

### Not verified

- THE METER (15 December): its readings were calibrated on his card in Chrome. The read-back is WebGL2 core and should be
  the same in Firefox: not run there. He has not seen lamps switch by it.
- On his card: corner shading kept 9 to 18 m from the camera, on every circuit; point effects at 200 % by eye; the NaN guards
  (beam, land, plasma); the roughness-by-distance cure for far glints; the glow offset change on circuits other than Deeps;
  the freighter's drive-slot glow moved 3.5 cm clear of its housing (after round 13); cockpit shaders built at load (no hitch on the
  first switch to the seat); the headlamp ahead of the nose on night circuits.
- In Firefox: which depth buffer he gets (reversed float needs `EXT_clip_control`; without it far faces a few centimetres
  apart flicker). Not in the free camera's readout yet. How much of the shader warm-up finishes before a race.
- Never watched in real time: the far cascade's skip through a bend. Never seen with the far resolve on: interceptors close,
  the serpent show.
- Browser zoom other than 100 %.

### Stale comments in the code (reported to the coordinator; no code was changed for this file)

- `render/PostFX.js`, over `corners()`: the picture 'is drawn at nine tenths or three quarters' of the screen 'when the
  machine is working hard'. The size is the player's render scale now.
- `render/Graphics.js`, the header: the world pass and then the cockpit pass. From the seat the cockpit is drawn first.
- `render/Plume.js` quotes him abridged ('low effort .. polygon cones'); his full words are under 'Glow and lit things'.

### Trap: added light on a see-through picture (15 December)
The car pictures on the main menu and in the garage are drawn see-through (`render/Trophy.js`, clear alpha 0). Three's plain
`AdditiveBlending` adds the shader's alpha into the picture's alpha too, so a glow drawn in a box (the exhaust is walked inside a
hull) made the whole box opaque black there, though a race (opaque picture) never showed it. Glows that are walked in a volume
use `CustomBlending`, colour ONE + ONE. Alpha: the car's exhaust (`CarModel.js` `ExhaustMaterial`, which IS drawn on the see-through
pictures) adds an alpha AS STRONG AS ITS GLOW (the shader writes it; ONE + ONE). Adding no alpha at all was tried and is wrong:
a see-through picture's colour may not exceed its alpha, and on his card (Chrome, D3D11) the browser dropped every bit of glow
that lay over nothing but background, so only the part over the car's own body showed; the cloud's software renderer kept it, so
this shows only on a real card. The ships' exhaust (`Plume.js`, only ever in the race's opaque picture) adds none (ZERO + ONE). And `atan(0, 0)` is
undefined: guard it where a ray can meet nothing (both exhaust shaders).

### The car's exhaust is drawn from OUTSIDE its hull, starting at the nozzle's mouth (15 December)
`CarModel.js` `ExhaustMaterial`, `exhaustHull`, `EX_VS` / `EX_FS`; one mechanism for all four cars and every rival. It was drawn
from inside (the hull's far side), walking from the eye to that far side: wherever the nozzle's rim or the body stood in front
of the far side, the depth test threw the whole ray away, gas in front included, so the rim was drawn over the flame ("it is
layered wrong"). Now the hull's near side is drawn and the ray walks on to where it leaves the column (worked out in the shader).
For that to hold, nothing of the hull may stand beside the pipe or round its rim: the hull BEGINS AT THE NOZZLE'S MOUTH, as wide
as the mouth, and opens out over its first fifth; the gas fades before the hull's wall; looking into the pipe, the ray ends on
the mouth's plane and the pipe's inside glows there. Each design's jets give the mouth: the sixth and seventh numbers of a jet
(metres from the throat to the mouth, the mouth's radius in bore radii; the distance stays in METRES however the jet is stretched,
by the boost or the garage's flicker, or the mouth stands off the pipe's end in a gap that comes and goes: `nozzleJets`, and the Firebrand's three pipes, whose
mouths are 0.51 m beyond their throats). A new design's jets must give them too. The garage draws a COPY of the material, so the
per-car values (`dia`, `mouth`) are set on the copy as well (`_jets`). Checked: all four cars in the garage and in a race from
behind, the cockpit, a boosted Cinder lap, all eight circuits load; the ships' exhausts (`Plume.js`, the same blending and atan
fixes only, their colour maths unchanged) compared with this morning's on Starfall: the same.



### The car's flame: its length, and where its course is counted from (15 December)
About 1.4 m of flame out of the mouth at full boost on the two-pipe cars (`nozzleJets` len 1.5), about 1.5 m on the Firebrand (2.0
from its throat 0.5 m down the pipe). It was 2.6 and 3.0, and the owner: "much too long", then "if they are shorter they need to be
visible". The flame's course (hot core near the start, fading tail) is counted from the MOUTH, not the throat, in `EX_FS`:
counted from the throat, the Firebrand's deep pipes held the hot part inside, and a shortened flame came out as a dim tail.
The garage and menu flames burn steady at full length with a slight shimmer (`UI._burners`); in a race the length still follows
the boost (0.35 to 1 of full), with the base fixed on the mouth.

### Trap: a glow pass that draws the rest of the car black (15 December)
`render/CarLight.js renderGlow` draws a car's lit parts alone and lays them, blurred, over a picture with 'lighter'. The rest of
the car must only HIDE what is behind (depth, `colorWrite: false`) and see-through parts (the exhaust) must be left out: drawn
black, they wrote alpha, and once blurred and added that put a dark smear round the car and the black box back round the
menu car's flame ("why is the black outline back on the main menu?").

### Trap: one shader holding many kinds of thing compiles slowly on the owner's card (15 December)
On Direct3D through ANGLE (his RTX 3080 Ti and RTX 4070 laptop) a program is really compiled at its first draw, and a long
shader with several branches of noise loops compiles slowly: the garage's planet shader, all four planet kinds in one, took
2.1 s cold. Split by a define (`KIND`, one program per kind) it took 0.08 s; the whole garage went from 4.8 s to 2.7 s cold
(0.5 s once the driver has it cached). `renderer.compileAsync` did not help there: the work still lands on the first draw.
Measure a cold compile by giving every material a random define, then drawing (how: issues/reports or this note's history).
