# A2: Frostbite Peaks' animals (helper w-afrost)

Working copy /home/claude/w-afrost (base /home/claude/base-1216d/src). Report kept as the work goes.
Scope: penguins, wyrms, yeti, (fish under the ice only if it makes sense). Mammoths are done (e4) and left alone.

## Before (from the code, 16 Dec)
- PENGUIN (`penguin`, Frostbite.js `penguin()`): 220 asked for on Mirror Lake, 8-160 m off the road, size 0.8-1.4 (model 1.62
  tall). Rigid lathe body; kit shader `waddle`: whole model rocks +-0.2 rad about its foot at 7 rad/s, hops 5 cm, turns +-0.5 rad
  on the spot. No legs, flippers or head move; never goes anywhere.
- WYRMS (`wyrm`, `wyrmwing`, skyLife): two `_flyer`s, 520/610 m up, circles R 330/520 m round Stormcrown; rigid 100 m body
  (fixed S-curve baked into the model), two rigid wings each turned about the shoulder by one sine (1.5 rad/s, +-0.5 rad).
- YETI (`yeti`, `yetiarm`, skyLife): `_flyer` of the body and arms: hops 1.2 m at 2.4 rad/s (feet leave the ground), turns
  +-0.25 rad, two rigid arms flap up and down on the wing hinge.
- FISH (`x_fish`): not placed (only under closed ice; the lake's ice is open).

## Reference: PENGUINS (stepped frame by frame in my own tab on his Chrome: video seeked, frames drawn to a canvas sheet)
Sources (Wikimedia Commons): "20130924 African penguins walking.webm" 18.6-20.2 s (front-on walk, every 0.067 s);
"Emperor penguins – the biggest of all.webm" 17.6-18.3 s and 21.4-22.6 s (tobogganing close-up, every 0.1-0.12 s), 33.0-35.3 s
(walking up a slope, every 0.1 s), 10-16 s (two tobogganing far), 44-46 s (colony standing);
"Wuppertal - Zoo - Aptenodytes patagonicus 01 (0).ogv" 0-23 s (a king penguin standing, every 1 s).
- WALK (front-on): the whole body rolls onto the stance foot, about 10 degrees each way, once a step; the swing foot comes
  forward low (a few cm off the ground, toes turned out) while the body is over the other foot. Step 0.27 s for the small
  African penguin (a full left-right cycle 0.53 s); the emperor going uphill about 0.42 s a step (cycle 0.85 s): about square
  root of height, so 0.4-0.5 s a step for ours (1.3-2.3 m). The body also yaws a little with each step (the swing side forward).
  Flippers held OUT from the body, 30-45 degrees, down and a little back, and they lift a little on the side being unloaded;
  the head rolls less than the body (held nearer level) and pokes forward when going up.
- TOBOGGAN: flat on the belly, the body nearly level, the head and neck raised and pointing ahead, flippers along the flanks
  held slightly out (and rowing now and then), the feet behind kicking alternately (snow spray at each push), the body
  rocking slightly with the pushes. It glides between pushes.
- STANDING: upright, still; the head turns in quick turns (a fraction of a second) and holds 1-3 s, now and then a tilt or a
  look down/up; flippers hang a little out from the body.

## Reference: YETI (a great ape's motion)
- Footage: "Silverback Gorilla Adores His Son So Much - The Shabani Group.webm" (Commons) 364-377.8 s, stepped every 0.2-0.6 s:
  a silverback standing and walking slowly on all fours: the weight goes from limb to limb, the shoulders roll as each arm is
  set down, the head is carried low and forward and turns to look, the arms are straight columns on the knuckles.
  Searched Commons for chest-beat footage ("chest beating", "gorilla beating chest", "gorilla display"): none (only stamps).
  Also looked at: "Wuppertal - Zoo - Gorilla gorilla 01 (1).ogv" (too far), "Mountain gorilla ... and his family.webm" (sitting).
- Chest beat MEASURED (Wright et al. 2021, Sci Rep 11:6879, "Chest beats as an honest signal of body size in male mountain
  gorillas", PMC8032651): a male rises bipedally and beats his chest with cupped hands in rapid succession; mean 0.65 s
  (0.17-2.82 s), mean 8 beats (3-27), 13.7 beats/s (9.2-18.1); sometimes preceded by hoots. Silverbacks beat once every few
  minutes in encounters.
- SCALE: our yeti stands about 48 m (model 22 units x 2.2). Dynamic similarity (times go as the square root of length):
  sqrt(48 / 1.7) = 5.3, so its chest beat is about 2.6 beats/s, 8 beats in about 3 s; its weight shifts and steps likewise
  about five times slower than a gorilla's.

## Penguins: what is built (motion written down before the code)
- Gait (from the reference): step 0.24 model units (the bird is 1.62 tall), speed 0.6 m/s in the world for every size (a group
  walks together), so a step takes 0.32-0.56 s by size (reference 0.27 s small, 0.42 s emperor). Each foot is in the air 0.8 of
  a step, low (6 cm a model unit), and held on the ice in stance (the foot is its own bone, placed in the world, so it does
  not slide). The body ROLLS onto the stance foot, 0.16 rad (9 degrees) each way, about that foot's edge (which lifts the
  other side: that is how a penguin clears its swing foot); YAWS 0.1 rad with the swing hip going forward; leans 0.06 forward.
  Flippers out 0.6 rad while walking, lifting 0.12 more on the unloaded side; the head counter-rolls (held nearer level).
- Starting, stopping and turning round: the gait fades in and out over 0.5 s; a turn of half a circle is stepped in place
  over 2 s, rolling as it steps.
- Toboggan: falls forward onto the belly over 0.8 s (flippers out to catch it), slides with the head raised, feet behind
  kicking in turn twice a second, the body rocking with the pushes, at 1.7 m/s; gets up over 1.2 s.
- Standing: the head turns in quick turns (0.4 s) and holds about 1.8 s, sometimes tilted; a flipper-stretch now and then;
  a stander group shuffles round to a new heading now and then.
- Errands (the story: a lake people fish on; the birds go to and from the holes in files and slide home): GROUPS of 1-5
  walking in file (2 m apart, 0.6 s apart in time) 8-20 m out to a spot, stand, turn, and come back, sliding on their bellies
  six times in ten; stander groups of 2-6. Every route is checked clear of the road (6 m), off the ice, of every placed prop
  on the lake, of the mammoths' crossing lines and of every other group's route.

## Penguins: DONE, what was changed
- NEW src/world/Penguins.js: `penguinsSetup(S, cands, build)`: groups the lake's 220 places into files and stander groups,
  checks every route (every 1.5 m) against the road (occ.free 6 m), the ice's edge (`_onIce`), every placed prop on the lake
  (footprint from its shape, from the built batches: lanterns, bonfires, huts, igloos, palaces...), the mammoths' crossing
  lines (12 m) and every other group's route (1.3 m); one InstancedMesh near + one far (switched at 140 m per bird in the
  vertex shader); 6 bones (body, head, two flippers, two feet), posed entirely in the vertex shader from the world clock and
  per-bird attributes (`pgA`, `pgB`); `PW` weights, `penguinSkin` tags. No script runs a frame for them.
- src/world/scenery/Frostbite.js (animal code only): `penguin()` builder takes a `rig` and tags each part; lathe 14 sides
  (was 9: facets showed at 20 m), shirt 8, toes tapered cylinders (were boxes); `def('penguin')` kept for the review sheets but
  its dead `anim: 'waddle'` dropped and it is no longer placed; module `penguinRig`; `_lake`'s `put` records the penguins'
  places (`o.to`) with THE SAME DICE (one rng() for the yaw as before), so every lantern and bonfire after them stands where it
  stood; `skyLife` calls `penguinsSetup` (after all props are placed).
- Cost (his card, same free camera over the lake [540,30,2380]->[700,0,2750], drawsBy 10 frames): penguin draws 4 -> 2 in
  the picture pass (live: 1 near batch + 3 far batches; now 1 near + 1 far instanced mesh). Shadows: none, as before.
  Triangles: near bird 792 (was about 576), far 202; all 220 in one draw each mesh. Script: 0 a frame.
- Shader compile error found on his card first build (`PI` is three's own #define): the cloud check passes a page with a
  shader that does not compile; checked since with `renderer.compile` + `program.diagnostics` in tools/eval.mjs: "ok".
- Stills (issues/stills/a2-frostbite/): before-penguin-strip.jpg (live: 24 frames 0.07 s apart, rigid, rocking on the spot);
  after-penguin-front-strip.jpg (24 frames 0.07 s, front-on: the roll onto each foot, flippers out, beside
  ref-penguin-front-walk.png); after-penguin-side-strip.jpg; after-penguin-toboggan-strip.jpg (beside ref-penguin-toboggan.jpg);
  after-penguin-errand-2s-strip.jpg (36 frames 2 s apart: a file of five standing at the far end, the last turning and
  sliding home first, the others 1.8 s apart, getting up, standing, walking out again in file).

## Yeti: DONE, what was changed
- NEW src/world/Yeti.js: `yetiSetup(S, at, build, scale)`: ONE mesh for the body and both arms (the arm built once, put at
  each shoulder, the right one mirrored with its faces turned back), one for the eyes' light, a skinned depth material for its
  shadow; 14 bones (pelvis, spine, chest, head, upper arm and forearm each side, thigh, shin and foot each side) set each frame
  from the CPU as a uniform mat4 array (the vertex shader blends two bones a vertex). Arms and legs are 2-bone IK to where the
  hand/foot is wanted (elbows out-and-back, or low-and-out under the hand at the chest; knees forward). Pose from the world
  clock: weight shifting foot to foot every 5.6 s (hips over the loaded foot, a little roll, knees taking it), breathing 4.2 s,
  long arms hanging near the knees swinging with the sway; the head follows the camera (the cars) within 260 m, smoothed by
  the clock (else looks about slowly). Every 30 s THE DISPLAY: rises (11 s), hands to the breast, 8 beats in turn at 2.6 a
  second (gorilla 13.7/s, scaled by sqrt(48/1.7) = 5.3), arms flung up overhead with the head back and the fists shaking
  (about 3 s), the foot (by turns) lifted knee-up 3.2 units and stamped (the body drops onto the knees with the blow), arms
  down. The hop (feet leaving the ground) is gone.
- src/world/scenery/Frostbite.js (animal code only): `yeti` and `yetiarm` builders made functions `yetiBody(s, g, rig)` and
  `yetiArm(s, rig)` that tag their parts (YW weights); the two defs stay for the review sheets; module `yetiRig`; `skyLife`
  calls `yetiSetup` in place of the `_flyer`.
- Cost (his card, free camera 85 m out in front, drawsBy 10 frames): before 4 picture draws (body, two arms, glow) + 2 in the
  first shadow cascade; after 2 picture (body+arms, glow) + 1 shadow. Triangles 4358 (body and both arms; the same model).
  Script: one pose a frame (14 bones, two IK pairs per limb pair), well under 0.05 ms (not separately timed).
- Stills: before-yeti-0.1s-strip.jpg (live: rigid arms flapping, the body hopping), after-yeti-display-0.6s-strip.jpg
  (30 frames 0.6 s apart through the display), after-yeti-chestbeat-0.13s-strip.jpg (12 frames through the beats).

## Wyrms: DONE (to the method, but WITHOUT wing footage: see below)
- Reference: wing footage was NOT obtained. Commons bat clips found ("Grey-headed flying foxes (Pteropus poliocephalus).webm":
  dusk silhouettes too small to read; "Pteropus vampyrus.ogv": will not play in Chrome) and the albatross file ("Mōlī, Laysan
  albatross, flight practice (54688738492).webm") is a single frame. Built instead from the published condor measurement
  (Williams et al. 2020, PNAS 117:17884, "Physical limits of flight performance in the heaviest soaring bird": Andean condors
  flap about 1% of flight time) and the well-known membrane-wing stroke (downstroke spread, hand-wing folded at the wrist on
  the upstroke). A frame-by-frame look at a large bat or a pterosaur reconstruction is still owed: the owner could drop a clip
  in the project folder, or the shell's allowed hosts could include upload.wikimedia.org.
- NEW src/world/Wyrms.js `wyrmSetup(S, o, fog)`: each wyrm its own three materials (body: a travelling wave down the body in
  the vertex shader, nothing at the shoulders growing to 6.5 units at the tail, period 5.7 s; wings: the hand-wing folds back
  and down about the wrist and the wing pitches along its span; lights: the same wave, so they stay on the hide). Flight
  path from the world clock: 30 m/s round the summit on a circle that wanders 18% wider and tighter, climbing and sinking 40 m;
  heading, pitch along its way and a BANK from the real turn (atan(lateral acceleration / g) x 1.3, capped 0.6 rad). Wings:
  gliding most of the time (shoulder 0.1 rad up, wrist flexed 0.12, small corrections, the lower wing following the bank), a
  bout of 2 beats (5 s each, about a condor's beat scaled by span) every 46 s (49 s for the second): downstroke 55% from +0.75
  to -0.45 rad with the leading edge down, upstroke with the hand folded (0.85) and the edge up; the body rises 3.5 units on
  each downstroke and sinks on the upstroke; blended in and out over 1.5 s.
- src/world/scenery/Frostbite.js `skyLife`: the two `_flyer` calls replaced by `wyrmSetup`; the haze rule (fog density x0.42
  while it is drawn) kept, as a function passed in. The `_wyrmMat`/`_wyrmSkin` shared materials are gone (each wyrm has its own).
- Cost: draws unchanged (4 a wyrm: body, lights, two wings); 3 shader programs more (wave, fold, wave-glow). Script: a few
  dozen flops a frame each.
- Stills: before-wyrm-0.5s-strip.jpg (live, following camera below and behind: the wings flap on one sine without rest, the
  body a fixed shape), after-wyrm-flap-0.5s-strip.jpg and after-wyrm-flap-zoom.png (a bout: downstroke spread, upstroke folded,
  the tail's curve changing), after-wyrm-glide-bank-1s-strip.jpg (behind and above: gliding, banked into the turn).

## Fish under the ice: NOT DONE (does not make sense today)
`x_fish` is placed only under ice that is not open, and Mirror Lake's ice is open (clear), so none is ever placed. Placing
them would be a change of the lake's story and look, not an animation; left as it is. If wanted: a shoal under the clear ice
near the skaters, swimming with a body wave (the whale's method), would be the place.

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick frostbite`: all clear (after every change; last at the final build).
- Every new shader compiled on his card and in the cloud (`program.diagnostics` null) including the yeti's skinned depth
  material. NOTE: check.mjs passed a build whose penguin shader did not compile at all (it was invisible); it does not catch a
  shader compile failure.
- Not run: lap-test (no show, route, physics or frame loop touched).
- NOT verified: Firefox (all WebGL2 core: uniform mat4 array of 14, instanced attributes, loops with constant bounds; no
  pow/normalize/sqrt/division in the new shaders except the wave's clamps and guarded divisions); his eyes at full frame rate
  (only strips); the penguins' far switch at 140 m in motion; the yeti's shadow in motion (compiled, not looked at).
- Files changed: src/world/scenery/Frostbite.js (animal code only), new src/world/Penguins.js, Yeti.js, Wyrms.js. kits/frostbite.js
  NOT changed (its `x_fish` unplaced, as before).

## Below the bar, not mine to change (one line each)
- The penguin model: a lathe body with a flat shirt; flippers read as thin black blades front-on; no feather texture.
- The yeti model: the fur is cones (it reads as spikes on the belly and waist from the road); the arm's hand is huge.
- The wyrm model: body plates and spines are separate shapes; from below it is still mostly a dark silhouette.
- The mammoths' straight back-and-forth crossing (from e4) runs through the lake; penguin routes are kept 12 m off its line.
- The live build at the time measured 2 more draws in two shadow cascades over the lake than this build's base gives; not
  traced (both builds measured in one tab one after the other; may be a different base).

## Text for the documentation (ready to paste)
For docs/shared/animals.md, the Frostbite entries:
- PENGUINS (`world/Penguins.js`, built from `penguin()` in `scenery/Frostbite.js`; 220 asked for, at the places the lake's dice
  always gave them). In groups: files of 1-5 that walk 8-20 m out, stand, turn round and come home (sliding on their bellies
  six times in ten, the last out first back), and stander groups of 2-6. Six bones (body, head, flippers, feet) posed in the
  vertex shader from the world clock: the waddle (the body rolling about 9 degrees onto the foot that is down, about its edge;
  yawing with the stride; feet held on the ice, in the air 0.8 of a step), flippers out when walking, the head turning in quick
  turns and holding when standing, tobogganing (down onto the belly, feet kicking in turn, head up, up again). Two draws for the
  lake (near and far mesh, switched at 140 m per bird in the shader), no script a frame. Reference: Commons "20130924 African
  penguins walking.webm" 18.6-20.2 s, "Emperor penguins – the biggest of all.webm" 17.6-22.6 s (toboggan) and 33-35 s (walk),
  "Wuppertal - Zoo - Aptenodytes patagonicus 01 (0).ogv" (standing). Not yet judged by him.
- THE WYRMS OVER STORMCROWN (`world/Wyrms.js`; models `wyrm`, `wyrmwing`): soaring on a wandering circle at 30 m/s, banked into
  the turn by its real curvature, mostly gliding (Andean condor: flaps 1% of flight time, Williams et al. 2020) with a bout of
  two 5 s wingbeats every 46-49 s: downstroke spread, the hand-wing folding at the wrist on the upstroke, the body rising on each
  downstroke; a travelling wave down the body. The wave and fold in the vertex shader of its own materials. Wing footage still
  owed (none readable reached). Not yet judged by him.
- THE YETI (`world/Yeti.js`; models `yeti`, `yetiarm` made by `yetiBody`/`yetiArm`): one skinned mesh of 14 bones posed each
  frame (arms and legs solved to hands and feet): weight shifting foot to foot, breathing, long arms hanging, the head following
  the cars; every 30 s a gorilla's display at its size (48 m: five times slower): up on its legs, eight beats on the chest with
  the hands in turn (gorilla: 0.65 s, 8 beats, 13.7/s, Wright et al. 2021 Sci Rep 11:6879), arms over the head roaring, a foot
  stamped. Reference: Commons "Silverback Gorilla Adores His Son So Much - The Shabani Group.webm" 364-378 s. No chest-beat
  footage found on Commons. Not yet judged by him.
- FISH UNDER THE ICE: unchanged, not placed (the lake's ice is open).
- Add to "The five ways an animal is moved today": A SHADER-POSED INSTANCED RIG (`world/Penguins.js`): bones as analytic
  transforms computed per vertex from the clock and per-copy attributes: hundreds of jointed animals, a draw a shape, no
  script. And A SKINNED MESH POSED BY A UNIFORM ARRAY (`world/Yeti.js`): one animal, bones set from the CPU, its shadow by a
  skinned depth material.
For docs/circuits/frostbite.md: penguins, wyrms and yeti rebuilt in round 19 as above, awaiting his eyes.
