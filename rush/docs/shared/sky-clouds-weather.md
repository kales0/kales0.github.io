# The sky, clouds, fog, weather and snow in the air

## Now

Split out of `rendering-and-shaders.md` on 15 December 2026 (that file was past its size limit once the first-pass reports and
the day's work were placed); the two point at each other. The sky and cloud parts were distilled from the old log that day and
checked against `src/render/Sky.js` and `Clouds.js`; the fog and snow-air parts were written from `render/PostFX.js`,
`render/Graphics.js` and `world/ShowTools.js` as they stand after the work of 15 December. Edit this in place.
This file says HOW each thing works. WHERE it is used and what the owner decided for one place is in that circuit's file
(the avalanche: `../circuits/frostbite.md`). The rest of the picture (post chain, light, shadows, glow, NaN guards):
`rendering-and-shaders.md`.

### Sky and clouds (`render/Sky.js`, `render/Clouds.js`)

- THE SKY IS BAKED: the air, a high cirrus veil and everything that lights the world are ray-marched once into an HDR cube
  (`skySize` 512 to 1536, `skySteps` 36 to 112 by quality). The same cube gives image-based light and reflections. Sharp things
  are worked out every frame in the display shader: stars, the planet, the sun's disc, the aurora.
- WHICH SKY: `World.skyName()` = the world's signature sky (`WORLD.sky`), else its `skyDefault` unless a time of day is pinned
  (`#tod=`), else the time of day rolled at start (`Game._rollSky`, never the same twice running). Signature skies: `aurora`
  (Frostbite), `ashfall` (Cinder), `orbit` (Starfall), `monsoon` (Rapids), `midnightsun` (Wake), `emberdusk` (Narrows and
  Deeps), `armada` (Dreadnought). Solstice has `skyDefault: 'dusk'`. Presets flagged `night`: `dusk`, `orbit`. `armada` is not a night sky (17 December); it has `lamps: true` (lamps always on, nothing dimmed).
- A preset is a full set: sky palette, cloud light, sun colour and strength, fog, environment strength, exposure
  (`Graphics.applyPreset`). A second sky can be prepared out of sight in a spare cube (`prepare`, `commit`).
- THE CLOUDS MOVE (`Clouds.js`; its header says how it works and what was tried and thrown out, so nobody tries those again).
  He asked: "some of our maps use kinda large cumulus clouds in the sky .. they look grainy and not great, they don't move even
  a little and it is the same shapes for every map .. could we improve this with a cloud system somehow .. how do professional
  games handle this and keep good performance .. ideally as a system it could slot into all levels that are using the current
  clouds .. each planet needs its own cloud identity .. ice planet is already mostly the aurora borealis and wispy clouds".
  They are drawn every frame in the sky's display shader, in front of the baked air; stars, planet and sun are seen through
  what they leave. Two textures made once (a 256 square of four tiling noises, a 64 cube of lumps), a slab of air, a march
  that closes on the place each ray enters a cloud and lights it there. No jitter, so no grain. Wind drifts the deck.
- The texture's red channel is the OUTLINE OF BANKS (`cell` 44 to 60 km on every kind; a bank is 8 to 15 km across); heaps and
  billows only fray the edges. (Once the heaps were the clouds: one puff a heap, in rows to the horizon, whatever `cell` or
  `cover` said.) Measured (`tools/cloud-cover.mjs`): cover mean 17 to 34 %, max about 50 %; the planet 42 to 97 % clear.
- HIS WORDS ON CLOUDS, 13 December: "at most half fill a sky with clouds" (the weather is measured against itself
  blurred, covers lowered per kind); "larger wider clouds look better then tons of tiny clouds"; of the planet: "don't try
  to fully avoid covering the planets cause that will look unnatural, I just need at least 30% not covered when it is a very
  cloudy sky .. 100% uncovered when the sky is otherwise full of clouds would be weird" (the weather crosses its face, but the
  deck over the face is broken by ragged, slowly shifting rifts).
- EVERY SKY ITS OWN (`CLOUD_KINDS`, by preset name; a preset may carry its own `cloud: {…}`): `golden`, `dawn`, `noon`, `dusk`,
  `ashfall` (fewer, bigger masses of ash lit red from under), `monsoon` (the tallest), `midnightsun` (fewer, wider banks: it
  was a mackerel sky of tiny clouds), `emberdusk`. `aurora` has `clouds: 0` (he found heavy cloud grainy there) and the space
  skies have none. The bake's own cumulus (`uCumulus`) is only for a sky with no deck; no sky uses it today, so reflections
  and the light on the ground have no cumulus in them (the cirrus is still there).
- Quality: `cloudSlices` 6 / 8 / 10 / 14 (`Sky.setCloudSlices`). Drawn after the world, so only visible sky is paid for.
- The aurora is curtains with rays (each curtain a line that can never close into a ring), its noise read from a 4096 by 1
  table (`auroraTable`). The ground's ice mirror draws the same with fewer slices.
- The sun's disc is 0.019 rad (half what it was: with bloom it was a white blot over a sunward road). A planet's night side
  takes the sky's own colour (no grey disc beside a crescent).
- TRAP: three numbers every new texture with `Math.random`, and the crowd is seated by the same dice. Making a texture
  before the crowd is seated moves the crowd (the two cloud textures did, on every circuit).

### Fog, weather and snow in the air

- SCENE FOG is exponential-squared (`FogExp2`): what shows of the scene at d metres is exp(-(density x d)²). It is thin next
  to the eye and steepens fast. At the avalanche's strength (+0.06 on Frostbite's own 0.0013): 91 % of the scene shows at
  5 m, 69 % at 10 m, 43 % at 15 m, 22 % at 20 m, 3 % at 30 m. So it is NOT true that there is almost none within 10 m: three
  tenths of the scene is fogged there. What is true: fog alone gives a near-dark, far-white picture, with the changeover a
  ring round the view in a tube. He had to press for that: "your explaination does not explain the bright rings, why is the
  fog not more uniform", "it is clearly much darker behind the car". Give the mechanism the first time.
- Density and colour come from the sky preset, or from a circuit's own `theme.haze: { color, density }` in its layout
  (Frostbite 0.0013, Wake 0.0011, Deeps 0.00055). For Deeps he asked for "some smokey fog at the far distance, just subtle
  kinda not solid": at 0.00055 that is a tenth at 600 m, a quarter at 1 km, half at 1.5 km.
- SNOW (OR ANYTHING) IN THE AIR, FROM THE EYE OUTWARD: `air()` in `COMPOSITE_FRAG`, fed by `gfx.air = { k, len, col }`
  (uniforms `uAir`, `uAirCol`). A SHARED MECHANISM: any circuit or show may set it; the avalanche's whiteout is its one user
  today. For every pixel it takes the distance along the line of sight from the depth texture and mixes the picture toward
  `col` by k x (1 - exp(-distance / len)), times a slow unevenness (0.82 to 1.18) sliding across the view so it reads as
  weather and not as a filter; never more than 0.94. It begins AT the eye and has no surface anywhere, so nothing can make a
  ring. The cockpit's own depth slice is left clear. It costs nothing while `k` is 0. At the whiteout's k 0.6 and len 12 m:
  20 % at 5 m, 34 % at 10 m, 49 % at 20 m, 55 % at 30 m, 60 % far off, on top of the scene fog above.
- THE LAMP'S BEAM IN IT: `gfx.lamp = { p, d, gain }` (`uLampP`, `uLampD`), set by `Game.js` each frame from the real headlamp.
  The same pass walks twelve steps along each line of sight, out to 90 m, close together near the eye, each line started a
  different part of a step in. At each step it takes the lamp's light there (a tight core inside a wide soft skirt, falling
  off with distance from the lamp) and adds it up: light seen from the side, which fog on a surface cannot show. The sum
  brightens the pixel TOWARD the lamp's colour and never past it. `gain` follows the lamp's own strength (1.2 at full), so
  there is no beam where there is no lamp; by day the lamps light in a whiteout (`cars-and-driving.md`, 'Headlamps').
- A PLACE PUT IN SHADE: `Graphics.setShade(sun, sky)` multiplies the sun's light and the sky's (`environmentIntensity`)
  against what the preset gives; it survives a new preset and a change of shadows; `setShade(1, 1)` puts it back. What gives
  its own light is not touched, so lamps and lit things stand out. The hemisphere fill and the headlamp are not touched.
- THE WHITEOUT (`whiteout(S, sh, w, sn = w, shade = 0)` in `world/ShowTools.js`) drives all of it from three numbers. `w`: the
  scene fog (its colour toward white, density +0.06 x w) and the air (`k` = 0.6 x w, `len` 12 m, `col` the fog's colour). `sn`:
  the blizzard sheets and the falling snow. `shade`: how far the place is shut off from the sky; it calls `setShade(1 - 0.9 x
  shade, 1 - 0.55 x shade)` (at full shade the sun is at a tenth and the sky's light at 45 %) and turns the fog and the air toward
  snow in shade (0.5, 0.44 and 0.34 off white in red, green, blue). `w = 0` puts everything back. After dark it is a thinner,
  dusk-coloured version (no circuit uses that today). WHY THREE NUMBERS: with one, "I feel like I am well out of the avalanchut a
  few seconds before the distance fog fades, it is lingering longer then it should"; and for the shade, "the avalance darkens the
  tunnel", "it got darker, and the light part was the cars headlights". Frostbite's avalanche is the only user and its design is
  his (`../circuits/frostbite.md`).
- TRIED AND THROWN OUT, do not bring back: raising the fog's density alone, three times (it is thin close to the eye whatever
  the density); TWO SHELLS OF HAZE ROUND THE CAMERA, 9 m and 18 m out (each left a hard ring where it met the road, proven on
  his card with them on and off, and they hid the flakes: "if you extend that fog to the camera or something, it makes no
  sense for it to hard cut off and make a line", "but like, make it fade"); eight even steps for the beam (rings in the glow);
  a cone with a rim (from the driver's seat, a white disc with an outline); adding the lamp's light on plainly (the middle
  clipped to a flat white patch).
- Falling snow, embers, ash and star dust are the scenery's weather points (`SceneryBase._weather`), sized through `PX`.

### The owner's call (not to be changed unasked)

- Solstice's ringed planet (do not restyle it in `Sky.js`). The avalanche's design (`../circuits/frostbite.md`): this file
  describes the shared tools it is made with, not how it should look.

### Open, asked for by the owner

1. The moon and the clouds (seen on Wake; the sky code is shared; `NEXT.md` item 7): "am I crazy or does it look liek the
   clouds are physically wrapping around the moon?". The moon's whole disc is drawn over the clouds, its dark side painted
   as clear sky. A moon is behind the clouds. Look at every circuit with a moon or planet when it is done.

### Not verified

- THE WORK OF 15 DECEMBER (the air pass, the beam, the shade): looked at on his card in Chrome in stills only, at High and
  once at Low. Not in motion (the game rests between looks), not in Firefox, not at 200 % render scale, not by him.
- The clouds in motion at speed (only pairs of stills); their cost on a real card; that there is no cumulus in reflections
  now, which nobody has looked for. The cloud cover figures are the note's; `tools/cloud-cover.mjs` was not run again.
- Whether the snow reads right at 200 % (`NEXT.md`, waiting on him).
- `NEXT.md` items 2 and 3 (the chute darker under the roof; the whiteout fading from the camera with no ring) still read as
  parked. Both are built with the tools above and wait on his eye.

### The assistant's list, NOT his tasks

- Not measured: what the air pass and its twelve steps cost while a whiteout is up.
- The avalanche's falling clods read as smooth dark lumps in the snow air (seen 15 December and left: the design is his).

### Tools and traps

- `tools/sky-shot.mjs <track> <az,el[,fov[,+seconds]]>` takes stills of the sky (and of the clouds some seconds on);
  `tools/sky-cost.mjs` gives the clouds' cost as a ratio, on and off; `tools/cloud-cover.mjs` measures cover.
- A TESTING TRAP: the avalanche re-arms only when the car is more than 60 samples before the chute or it has slept; put back
  into the chute while the last run is finishing, the car gets no avalanche. Start from 1950 m and wait for the last to end.

### Stale comments in the code (reported to the coordinator; no code was changed for this file)

- `render/PostFX.js`, over `air()`: 'Eight steps along each line of sight'. The loop takes twelve, and says why.
- `world/ShowTools.js`: `VEIL_VERT` and `VEIL_FRAG` (the two shells) are still exported, imported by four files and used by
  nothing; the comment over them, and two inside `whiteout`, still speak of the veil as drawn. One in `shows/avalanche.js`
  ('the fog and the veil round the camera') likewise. The file's first line still lists 'the sheet and veil shaders'.

- A space sky's planet (Starfall's Maelor): the glow round its limb runs on under the planet's soft edge (`halo` in Sky.js);
  it used to stop where the edge began, and that thin band, half planet and half bare sky, drew a dark line round the whole
  planet ("maelor has a kinda strong dark outline when I look at it", 15 December). The specks that showed over Maelor were Starfall's
  STAR DUST (scenery Starfall.js `skyLife`, `_weather`, within 260 m and 900 m of the camera, there to show speed), not the
  sky's stars, which the planet hides. Now the sky writes the picture's ALPHA as 0 where a space sky's planet is seen and 1
  elsewhere (solid things drawn first leave 1), and `_weather({ skyMask: true })` (additive only) adds each speck as much as
  that alpha says and leaves alpha alone: no speck over the planet, specks still over a road or rock that crosses it ("but
  only where I am seeing planet, if a road is over the planet I'd like to see tgem where to road is"). No extra draw.
  Nothing else reads the picture's alpha; anything that one day does must know the sky sets it. Seen right on his card.

- A planet or moon in AIR (any sky but space): its night side is drawn as the sky in front of it (`skyHere`), and that was
  taken after the stars were added, so the stars shone through its dark side ("I see stars through planets / moons in the
  sky", Solstice's ringed planet, 15 December). The stars are now kept apart (`starsAdd`) and left out of `skyHere`. Space
  skies were already opaque; Dreadnought's drifting sparks take `skyMask` like Starfall's star dust.

- THE CLOUD DECK IS IN FRONT OF EVERYTHING UP THERE (16 December, e3; "am I crazy or does it look liek the clouds are physically
  wrapping around the moon?"). Clouds.js used to CUT the cloud across the planet's face (to 5 %, gone by 1.6 radii): a
  moon-shaped hole in every bank, a dark ring on the Deeps. Now the display shader draws stars, aurora, planet or moon, rings
  and sun disc first and lays the deck over them; what the planet adds is hidden by `clHide` (the deck's opacity without the
  far haze, set by clouds()), so a far bank hides a low moon as a near one does. Near the planet the cover is thinned in a
  broad ragged clear patch (about 3 radii + 0.2 rad, outline bent by slow noise and drifting, up to 75 %), never a cut round
  the disc ("if some space is cut out near the moon, cut more beyond so it feel normal"). Disc clear min/mean: dusk 93/99,
  emberdusk 31/86, midnightsun 86/99. The Deeps' moon now glows through thin cloud: his call if too strong.
- The alpha mark now covers a moon in air too, as much as the cloud leaves it seen; Wake's twinkling glitter takes `skyMask`.

- SKY LIGHT ON THE WORLD AND ON THE CARS (b4, `issues/reports/b4-car-reflections.md`): Each sky preset has two sky-light values. `envIntensity` is the sky's image-based light on the
  world. `carEnv` is how strongly the cars reflect the sky; nothing else reads it. They were split on 17 December after the
  16 December lighting cuts dimmed the cars with the world; the owner, 16 December: "nope same reflection setting for the car,
  we don't fuck with it just because lighting conditions are different". `carEnv` holds each row's value from before those cuts
  (golden 1.0, dawn 1.05, noon 0.9, dusk 0.55, aurora 1.45, ashfall 1.6, orbit 1.5, monsoon 1.0, midnightsun 1.3, emberdusk 1.5,
  armada 2.3). Lower a world's sky light with `envIntensity`; never touch `carEnv` unless he asks about the car.

- A MOON'S LIGHT IN THE CLOUD IN FRONT OF IT (17 December, b5; his answer to whether the Deeps' moon should glow through
  cloud: "maybe? if it looks good and is realistic"). Display shader, after the deck: from the cloud a ray goes through (the
  deck's clHide and the bake's cirrus, 1 - baked.a) a forward share of the moon's light is spread over its disc and past its
  limb in a lobe 2 to 6 degrees wide (the aureole, browner at its rim, wider as the cloud thickens), the rest broad and
  faint; thin cloud glows round the moon, thick cloud leaves a dull patch, clear sky nothing. EVERY WORLD since 17 December: World.js
  `MOON_GLOW` 2 (1 is the light a drawn face can give, too faint beside sunlit dusk cloud), a world's `look.moonGlow`
  overrides it (World.js `_fill` -> `Sky.setMoonGlow`, uniform `uMoonGlow`); space skies take none. His words: "just seems
  like if the rule is light from moons and things shine through it would be more universal". Seen only on the Deeps. No draws.
- 17 December, checked on his card circuit by circuit with the free camera on the moon, glow on and off: the Deeps (thin
  cloud brightens at the limb), Solstice and Rapids (the ringed planet; by day nothing shows, rightly), Wake (crescent, a faint
  glow on its lit side), Frostbite (high cirrus haloes the moon). Cinder has no moon; Starfall and Dreadnought are space skies
  and take none. FIXED that day: over a crescent the glow had lit the cloud over the planet's NIGHT side as a grey haze
  (Solstice); now it leans to the lit side inside the disc as well as outside it (`side` in Sky.js).
- FROSTBITE'S MOON WAS NOT SEEN IN A RACE (17 December): the 'aurora' preset put it 22 degrees from the sun, a new moon lost
  in the glare. His words: "but frostbite has a moon..  seen from the garage view.. is the sky missing it when racing?". Moved
  across the sky, about 140 degrees from the sun ([-0.928, 0.36, -0.098]): most of its face lit, beside the aurora. The
  garage's pointer to it (GarageStage.js, Boreas's moon `sky.dir`) moved with it; the garage looks as before.
- TESTING A SKY ON HIS CARD: the game's own free camera (`__game.toggleFree()`; `__game.free.pos/yaw/pitch`) aimed along
  `uPlanet`; clouds can be drifted across a moon by adding to `uCB.w` (the deck's start time). A tab that shows the title
  screen has not started: `__game.requestStart('race', id)`.
- A MOON BY DAY IS VEILED BY THE AIR (17 December): `dayVeil` in Sky.js: by day a moon and its rings only ADD their light
  to the sky (dimmed to 0.38, a quarter of the sky's hue), so no part of them is darker than the sky round it (his: "the dark
  spots should kinda disappear into the sky .. not be darker then it"), by `PL_DAY` (the sun's height: smoothstep 0.08 to 0.5; none in space).
  Full on Rapids' 'monsoon' and the 'noon' sky; the Deeps 9 %, Frostbite 4 %, Wake, Solstice at dusk and space none. His
  words: "in bright full mid day daylight a far away planet or moon should be more faded / washed out by the sky color ..
  maybe tinted toward the sky color slightly". Seen on his card on Rapids (faint, bluish, night side gone into the sky) and
  the Deeps (unchanged).
- NO CUT ROUND A MOON (17 December, replaces e3's clear patch): the clouds' cover falls off round a planet or moon in a gentle
  bell (`clouds()` in Clouds.js: cover x (1 - 0.45 e^(-r^2)), r in units of 3 radii + 0.2 rad), so they simply form less
  there and every gap is the clouds' own edge. The patch it replaces had a steep edge that drew a clean hole in every bank
  crossing a moon. His words: "the opening needs to look natual like part of the clouds, the clouds just need to generate
  less around the thing, that cut away is so dumb"; why there is any thinning: "it was just my fear someone could race and
  never see the planets or moons, and the clouds are so dense / solid"; and its limit: "as long as the distribution of
  clouds seems normal and this won't be a giant weirdly specific hole with the rest of the sky full of clouds".
  MEASURED (tools/cloud-cover.mjs, 12 times over 4 h of drift; it now reports cover within 25 degrees of the planet, 25-60
  and the rest). Cover within 25 degrees, with no thinning / now / rest of the sky: the Deeps 27 / 21 / 20 %, Solstice
  17 / 10 / 37 (its sky is clearer there of itself), Wake 25 / 14 / 26, Rapids 49 / 38 / 26. Planet disc clear, mean (least):
  the Deeps 81 % (14), Solstice 98 (80), Wake 89 (30), Rapids 60 (4); with no thinning 71 (0), 88 (34), 70 (2), 49 (0). A
  first try at 0.6 and twice as wide left Wake and Solstice at 8 % round the planet: a clear zone.
- A SKY BODY'S SIZE ON SCREEN: tried 17 December and TAKEN BACK the same day. Drawing a moon at the same size anywhere on
  the screen (it grows toward the edge of a flat, wide view) made it change size as the camera turned. His words, first: "the
  moons / planets in the sky are bigger when I don't look at them (e.g. they are on edge of screen) and smaller when I look
  directly at them.. seems kinda odd and disorienting"; then: "the resizing on camera movie is odd  so we can return that
  functionaality to how it was". The true projection stays.
- THE RINGED PLANET IS 60 % AS BIG (17 December): `DEFAULT_PLANET.r` 0.155 to 0.093 (Solstice and Rapids, and the golden,
  dawn and noon skies). His: "this ringed planet is far too big in the sky, maybe 60% as big, and we can see how that feels".
  The clouds' thinning round it shrinks with it (its reach is 3 radii + 0.2 rad).

### Shadow offset per cascade (17 December)
Each sun cascade's `normalBias` is 0.8 of one of its texels, at least 0.06 m (render/Graphics.js, after `csm.update`): 0.14,
0.3 and 0.8 m for cascades 350, 780 and 2070 m wide at 2048. It was a flat 0.06, a fraction of a texel in the wider cascades,
and smooth-shaded rock seen from 60 m on shadowed itself in triangles and stripes. Looked at on his card: Dreadnought's
bore, Solstice and Frostbite start grids (unchanged); headless check clean on all eight.
