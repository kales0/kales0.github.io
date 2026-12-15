# Rendering, shaders, lighting, sky, post effects

## Now

Known current on 14 December (the rest is below, undistilled):
- Corner shading (`PostFX.js corners()`, `q.ao`): a pair of neighbours counts only when both are nearer, and the shade is none within 9 m of the camera, full from 18 m. Before that it drew the car's outline six times over on the ground beside it. Not looked at near the camera on other circuits.
- Everything drawn as points is sized through `core/Px.js` (`PX.value` = picture scale against the screen), so it is the same size on screen at any render scale. Sizes are still in screen pixels, so they differ between a 1080p and a 4K monitor: not fixed.
- Fog is exponential-squared: almost none within 10 m, solid by 30 m at the avalanche's strength. That alone makes a near-dark, far-white picture.
- Glow material polygon offset factor is 0 (was -1). Land shading and several `pow` calls are guarded against NaN (black pixels on his card).
- WATER, for any circuit that has it (the mechanisms are shared; Rapids is where cars drive in water today, and the owner
  noted "other maps may get water so it is not rapids only"):
  - Car wakes: each stamp is drawn with MAX blending and weighted per metre driven, so a wake looks the same at any frame rate
    and two crossing wakes are no whiter than one (`game/Wakes.js`, `render/Water.js`). A wake that looked right at 20 fps once
    vanished at 165 Hz: never scale anything by the frame.
  - Anything standing in water gets a white collar (`SceneryBase._contactFoam`); a world opts in by answering `waterAt` /
    `waterNear`. Shores get a swash (`shoreMaterial`). The open sea is `render/Ocean.js`; waves crossing still water
    `render/Swell.js`. A circuit lists its liquids in `liquids()`.
- Browser zoom: the 3D picture follows the screen's real pixels (soft past 200 %); the HUD and menus are only laid out for 100 %. Not tested.

Not yet distilled. The notes below were sorted here by a script from the dated log, oldest first; a later note overrides an earlier one. When this subject is next worked on, write what is true now in this section and delete the notes it replaces.

## Notes from the old log

### 2026-12-07-and-before · 4d-4 — the batch after `1796605268-d158`

- Water: uniform current across the river; shoreline foam (`edgeF`) along kerbs and banks; output of all three water shaders clamped and NaN-proofed before fog, and the bloom prefilter rejects NaN/overflow (the flickering bright pixels). Car wakes are stamped at any speed and last 3.2 s. None of this has been seen on a real GPU.


### 2026-12-08 · 4e · Audit, 8 December 2026 (read `AUDIT.md`)

- Heavy prop batches are cut into 500 m squares, small props are distance-culled and far props cast no shadow (`Scatter.buildSteps`, `Scatter.cull`, called from `SceneryBase.update`). `sc.built` entries are now per square. `globalThis.__noChunk` turns it off for comparison.


### 2026-12-08 · 4g · Deleting things safely, far versions, liquids (8 December 2026)

| Thing | Where | Named by |
|---|---|---|
| circuit | `src/track/layouts/<id>.js` | cups (`track/cups.js`) |
| world (sky, ground, road paint, districts, scenery class) | `src/world/scenery/<Name>.js` exporting `WORLD` (id = file name in lower case) | a layout's `meta.world` |
| kit (the props on routes, gaps, open stretches) | `src/world/kits/<name>.js` (`props(def)`, `traits`) | `meta.theme.extras.kit` |
| show (the set piece) | `src/world/shows/<name>.js` (`show`) | `meta.theme.extras.show` |

- **Start-up circuit is random** (`boot`): any circuit, a different one each launch; `#track=` still names one for the tools. Its time of day, where the world has more than one, is rolled at start as before (`_rollSky`).


### 2026-12-09 · 4n · The circuits' pictures are staged shots, and how each was taken is on record (9 December 2026)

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


### 2026-12-09 · 4r · Lava is one substance; the Great Wheel; the market's cost (9 December 2026, last pass)

**After he saw 4r's first pictures** (same session). "more larger and bigger clusters of rocks, more boulders, big rocks"; "those rocks look too dark from many angles" (with four pictures of rock from other games: black crust, fire in every crack, whole faces glowing); "adjust the lava hues throughout the level to be a bit more red, feels kinda brown in screenshots .. ensure we have a cohesive consistent lava coloring"; "the roof above the cars when going past the lavafall looks too artificial, can it look more like it is natural rock?"; "it likely needs the edge the lava flows down to be a bit less perfectly straight/curved too".

- **Hot rock is a material**: LIFE kind `ember` (SceneryBase; `anim: 'ember'` on a prop). On the lit prop material: crust that still takes light, plus fire in the cracks between plates, finer cracks, and faces glowing red, hottest low down (object height) and in patches that drift; the lava's texture laid flat on each facet, a different place for each instance. `_lifeMat` learned two things for it: `fh` (declarations for the fragment shader) and `uniforms()`. Used by `emberrock`, `emberboulder` (new: a five-metre boulder with four against it), `hangember` (new: teeth under a lip) and `lavamouth`.

- **The roof is rock**: the lip wanders in/out (`dw`, −1.2 … +2.6 m), up/down (`dl`) and has teeth under it (`dj`), per station; the underside is eight points across, each pushed about (`under`, `crag`, `jit`; never lower than about eight metres over the road, never nearer the kerb than it was); `hangrock` hangs from it and `hangember` along the lip. And it can be SEEN: `heatGlow`'s `lit` option. A NEGATIVE `heat` on a vertex is rock that is not hot but is lit by the lava, each facet by how it faces `lit` (a direction towards the fire); the underside has −0.9 at the lip falling to −0.12 at the wall.


### 2026-12-09 · 4t · A survey of the whole lap, and what was built from it (9–10 December 2026)

**The survey**: 47 driver's-seat stills round the lap (`tools/tour.mjs deeps "<s,…>" medium fp`). Found: the canyon walls were black shapes against the sky for most of the lap (the lava lit nothing above 4 m); no lava in the walls between set pieces; Sidewinder → Updraft was 2 km of dark canyon with nothing in it; the mesa top was bare.

- **The mesa top** (`_mesa`, beside the road): `hoodoo` (rock stacks, 20–46 m), `skylantern` (a paper balloon on a cord, moored to a post, swaying from the ground up; tied, not flying), and the Coils' crystal at house size.


### 2026-12-10 · 4u · The last third reshaped; eruptions; a lake that moves; geode masonry; high flag lines (10 December 2026)

**Also**: `heatGlow` far light at 0.6 gain; the Undertow lifted clear of the lake (it ran at y 2).


### 2026-12-10 · 4v · The Cinderback; a continuous roll through the Coils; smoke on the lake; the mesa filled (10 December 2026)

**What he said**: "the wyrm launches too late I was passing him and barely saw his head rising up"; "I don't like there being balloons outside on the surface .. this is a hot planet, a hot balloon would have terrible lift .. make the surface way cooler, lots more stuff"; "could there be a smokey mist rising off the lava, close to the lava surface and rising up dissipating .. careful not to obscure view too much, still want to let that lava glow through"; of the Coils, "it feels like I bank one way .. then level off straight, then bank another .. make the transition from 1 bank to another much more gradual over the distance so there is no level off point .. keep the same track distances and curves"; "when the wyrm rises up can we add rumbling and the ground shakes, even visually looks like it is breaking up a little .. (but should not impact our driving at all) .. maybe have the track near his area more cracked looking"; then: "we have wyrms on like 2 or 3 other maps already maybe you should be much more creative here? what about a demonic lava turtle .. it better look big and intimidating, and lavay, spikey, very detailed and animated beautifully, really lively, and deep rumbling sounds, ground shake, the whole thing".


### 2026-12-10 · 4w · The start line rebuilt; the Cinderback's roar (10 December 2026)

- `cinderpost` and `crystalpost` down both sides of the grid where the pennons were; `urn` and `spantower` redone in basalt for this world; the town on the rim and on the islands in the canyon's stone (`BASALT`), not whitewash.

**Fire that is fire** (he said of the gate's bowls, which had cones of light standing in them: "you must make fire look like fire, small embers, smoke, flickering, particles, you cannot just do a cone"). `bowl()` now holds a bed of coals and nothing else; the scenery records where every bowl is (`scenery.fires`: x, y, z, size; the gate's four, four a stand, every other post, the lip towers') and the show burns them (shows/deeps.js "FIRE THAT IS FIRE"): white-rooted tongues that are gone in half a second, slower ones that redden and go to smoke, sparks; only within 340 m of the eye, 36 pieces a second a fire. The urns down the grid are gone (the posts are there). Cones of light for flame are still what every OTHER fire in the game is (the Narrows' urns and lamps, other circuits'): not changed.


### 2026-12-10 · 4y · Ten things from an afternoon of his playing it (10 December 2026)

2. **"the turtle could use some more emissive light on them while he is sitting on approach, a bit too dark"**. The `beast` material has a level (`scenery.beastGlow`, uniform `uBeast`): lying, 1.75 and breathing; standing, 1. More of it shows at any level (a seam of fire along every crack of the texture, more light from below); the dome under its scutes is brighter; its crater spits while it lies.

3. **"audit for poorly placed props like buildings almost entirely inside rock and barely visible, reposition them"**. `tools/bury-audit.mjs <track> [fraction]` (new) measures every placed prop against the ground and the big rocks. It found 280 cliff houses, 71 halls, 8 towers and 116 awnings more than half inside the rock, many wholly: the Narrows sets a house 1.5 m INTO its wall with its front wall as far again behind that, which a wall as steep as these buries. `_seatHouse` (a hook in Narrows `_terraces`, used only here) stands each one's front wall half a metre proud of the rock; whatever hangs on a house follows. Now: 11 houses over half in, none over 64 %. Two stands at the gate were at the foot of the cliff inside the rock (`groundAt` does not know the lofted rock there): not placed. `_settle` (a new last step) takes out any house, stall, lamp or post on the flat that is 45 % inside a rock strewn after it (7 on this build).

8. **"not really seeing the smoky fog near the lava maybe it can be more intense"**. Four sheets (1.6, 3.4, 5.4, 7.5 m), more of the lake under them, half as thick again, warmer.

9. **"we could have some additional spotlights in the canyon .. casting diagonal light illuminating some of the track and opposing walls .. see the soft lightbeams in the air .. physical props as if the race organizers installed spotlights"**. `_floods`: sixteen rigs (`floodrig`: bolted to the wall, a deck with a hazard edge, a generator; `floodhead`: the lamps), one wall then the other every 300 to 400 m, not where there is light enough. Each throws one beam down the canyon on to the road and one across on to the far wall, warm and cold by turns. The beam in the air is one mesh, soft (brightest looked through, nothing at its edge). What it lights is LIT: the land and every prop take light from the six nearest (`heatGlow` `spots` in render/Lava.js; the show picks the six and fades them in from 740 m). No shadows. The road is too dark to take light, so a pool of it is laid on the surface.

- CHECKED on the build published: float check clean (18 570 things); full audit only the market's entries and the light meshes it no longer counts; sim-test 11/11; `check quick` all 8 circuits; the other seven circuits' fingerprints unchanged, deeps saved; bury-audit as in 3. race-test: two races, nobody lost, run BEFORE the two strips were moved off the left lane. Stills of each thing. NOT checked: nothing seen in motion or heard; the cost of the six lights in the land's and the props' shaders was not measured (six cone tests a pixel); the wheel's fangs were not checked against the flight by a tool, only by eye from the seat.


### 2026-12-11 · 4z · A second round from his playing it (11 December 2026)

3. **"chute lava is clipping through the edge not flowing over it"**. The chute had an apron across its lip and a post at each corner, and its length is scaled, so they stood out past the lip. Gone; its floor stops short of the lip and below the flow. The fall's rows are short at the lip, where it bends over.


### 2026-12-11 · 4ad · A long round from his playing it (11 December 2026)

5. **Rock that is not flat** ("all the rock on the map has a nice coloring and glow but seems very flat what can we do to improve the texturing?"). `heatGlow(…, { grain: true })` (render/Lava.js): drawn into every facet of the land, the raised rocks and the roof of rock, from world position alone: TIERS (old flows fifteen metres deep, each its own shade, a dark line under its ledge), COLUMNS (each tier cut into basalt columns in plan: upright joints on a wall, a causeway's polygons on the flat; each its own shade; the joints dark, and dully alight within sixteen metres of the lake), a half-metre grain, and a BUMP (the normal leans into every joint and ledge). Fades out between 150 and 330 m. Not on props (they share one material with the houses).

13. **Crystals give light** ("if they have a crystal on the roof it should be emitting some light"). `geodecrown` is three times as bright in itself; and every one is a LAMP (`_crystalLights`, 554): the land's and the props' shaders take ten lights now (was six): the four nearest organisers' lights and the six nearest crystals within 170 m, each crystal faded as it comes to be the seventh nearest so that none is seen to come on. A crystal's light has no cone (cosine -1: everything under it).

16. **A second outcrop** ("it is weird this is the only rock outcropping .. maybe add 1 here too .. without as much glow"). `_outcrop`: a buttress of six stepped courses on the blank wall 100 m beyond the Cauldron's landing, 130 m long at its foot, following the wall; no fire.


### 2026-12-11 · 4ae · The same day, from the build of 4ad (11 December 2026)

5. **Ships over the market** ("ships fly across the market then .. disappear into the rock face .. they should hover around, move slowly, you could have the odd 1 rise up into the sky or new ones come down, but they cannot go through rock"). The five sleds each keep to a stretch of the market, 40 to 56 m over the streets and never more than 50 m off the middle of the road (30 short of either wall): they drift from place to place at five or six metres a second and wait; every minute or so one goes straight up and is gone, and comes straight down somewhere else on its stretch.

10. **Shiny rock** ("since we textured them the rock walls seem too .. shiny? I get these bright highlights when I look from the side"). The bump leant the normal as far as the slope between two pixels asked, which at a glancing angle is anything. It is never more than a fifth of the way over now, there is none on a face seen at a glancing angle, and the joints themselves fade where a pixel is wider than a joint.

11. **Buildings brightening as the camera nears** ("are we doing glowing lights only when near or something?"). Yes: that was the crystals' light (4ad, 13), which only the six nearest give, at 1.5. It is 0.55 now, reaches 260 m, and each fades over six tenths of the way to the seventh nearest: a glow, not a floodlight coming on.

12. **Haze** ("some smokey fog at the far distance, just subtle kinda not solid"): `theme.haze`, density 0.00055: a tenth at 600 m, a quarter at a kilometre, half at a kilometre and a half.

- The lights loop in the land's and props' shader leaves a lamp as soon as the pixel is out of its reach.


### 2026-12-11 · 4af · Clouds that move, and a sky of its own for every world (11 December 2026)

He: "some of our maps use kinda large cumulus clouds in the sky .. they look grainy and not great, they don't move even a little and it is the same shapes for every map .. could we improve this with a cloud system somehow .. how do professional games handle this and keep good performance .. ideally as a system it could slot into all levels that are using the current clouds .. each planet needs its own cloud identity .. ice planet is already mostly the aurora borealis and wispy clouds". To be done last, after the review and clean-up of 4ae.

- WHAT THERE WAS. The cumulus was in the sky's BAKE (`render/Sky.js`, `BAKE_FRAG`): a jittered ray-march into the cube. The jitter was the grain; a bake cannot move; every circuit baked the same weather with another seed.

- WHAT THERE IS: `src/render/Clouds.js` (new; its header says how it works and what was tried and thrown out). The clouds are drawn every frame in the sky's DISPLAY shader, in front of the baked air and behind nothing; stars, the planet and the sun's disc are seen through what they leave (`vis *= 1 - cloud`). Two textures made once (a 256² of heaps and weather, a 64³ of lumps), a slab of air, a march that closes on the place each ray enters a cloud and lights it there. No jitter, so no grain and no shimmer. Wind drifts the deck, the lumps drift another way, the weather drifts over both.

- The bake keeps the air, the high cirrus veil, and everything that lights the world; its cumulus is now only for a sky with no deck of its own (`uCumulus`, set in `setPreset` and in the spare-cube path of `prepare`/`bakeNextStep`, saved and put back with the rest). So reflections and the light on the ground no longer have cumulus in them (the cirrus is still there).

- EVERY SKY ITS OWN (`CLOUD_KINDS`, by preset name; a preset may carry its own `cloud: {…}`): `golden` fair-weather heaps; `dawn` long low banks; `noon` small, bright, many; `dusk` heavy, dark against the light, bright-rimmed; `ashfall` (Cinder) a streaked lid of ash lit from under; `monsoon` (Rapids) great white banks, the tallest; `midnightsun` (Wake) a high mackerel sky; `emberdusk` (the Narrows, the Deeps) rose heaps with dark, fire-lit undersides. `aurora` (Frostbite) has `clouds: 0` and the space skies have none: unchanged.

- QUALITY: `cloudSlices` in Settings (6 / 8 / 10 / 14 for low … ultra): how finely the slab is stepped through; `Sky.setCloudSlices`, set by World at start and on a change of quality.

- The sky was already drawn after the world (World sets `renderOrder = 1000`), so the clouds are worked out only for sky that can be seen.

- `check quick`: all 8 circuits clear. Fingerprints: ONE row changed on every circuit, the crowd (a few figures more or fewer, standing elsewhere): making the two cloud textures takes eight more throws of the dice before the crowd is seated (three.js numbers every texture with `Math.random`), and the crowd is seated by the same dice. Nothing else in any world changed; all eight saved again.


### 2026-12-11 · 4ag · "game broke when I hit this jump": a still picture with the race going on behind it (11 December 2026)

**What the symptom says.** In `Game.frame` the HUD is written early and the picture drawn last. Anything that throws in between leaves exactly what he saw; and it stays for good if it throws every frame. Two ways to that were in the code and are closed: (a) the list of things the scenery fired (`sc.booms`) was cleared AFTER they were played, so one event that threw was played again next frame, and threw again, for ever; (b) any number that is not a number handed to the audio (`setTargetAtTime(NaN)` throws) in the engine's update, every frame. The other thing that fits is the graphics card dropping the page (WebGL context lost): three.js stops drawing and everything else carries on; the game neither said so nor baked its sky again when the card came back.

- NOT CHECKED: the freeze itself, which was never seen here. If it was the card (his is a real one; this is a software renderer), the cloud shader of 4af is the newest thing on it and the first to look at.


### 2026-12-12 · 4ak. The review, second sitting: surfaces, contact shade, windows; positions; ~70 props rebuilt (12 December)

The owner raised the bar in the middle of the review: "truly high quality detailed models that are still game efficient ..
near photo realism .. high quality but game", "basic polygonal shapes are not acceptable", "using TEXTURES on our objects
and worlds", "no mistakes like faces the wrong way and seeing xray through objects, or parts floating / disconnected",
"mechanical stuff need to LOOK functional", "subtle lighting integrated", "professional work". And then, of a still:
"why does the roof of that house look like it is uneven and clipping through the corner .. ensure you are texturing
smart, like a roof .. the tiles should be similar from each angle".

- **Shade where parts meet** (`Geo._shade`, at build): a vertex of one part that lies in or against another part is
  darkened; a part wholly against another (a frame on a wall) is left alone. Glow is never shaded (`build(false)`).


### 2026-12-12 · 4am. The crowd (12 December)

- A corner's colour says what it is (cloth takes the seat's colour; hair, skin, light, gear, metal, hide are numbered below
  nothing in the blue) and its `aSurf` says what part it is (arms 1–4 swing about the shoulders, 5 stirs, 6/7/8 are worn by
  some: helmet or hair, pack). Shader pieces FIG_DECL / FIG_WEAR / FIG_CHEER / FIG_COLOUR; each spectator gets its own
  skin or hide, hair, lights, size; lit by the sun.


### 2026-12-12 · 4aq. The grid in the shade and the lines on the sea (12 December)

The owner: "a weird grid pattern in shadows here not visible when close or very far", "seeing it on other things too like
this balloon", "and the water". It was the corner shading (`corners`, render/PostFX.js): it read depths at places between
texels of a picture that is drawn at 0.9 or 0.75 of the screen's size on Medium/Low or when the machine is working hard;
the two neighbours of a pair were then not mirror images on anything sloping away, the pair did not cancel, and the error
repeated every ten rows (or four): dark lines on the sea, a grid on oblique faces, at the distances where a texel is a big
step in depth. Reproduced on Medium (my stills had always been at full size, where it does not happen). Cure: every depth
is `texelFetch`ed from a whole texel, each pair a whole number of texels either side of the pixel's own; a hollow must be
deeper than depths can be told apart at that distance; and the shading ends by 220 m (it was 380). Seen clean on Medium
over the sea and on a floating island.


### 2026-12-12 · 4au. Round 7 merged on six circuits; the owner softens "not earth" (12 December)

- Checks on this build: `check quick` clear on all eight; `lap-test boost` PASS, nothing thrown, on solstice, deeps,
  cinder, frostbite, starfall, dreadnought (rapids and wake unchanged since the interim); inside-out clean on solstice,
  deeps, cinder; sky audit: rockets, searchlights, radar, turrets clear; float audit of solstice clean in three strips of
  four (the fourth did not report: TO RERUN); zfight leftovers for the next helpers: solstice radome 0.11 m², deeps
  foundry (2 lit/lit pairs).


### 2026-12-13 · 4ay. Starfall and Dreadnought round 9; the fork gantry (13 December)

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


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

- SOLSTICE: tank; floatrock crystals in sockets with veins (props/liftcrystal.js); sky-carrier underside with lift fans
  (props/liftdrive.js), stern and bay hulls plated; four shapes of horizon sea stack; hamlets along the bay (`_harbours`: jetties,
  stilt huts, moored boats head to wind); `hoverstand` rebuilt as a floating grandstand (props/hoverstand.js), 15 placed;
  23 floodlight masts light the canyon run at night (`_canyonLight`); the parade dragon (props/dragon.js); tower windows from a
  varied sheet; start gantry, billboard, grandstand backs.


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

- SKY (render/Clouds.js, Sky.js): THE CLOUDS ARE REALLY FIXED. The shader had treated the "heaps" texture channel as the cloud
  itself, so at low cover every heap became one puff in rows to the horizon whatever `cell` or `cover` said (why round 12's
  change did nothing). Now the red channel is the outline of BANKS (cell 44-60 km on every preset; banks 8-15 km across),
  heaps and billows only fray the edges, lighting uses a blurred copy. Cover mean 17-34 %, max about 50 %; the planet keeps
  42-97 % clear. Aurora as curtains with rays (no more rings); the sun's disc halved; a planet's night side takes the sky's
  colour (no grey disc beside a crescent).

- FROSTBITE: iceberg (props/iceberg.js), ice palace (props/icepalace.js), bonfires as soft flames, lodge and chalet backs
  (small fittings in no-shadow twins), wyrm haze, race flags, chute lamps and boards, the Crevasse landing's trestle as two
  braced towers with a girder.

- SHARED: TrackMesh U5-U7 (Starfall loop underside, Rapids tan strips at s 4080-4230, Solstice Cliffhanger "wall" = the sea
  seen from a road 90 degrees up a cliff; zfight/inside-out on the new road geometry); landing trusses do not reach the
  piers; the corkscrew's far road smeared into blades by motion blur (WAKE-H13: Post); a pale strip in the land's vertex
  colours beside Wake's road s 5000-6750 (Terrain.js); whether RoadDetail's last change brought back Starfall's glitter
  (s 1260-1920 by day); deeps.js still emits hard `EMBER, RING`s; Shows.js hoop RINGs.


### 2026-12-13 · 4bh. ROUND 14 (13 December, evening): decals, fewer triangles, and what a frame really costs. Built on 4bg.

THE OWNER ASKED: "continue working with your subagents through remaining work but … reevaluate all 'finished' models for where
we missed opportunities to use decals or textures for improved performance with none or negligible visual fidelity loss but
performance gains", and during it: "it is important the decal versions are of similar quality to the original, that we don't
lose too much". So every conversion had one gate: SAME LOOK FROM WHERE IT IS SEEN, before and after on his card; where the
decal read worse the geometry stayed (and several did: listed below).
HOW: one helper a circuit plus shared ones, as rounds 12-13; briefs agents/r14-*.txt (common part r14-common.txt), launch notes
agents/LAUNCH-r14.md, EVERY HELPER'S REPORT in agents/r14-reports.md (read that for the detail this section leaves out), logs
agents/logs/r14/. The helpers' Chrome prompts: after the owner restarted Chrome and Claude, new helpers' tabs opened unasked.
A helper that finishes can be given more by `SendMessage` to its id (it resumes from its transcript, no new agent).

- THE DEPTH BUFFER IS REVERSED (near 1, far 0, 32-bit float; `Graphics._reverseHooks`; three r170's own switch sets
  EXT_clip_control the wrong way, so we set it; `#zrev=0` = the old way; without the extension the old way by itself). It cures
  the fighting of close faces far off (1-3 km band: flicker down up to 19 %). ANY shader that throws a vertex away must throw
  the whole primitive (render/Plume.js did it a corner at a time: a bright line across the screen with z in 0..1).
  `__review.flicker(…, { ab: true })` and `__review.ab(s, …)` measure both ways in one frozen moment.

- CINDER: ember cracks as single quads (chartree x1744, fumarole x651); the Crystal Cave's contents not drawn from afar
  (`_caveCull`); lava pools drawn by Lava.js; forge roof windows and anvilstand doors as decals.

- FROSTBITE: lipfence, chutemast, lodgebase, igloo lighter (hidden faces); lodge windows and shutters as decals; ice-fishing
  camps on the lake road and lamp masts on the three raised stretches; snow on the snowshed; banner lettering.

- DREADNOUGHT: deck paint as faces (15216 → 5276), bridge wall plates as `panel` decals, ports with `hatch`; the quarry's
  bench faces pale and bedded with 14 scarps; conveyor houses and deckstand backs rebuilt; derricks and light towers on the
  empty stretch.

- DREADNOUGHT: H7 (white glare of TrackMesh's landing end at s 611-620 seen from s 540); turret, beacon, fighter, frigate,
  engine, launch, rig, x_turret, borering, roadpod and the capital ships' plating not triaged; quarry's east half in shadow.


### 2026-12-13 · 4bi. ROUND 15 (13 December, night): FEWER DRAWS, the rest of the far flicker, round 14's leftovers and a review of it. Built on 4bh.

- DEEPS: THE "UNIFORM BRIGHT COLUMN" AT THE GREAT WHEEL WAS ITS LAVA CHANNEL SEEN EDGE-ON (a bare glowing torus), never the
  pours: the channel is an iron trough with crusted lava now (face-on a little less bright); pours ropier with a spreading
  foot; cablestation far back with every light; the monolith is a shrine stone (ledge, bowls with shards, a cloth).

- DREADNOUGHT: haultruck far back (keeps grille and load); small decals on turret, beacon, rig, roadpod, x_turret (judged on
  sheets only); THE QUARRY IS SEEN FROM NOWHERE A DRIVER GOES (sight lines checked): no more work on it; masts and light
  towers on the right bank's crest at s 6400-6950; no road pod in a jump's gap (H7: the headlamp lit one before the Catapult's
  landing: cured by the coordinator in Broadside.js).

CHECKS ON THE PUBLISHED BUILD `1797203824-5c4a` (over `1797199821-5379`): cloud `check.mjs quick` all clear on 8 circuits;
`lap-test.mjs <id> boost` PASS on all 8 (geometries, textures, heap level from start to end); on his card `up()` errs empty on
all 8 at High and at Medium, and at Low on Solstice, Deeps, Starfall, Cinder; one drone sheet a circuit against the published
round 14 (same pictures). The parked freighter's near/far pair seen by the coordinator: same hull, stripe, legs and engine
blocks; the far one loses the deck fittings and engine-bay machinery and is a shade paler.

- CINDER: crater mist bank; crane, banner, obelisk decals; POLYGON FIRE still in the gantry board's end braziers and the
  forge's work bays (`flameGeo`); the cave's contents never seen through a mouth from afar.

- DREADNOUGHT: decals not seen close on placed copies.


### 2026-12-13 · AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)

- STARFALL COMETS (world/props/comet.js, new): were a rock trailing two glowing cones ("just a glowing cone.. like didn't even
  try"). Now a small two-lobed nucleus in a coma, with an ion tail (thin, blue, straight) and a dust tail (broad, cream,
  curving), drawn as one soft volume a comet (a box's back faces, 40 samples a ray crowded round the axis). The tails point
  away from the SUN (`this.sunDir`), set every frame in the mover.

- PLASMA, drawn in front: the jet was drawn on its box's back faces, so the engine's own vanes and sleeve hid it from astern
  ("it feels like it is being drawn behind the engine"). It is drawn on the box's FRONT faces now, starts at the well's
  mouth, and has a small bloom there; nothing of it may reach the box's walls (an earlier try showed the box as a square of
  light).

- THE TRANSOM'S DRIVE SLOT WAS DARK FROM CLOSE ASTERN AND LIT FROM FURTHER OFF (the owner noticed). Its glowing field stood 1 cm
  INSIDE the dark housing's after face: up close the housing hid it; far off the depth buffer could not tell 1 cm apart and
  the glow showed through. Moved 3.5 cm clear of that face, the vanes just astern of it. NOT SEEN on the owner's card: Chrome
  dropped its connection before the still. The same fault (a glow a hair inside or behind a dark part) is worth looking for
  wherever a light "comes and goes" with distance.

- THE DISTANCE FLICKER, A REAL LEAD FROM THE OWNER: "still seeing that rapid flickering on these distant ships .. seems to have
  something to do with the shiny highlights on the crates" (the convoy's ships, about a kilometre off). So: SPECULAR glints
  on small polished faces far away (the coordinator's earlier try capped emitted brightness, which is not this). FIX, in the
  shader every prop shares (render/SurfaceTex.js, after the roughness line): the further off a surface is, the rougher it is
  drawn: unchanged within 120 m, never glossier than 0.72 from 700 m on. All eight circuits pass check quick. NOT SEEN ON THE
  OWNER'S CARD: Chrome was not connected. If it is not enough: the same for metalness, or a ceiling on the sun's highlight
  far off.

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


### 2026-12-14 · 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

- A CAMERA CUT is detected (`Graphics._cutCheck`: the camera more than 3 m off its predicted course or turned more than 30
  degrees in a frame; `gfx.cutsOn = false` = the old way) and the post chain drops last frame's blur and the far resolve's
  history (`post.cut()`), exposure snaps: the first frame after a respawn or a camera change is no longer smeared.

- Ice takes decals (`applyDecals` in SurfaceTex, used by Ice.js; not the planar ground ice).

- His card: `up()` errs empty on all 8 at High and Medium, and at Low on Solstice, Frostbite, Cinder, Wake. One seat sheet
  and one drone sheet a circuit (Frostbite's seat sheet against the published game's: the car identical). `abFeature` at
  Frostbite's start for fleet, crowdBatch, roadRuns, glowBake: on/off differs less than on/on.

- Tried and put back: the ice palace's lancet windows as decals (they lose the glowing lights and the frames' depth).

- FOR THE OWNER TO JUDGE (new looks nobody asked for by name): ice taking shadows on Frostbite and Wake; soft flames in
  place of polygon flames; Solstice's tree crowns; the mammoth's coat; the great ice arch after the Slot; Wake's sawn berg;
  Deeps' monolith seam; Frostbite's lantern ropes with pennants.


### 2026-12-14 · 4bk. ROUND 17 (13 December, late; 14 December UTC): what a "card-bound" frame really is, fewer draws and state changes, fire that obeys depth, a review of round 16 and each circuit's weakest things. Built on 4bj. Published `1797222637-7b95` (over `1797215209-03a4`).

**THE OWNER, 13 December: "did you add more dashed lines to the roads recently? I thought we had a center dash only … the
center dots are lights, but more painted dashed lines are weird for a race track to have."** They were not new (two rows of
faint lane dashes, one every 18 m, in the road texture since the Crossroads rounds; RoadPaint.js was unchanged since the
oldest archive at hand). REMOVED (RoadPaint.js): the road has the centre LIGHTS, the kerbs and the edge lines, no painted
dashes. This replaces the older note "lane dashes are sparse and faint".

**The engine (render/Graphics.js, Ground.js, Sky.js; new render/CardProf.js = console tools `__gpuBy(n)`, `__abPerf(key)`,
`__cardTable(s)`).** Each cure pixel-equal by on/off comparison; `__perf.noX = true` is the old way:

- the last shadow cascade redrawn every other frame while the view holds still (`noShadowSkip`: under 0.6 degrees and 3 m
  since it was drawn, never after a cut). NOT watched driving through a bend in real time;

- The post chain was measured and left: nothing to take without a visible change.

- The player's `shadowProxy` is drawn only into the shadow maps (`shadowMap.render` wrapped in Game.js).

- CINDER: the cave seen through a mouth (each end a craggy funnel with a ragged arch: a rock face with a lit cave inside);
  obelisks' inscriptions as decals in the invented script; crane windows / louvre / hazard bands as decals; the smelter's
  ladle no longer a black lid; geode crystals with a darker column down each face (same shapes: not a full cure).

- STARFALL: the cube over each figure's helmet is a bead on a whip from the pack; rounder suits with joint rings and hoses;
  two asteroid shapes with broken faces, darker, a shade a copy; tank depots 66 scattered → 14 in rows on a fuel main; solar
  frames with depth. The lattice got gussets and a walkway and STILL reads as a wire grid at 200 m.

- DEEPS: monolith seam as a groove with lips, dark walls and lit crystal points (props/monoseam.js); crystal clumps as smoky
  mineral; the arch at s 1400 as broken bedded rock; the "cow hide" boulders as sawn geodes (they lacked `tintGlow`).

- WAKE: the lines on the canyon wall at s 7744 were the ground ice's texture smeared down the wall (steep facets take it
  from the side now); bonepile rounder (near 2174 → 3218, far 698).

- A quiet timing of the whole round; the cost of fire's per-pixel depth; the spouts' cost while one stands.

- One fresh load of the fire helper's showed the flames missing at the first still (taken as the shader compiling): WATCH.


### 2026-12-14 · (no heading)

### Checkpoint: fog clears with the roof; headlamp light ahead of the car (14 Dec)

**1. Fog lingering.** Owner: "I feel like I am well out of the avalanchut a few seconds before the distance fog fades, it is lingering longer then it should". CAUSE: my change an hour before tied fog and flakes to one number that outlasted the roof. DONE: two numbers. `sh.white` (fog, veil) follows the roof: gone 260 m before the chute's end. `sh.snow` (flakes, the map's falling snow) lessens to the chute's end. `whiteout(S, sh, w, sn = w)`. Read in the page along the chute: fog +0.060 at 1000 m, +0.030 at 1700, +0.016 at 1900, +0.003 at 2000, 0 from 2100; flakes 0.95 / 0.67 / 0.56 / 0.42 / 0.27 / 0.13 / 0.05 at 2320. He then said "the snow seems better I think" (the original flakes, with the scale fix).
