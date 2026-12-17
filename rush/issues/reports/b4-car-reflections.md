# b4: the car's reflections the same on every circuit (17 December)

Bottom line: the cars (yours and the rivals', paint, glass, trim, wheels, cockpit nose) now reflect the sky exactly as strongly
as before the lighting cuts of 16 December, on every circuit; the world's own dimmer sky light stays as it is. Shared code
(three files); no draw added. The garage, menus and podium are untouched (their own scenes; the new value is never set there).

## 1. The cause (with the evidence)
- three r170 gives a lit material that has no `envMap` of its own the SCENE's `environmentIntensity` as its reflection
  strength, and then does not read the material's own `envMapIntensity` at all (`node_modules/three/build/three.module.js`
  30973: `if (material.isMeshStandardMaterial && material.envMap === null && scene.environment !== null)
  m_uniforms.envMapIntensity.value = scene.environmentIntensity`). The car's paint (1.25) and glass (1.6) values in
  CarModel.js have therefore never been in effect during a race.
- The race's scene takes that value from the sky preset: `Graphics.applyPreset` / `setShade` set
  `scene.environmentIntensity = p.envIntensity * shade`. The 16 December lighting work lowered `envIntensity` on five rows of
  `render/Sky.js` (from base-1216c to base-1216e): dusk 0.55 → 0.35 (Solstice at nightfall), ashfall 1.6 → 0.4 (Cinder), orbit
  1.5 → 0.6 (Starfall), emberdusk 1.5 → 0.45 (the Deeps), armada 2.3 → 0.8 (Dreadnought). Every car on those circuits lost the
  same share of its reflections (Cinder to a quarter, the Deeps and Dreadnought to under a third).
- Measured in the page (cloud, the uniform each car material was actually drawn with, read in its own `onAfterRender`), base
  1217a: Cinder 0.4 on paint, trim, dark parts, wheels and all four rival batches; the Deeps 0.45. Table in section 4.

## 2. What changed
- `src/render/Sky.js`: every preset row has a new `carEnv`, the row's `envIntensity` from before the cuts (golden 1.0, dawn 1.05,
  noon 0.9, dusk 0.55, aurora 1.45, ashfall 1.6, orbit 1.5, monsoon 1.0, midnightsun 1.3, emberdusk 1.5, armada 2.3). Declared on
  all eleven rows, so a later change to any row's `envIntensity` cannot reach the cars. Comment over SKY_PRESETS says which is
  which and why.
- `src/render/Graphics.js`: `_carEnv(p)` puts `(p.carEnv ?? p.envIntensity) * shade` on `scene.userData.carEnv`, called from
  `applyPreset` and `setShade`. The shade factor is kept because the cars were dimmed under the avalanche's roof (Frostbite)
  and the berg (Wake) before the cuts too: "as before" includes that.
- `src/render/CarModel.js`: `carSky(o)` gives every lit mesh of a car (the player's body, trim, wheels and cockpit meshes, and
  the fleet's instanced rival meshes) an `onBeforeRender` that swaps `scene.environmentIntensity` for `scene.userData.carEnv`
  for that one draw, and an `onAfterRender` that puts the world's back. A scene without `userData.carEnv` (GarageStage's,
  Trophy's: their own `Scene` objects, lit by CarLight.js's studio at CAR_ENV) is left exactly as it was, so the garage and
  menu cars are unchanged by construction. The shared glass/dark/interior materials are shared with the garage's car, which is
  why the swap is per mesh and per scene and not done on the materials.
- Why this way: the car's materials cannot take an `envMap` of their own (shared with the garage, whose studio map differs),
  and a shader change would need a per-scene uniform anyway. The swap costs two property writes per car draw in the picture
  pass (about 10-15 a frame); shadow passes do not call it. Triangles 0, draws 0.
- The world's `envIntensity` (the point of the 16 December task) is untouched: road and everything else read 0.45 / 0.4 /
  0.6 as before this change (section 4, `road`).

## 3. Stills (his card, RTX 3080 Ti, Chrome; same free camera beside the car at s = 150 m, game frozen, 150-240 frames settled)
- `issues/stills/b4-car-reflections/deeps-before.jpg` / `deeps-after.jpg`
- `issues/stills/b4-car-reflections/cinder-before.jpg` / `cinder-after.jpg`
- After: the paint carries the sky again (the Deeps' pink dusk along the flanks and nose, Cinder's orange on the upper body and
  the rival's flank); before, both cars were a flat dark red with the top surfaces nearly black.
- The headlamp cones show in the before stills and not in the after ones. Not a change of behaviour: the day-lamp meter
  (Game.js `_dayLamp`, PostFX METER_FRAG) reads the picture, and in this close free-camera framing the car fills the metered
  band, so a brighter car reads as a brighter place. Measured in the ordinary chase view in one page with the car's value
  switched 1.5 / 0.45 / 1.5 at four places on the Deeps: the meter's reading moved only within its own run-to-run noise
  (0.163 / 0.163 / 0.163; 0.057 / 0.076 / 0.056; 0.140 / 0.149 / 0.137; 0.059 / 0.053 / 0.051), so in a race the lamps decide as
  before. (And the car was this bright when the lamp thresholds were set on 14 December; LAMP is unchanged since.)

## 4. Checks
- The effective value, all 8 circuits, base 1217a and after, read in the cloud page (`/home/claude/w-refl-scr/probe.js`: the
  `envMapIntensity` uniform each car material was drawn with, caught in its own `onAfterRender` during a frame drawn from beside
  the car with every layer on, so the cockpit too; raw output `out-base.txt` / `out-after.txt` in the same folder). Every car
  material (player paint, accent, dark parts and wheels, cockpit interior; the fleet's body, glass, accent and dark) reads the
  same value on each circuit:

| circuit | preset | world `envIntensity` (road), base / after | car before the cuts (Sky.js, base-1216c) | car, base 1217a | car, after |
|---|---|---|---|---|---|
| deeps | emberdusk | 0.45 / 0.45 | 1.5 | 0.45 | 1.5 |
| cinder | ashfall | 0.4 / 0.4 | 1.6 | 0.4 | 1.6 |
| starfall | orbit | 0.6 / 0.6 | 1.5 | 0.6 | 1.5 |
| dreadnought | armada | 0.8 / 0.8 | 2.3 | 0.8 | 2.3 |
| solstice | dusk | 0.35 / 0.35 | 0.55 | 0.35 | 0.55 |
| frostbite | aurora | 1.45 / 1.45 | 1.45 | 1.45 | 1.45 |
| rapids | monsoon | 1 / 1 | 1.0 | 1 | 1 |
| wake | midnightsun | 1.3 / 1.3 | 1.3 | 1.3 | 1.3 |

- On his card the same: the Deeps `scene.environmentIntensity` 0.45, `userData.carEnv` 1.5; Cinder 0.4 / 1.6. No red fault
  box and no errors (`__review.up()` errs empty) on any of the four loads.
- `flock /tmp/cloud.lock node tools/check.mjs quick cinder deeps dreadnought frostbite rapids solstice starfall wake`: all clear,
  8 circuits. Lap test not run (no physics, route, show or frame-loop change).
- Cost: draws and triangles unchanged by construction (no mesh or material added; only per-mesh callbacks). Not timed with
  `__review.prof`: two property writes per car draw are below what a profile can resolve.
- NOT verified: Firefox (nothing Chrome-only is used: `onBeforeRender`/`onAfterRender` are three's own); motion on his card (the
  stills are frozen; the reflections move with the sky map as they did before 16 December); his eyes; Solstice at its other
  times of day (golden, dawn, noon were never cut, `carEnv` equals their `envIntensity`); the avalanche's / berg's shade on the
  car (unchanged code path, value scaled the same way as before the cuts); the garage, menu and podium cars (unchanged by
  construction: their scenes never get `userData.carEnv`; not looked at on the card).
- The builds on his PC: `agents\builds\w-refl.html` (after) and `w-refl-base.html` (base 1217a). My tab is closed.

## 5. Below the bar, not mine to change
- CarModel.js's `envMapIntensity: 1.25` (paint) and `1.6` (glass) are dead values in a race (three ignores them when the scene
  supplies the map); they act only where nothing does. Left as they are: removing them changes nothing, and his car is his.

## 6. For the documentation (ready to paste)
- Lighting / sky presets: "Each sky preset has two sky-light values. `envIntensity` is the sky's image-based light on the
  world. `carEnv` is how strongly the cars reflect the sky; nothing else reads it. They were split on 17 December after the
  16 December lighting cuts dimmed the cars with the world; the owner, 16 December: "nope same reflection setting for the car,
  we don't fuck with it just because lighting conditions are different". `carEnv` holds each row's value from before those cuts
  (golden 1.0, dawn 1.05, noon 0.9, dusk 0.55, aurora 1.45, ashfall 1.6, orbit 1.5, monsoon 1.0, midnightsun 1.3, emberdusk 1.5,
  armada 2.3). Lower a world's sky light with `envIntensity`; never touch `carEnv` unless he asks about the car."
- Cars: "In a race a car's reflection strength is the race scene's `userData.carEnv` (Graphics `_carEnv`, from the sky preset's
  `carEnv`, times the shade under the avalanche or the berg), put in place of the scene's `environmentIntensity` for each car
  draw by `carSky` in CarModel.js. The materials' own `envMapIntensity` is not read in a race (three r170 uses the scene's value
  when a material has no map of its own). The garage, menus and podium light their cars with CarLight.js (CAR_ENV 0.55) in
  their own scenes and are not affected."
