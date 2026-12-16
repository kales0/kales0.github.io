# E4: Frostbite's mammoths walk like animals (helper w-mammoth)

Working copy /home/claude/w-mammoth. Report kept as the work goes.

## Cause (from the code, before any change)
- `x_mammoth` (src/world/props/mammoth.js) is ONE rigid shape with SIX legs (x = +-0.45, z = -0.78, -0.12, 0.55).
- src/world/Extras.js `extrasLife` makes each of the four a `_mover` of that one shape: it sets the position on the race clock
  (track.obstacleA) and turns the whole model by obstacleV. Nothing in the body moves; the kit's `anim: 'waddle'` never reaches a
  mover (`SceneryBase._mover` uses the plain prop material). So four statues slide sideways and pivot at each end.
- Measured on his card (BEFORE build, 16 Dec): the four move along the road's cross axis at amp 27.7 m (calf 29.3, fourth 24.7)
  on a 30 s (36 s) sine: peak ground speed 5.8 m/s (calf 6.1). Mover instancing `2+2+4+4`; the mammoths are 2 draws (solid,
  glow) in the picture pass, none in the shadow passes (movers do not cast). Model 11220 triangles near (4056 far), glow 320.
- BEFORE stills: issues/stills/e4-mammoths/before-side-strip.jpg (12 frames 0.25 s apart: nothing in the body moves, six legs),
  before-road.jpg (from behind the road).

## Reference (frame by frame, in his Chrome, frames copied to a canvas sheet; video seeked frame by frame)
Sources (Wikimedia Commons): "Tallinn ZOO - Polar Bear - Snow Leopard - African Elephant.webm" 219.4-226.6 s (an African
elephant walking side-on, 25 fps, sampled every 4 frames); "Pinnawala-Elephant-Orphanage-05.webm" 0.8-2.4 s (an Asian elephant
walking side-on, slowing to a stop, sampled every 3 frames); Muybridge, Animal Locomotion plate 732 "Elephant walking" (16 frames,
lateral view; a supplement). Pinnawala-01 (calves on the ramp) was looked at but the feet are out of frame.
What the frames show (Tallinn, the steadiest):
- Footfall: lateral sequence. A hind foot lifts, then the fore foot of the SAME side about 0.48 s later (0.23 of the stride), then
  the other hind, then the other fore. Hind lift-offs at 223.84, 224.96, 225.92 s; fore at 223.36, 224.32, 225.44 s: one stride
  (same foot to same foot) about 2.1 s at that slow pace.
- Each foot is off the ground about 0.45-0.5 s of the 2.1 s (duty factor about 0.77 at this slow walk; the literature gives it
  falling toward 0.5 as an elephant speeds up, and the stride lengthening from about 1.2 to 2+ hip heights).
- FORELEG in swing: the wrist (carpus) folds first, the foot lifts BEHIND and hangs with its sole facing back (Tallinn 223.36,
  225.44; Muybridge frames 3-5); then the forearm swings forward and the wrist straightens, so the foot reaches forward and is set
  down flat, well ahead of the shoulder. In stance the leg is a straight column that the body vaults over.
- HIND LEG in swing: the heel lifts first (the sole turns up and back), the knee goes forward, the foot swings low and close
  to the ground and is set down flat under the hip or a little ahead. Hind steps are shorter-looking than fore.
- Body: very little bob (a few per cent of hip height, twice a stride); it rolls a little toward the side whose legs are on the
  ground, the hip and shoulder of the swinging side dropping; the back sags and lifts with the girdles.
- Head nods with each fore footfall (twice a stride) and swings a little side to side; the trunk hangs and swings as a pendulum
  behind the head's movement, the tip last; the tail swings side to side once a stride, late. The ears move a little with the
  steps (flapping is occasional, not with the gait).

## What was changed (working copy /home/claude/w-mammoth; only the three allowed files)
- src/world/props/mammoth.js: FOUR legs (was six: three a side), placed as an elephant's: forelegs under the shoulders
  (z 0.45), hind legs under the haunch (z -0.7), x +-0.42. The model is now SKINNED: new exports `MB` (bone numbers, 23 bones:
  body, skirt, head, trunk x4, tail x2, ears x2, legs 4 x upper/lower/foot), `LEGS` (hip/knee/ankle heights), joint pivots
  (`NECK`, `SKIRT_PIVOT`, `EARS`, `TAIL`, `trunkAt`), and `mammothRig(base, far, lod)` which builds the model with `aBone` (two
  bones a vertex) and `aBw` (share of the first). `mammoth(s, g, far, rig)` tags each part as it is added (the kit's call with
  three arguments is unchanged). Weights: legs by height (eased across knee/elbow and ankle/wrist), coat body->skirt by height,
  trunk by nearest point on its line, tail by its axis.
- src/world/Mammoths.js (new): `mammothsSetup(S, list, base)`. One InstancedMesh for the herd (propMat clone with its grain and
  shadow hook, skinning added in the vertex shader from a float DataTexture of bone matrices, 3 texels a bone, a row a beast,
  `gl_InstanceID`), one for the tusks' light (glowMat clone, same skinning). Posed on the CPU each frame (a mover entry):
  lateral-sequence gait (LH 0, LF .25, RH .5, RF .75), duty factor 0.76 - 0.36 sqrt(Froude) (0.52..0.76), stride
  (1 + 1.4 sqrt(Fr)) hip heights capped so a stance sweeps at most 0.75 hip heights; phase driven by distance walked + turning;
  feet held in world (and their yaw) in stance; swing from lift-off to a target 0.42 of a stance ahead of the hip along the real
  velocity; heel-off about the toe for feet behind the hip; forefoot folds back at the wrist in swing (to 1.25 rad), hind foot
  heel-first (0.75 rad); 2-bone IK (knee forward on hind, elbow back on fore); body height from the stance legs' reach (crouch
  capped 0.14), pitch from the girdles, roll toward the stance side, skirt follow-through; head nods with fore footfalls, swings,
  looks at the camera when near; trunk pendulum (4 bones, tip last); tail once a stride + swish; ears with steps + occasional flap.
  Turn at each end rate-limited to 0.75 rad/s; a foot out of reach is stepped out of turn; never three feet off the ice.
  Near/far shape for the whole herd switched at 300 m. Everything by the race clock (gait) and world clock (idle).
- src/world/Extras.js: obstacles of kind `mammoth` on the main track go to `S._mamList` instead of `_xMove`; `extrasLife`
  calls `mammothsSetup`. The kit surface table hoisted to a module const `MADE` (same values) so the rig gets the kit's surface.
  Path, size and collision unchanged (the physics still reads `track.obstacleA`; the beast is placed from the same call).
- The kit (world/kits/frostbite.js) is NOT changed: its `x_mammoth` def still exists but nothing asks for it now (props are made
  lazily), so it costs nothing. Its `anim: 'waddle'` stays dead as before.

## Cost (measured on his card, 16 Dec)
- Draws: 2 for the herd, as before (mover batches 2+2+4+4 -> 2+2; the mammoths' two batches became the two skinned meshes).
  Shadows: none cast, as before.
- Triangles: near 9740 a beast (was 11220: two legs fewer) = 38,960 for four (was 44,880, always); beyond 300 m the far shape,
  3034 a beast = 12,136 (the movers had no far shape). Glow 320 a beast.
- Script: the herd's pose 0.0185 ms a frame (2000 calls timed in the page). Vertex shader: 6 texel fetches a vertex.
- Motion numbers over 45 s of race (4 beasts): never 3 feet off the ice; a planted foot out of reach (IK clamp) at most 0.06
  model units (~0.35 m at six times size) for 0.2-0.3 s in 45 s, all during the turns; stride 0.5 Hz for the adults at full
  speed (5.8 m/s, a 2 s stride), the calf 0.85-0.97 Hz.

## Stills (issues/stills/e4-mammoths/)
- before-side-strip.jpg: 12 frames, 0.25 s apart: rigid, six legs. before-road.jpg.
- after-side-strip.jpg (8 frames 0.25 s apart, fixed camera side-on, one stride), after-side-zoom.png (two of them large),
  after-road-strip.jpg (from the road at 1.4 m, the herd out of step), after-calf-turn-strip.jpg and after-side-tracking-strip.jpg
  (from builds before the turn rate limit and the out-of-reach stepping; the gait is the same).
- Captured in the page by running frames by hand and copying the canvas (`__strip` kept in the tab's localStorage `mamStrip`).
  A camera that tracks the beast gives a ghosted beast now and then: that is the camera motion blur by depth reprojection (it
  takes the world as still), not the model; use a fixed camera.

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick frostbite`: all clear.
- `node tools/lap-test.mjs frostbite boost`: PASS, finished 237.3 s, nothing threw, geometries/textures/heap held.
- No errors in the page on his card over several minutes of race.
- NOT verified: Firefox (uses gl_InstanceID and texelFetch, both WebGL2 core; float textures are core too); his eyes in motion
  at full frame rate (only frame strips were judged); the far shape's look at 300 m+.

## Below the bar, not mine to change (one line each)
- The skinning cannot fix the model's look: the leg hair hanks and skirt still read as flat strips close up; the trunk tip is a
  dark ball.
- The path is a straight line back and forth across the road on a sine, so each beast stops, turns 180 degrees on the spot and
  walks back: a real animal would walk a loop. Changing it would change the obstacle (collision); not done.
- The mammoths cast no shadow (as before, movers never did); a shadow would need a skinned depth material.
- The kit def's `x_mammoth` with `anim: 'waddle'` is now unused; it can be deleted from kits/frostbite.js when that file is free.

## Text for the documentation (ready to paste)
For docs/shared/animals.md, Frostbite entry:
- THE MAMMOTHS OF MIRROR LAKE (four, one of them young; model `props/mammoth.js`, skinned; walked by `world/Mammoths.js`;
  obstacles of kind `mammoth` in `layouts/frostbite.js`, sent there by `obstaclesStep` in `Extras.js`). Four legs (there were
  six until 16 December). A skinned instanced mesh (two draws for the herd), its 23 bones posed on the CPU every frame from where
  each beast really is: an elephant's lateral-sequence walk, feet held on the ice, heel-off, the forefoot folding at the wrist,
  legs solved to the feet, body riding on the legs, head, trunk, tail and ears moving with the stride; the calf steps quicker.
  Reference: Wikimedia Commons "Tallinn ZOO - Polar Bear - Snow Leopard - African Elephant.webm" 219-227 s,
  "Pinnawala-Elephant-Orphanage-05.webm" 0.8-2.4 s, Muybridge plate 732 "Elephant walking". Not yet judged by him.
- Add to "The five ways an animal is moved today": a SKINNED INSTANCED RIG (`world/Mammoths.js`): one instanced mesh whose vertex
  shader skins each vertex by two bones from a float texture of bone matrices written each frame; the way to give an instanced
  animal joints without a draw per part.
For docs/circuits/frostbite.md item 2 (MAMMOTHS): done in round 18 as above, awaiting his eyes.
