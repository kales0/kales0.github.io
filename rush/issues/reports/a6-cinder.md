# a6: Cinder Crown's animals (magma crabs, firebirds, the head by the jumps)

Working copy /home/claude/w-acinder. Written as I go.

## Reference (stepped in my own tab on his Chrome: Commons video seeked frame by frame into a canvas sheet)
- CRAB, SIDEWAYS WALK: "Ocypode quadrata - São Francisco do Sul (1).webm" 6.40-7.78 s at 0.06 s (ghost crab, side-on, walking
  to its right). Body held low and level between the legs, hardly bobbing; the legs splay out in arches whose knees (the
  merus-carpus joint) stand ABOVE the carapace; the leading side's legs reach out and pull, the trailing side's push and
  straighten; the claws are carried folded down in front of the face, not held out. "Carcinus maenas walking on land.ogv"
  2.40-3.76 s at 0.08 s (shore crab from above): a leg in swing is lifted high, knee up, the tip raised clear and set down
  nearly vertically; the eye stalks stand up. Gait from the literature (Blickhan & Full 1987, ghost crab; Barnes 1975,
  Uca): sideways walking is an ALTERNATING TETRAPOD: legs L1, R2, L3, R4 move together, then R1, L2, R3, L4; duty factor
  about 0.6 at a walk, falling toward 0.5 as it speeds up; stride frequency rises with speed more than stride length.
- BIG BIRD, WINGBEAT: "Vliegende zwarte ooievaar-4961996.webm" (black stork, side-on) 0.00-0.51 s at 0.03 s: one beat then
  a glide. 0.00-0.06 wings level, spread, the hand swept back; 0.09 the wings going down (edge-on, blurred); 0.12-0.18
  bottom of the downstroke, the whole wing arched below the body, the HAND BENT DOWN further than the arm (it lags); 0.21-0.24
  the upstroke begins: the ARM rises first while the hand still trails low and back (the wrist flexed, the wing shortened);
  0.27-0.30 the hand flicks out again as the wing rises; 0.33-0.51 held spread, slightly raised (a shallow V), gliding.
  About 0.3 s a beat; downstroke about 0.12 s (40 %), upstroke 0.15-0.18 s. Same clip 0.0-2.2 s at 0.2 s and 38.6-45.5 s
  at 0.3 s: long glides between single beats; banked turns with the inner wing low and the hand drooping, primaries splayed.
- BIG BIRD, SOARING AND BANKING: "Griffon vulture flight.webm" 20.4-26.15 s at 0.25 s: circles with no wingbeat at all,
  wings straight and held in a shallow V, banked 30-60 degrees through the turn, the "fingers" (primaries) spread at the tips.
- EAGLE, WINGBEAT SIDE-ON (YouTube, "Slow motion reference of a bald eagle flight cycle from a side view", v=ig8bMWc8SSQ,
  one beat looped, 0-6.9 s of slow motion at 0.3 s; ref-baldeagle-beat-side.png). 0.0-0.3 top: wings straight up, tips up
  and back, fully spread. 0.6-1.2 the downstroke, wing spread full through the level (edge-on at 1.2). 1.5-3.3 the bottom:
  wings below the body AND swept forward, tips ahead of the head. 3.6-4.5 the upstroke starts: the wing folds, the wrist
  leads up, the hand swept back and down close to the body (most compact at 3.9-4.2). 4.8-5.1 the arm rises with the hand
  still folded back; 5.4-6.9 the hand unfolds and rises to the top, spread. Downstroke 0.3-3.3 of 7.0 (about 43 %).
- CRAB, THREAT DISPLAY (YouTube, "Both Claws Up! This Mud Crab Looks Ready to Defend Itself", v=mfWBtXTTm-g, 0.2-5.7 s at
  0.5 s; ref-mudcrab-threat.png): both chelipeds raised, the merus held out wide to the side and up, carpus and palm
  upright, fingers open toward the threat; the claws follow the threat as it moves (2.7-3.7 s); walking legs braced wide.
- (Golden eagle "in Slovakia" and two bald eagle clips on Commons were perched birds or mislabelled: no flight.)

## Before (judged on his card, live index.html, 16 December; stills in issues/stills/a6-cinder/)
- CRABS (before-crab-walk-strip-1.8s.png, 18 frames 0.1 s apart, from behind a walking crab): a smooth black lozenge on
  eight thin needle legs. It reads as a SPIDER, not a crab: the legs are two cones each, tapering to points; the steps are
  short and quick (a stride of 0.95 x its half-width, so about 3 steps a second at the pace the crossing sets: a scurry
  for something the size of a truck); the gait was not a tetrapod (the two sides a quarter of a stride apart, not half);
  the body bobbed on its own sine, not with the steps; the claws were stick-and-ball. FAIL.
- FIREBIRDS (before-firebird-strip-tail-1.8s.png, before-firebird-strip-above-1.8s.png): each wing one flat fan hinged at the
  shoulder, beating up and down on one sine for ever (0.54-0.73 beats a second), never folding, never gliding; the crater
  birds banked at a fixed 0.3 rad. FAIL.
- THE HEAD BY THE JUMPS: NOT IN THE GAME ON CINDER. Extras.gapsStep only places it where `occ.free` allows; at both of
  Cinder's jumps (Eruption, take-off spot -675,-1806; Lava Hop, -147,594) the place is taken, measured on his card
  (`S.occ.free(...)` false at both) and in the cloud (no `x_head` batch is built). There is nothing to animate. The kit entry
  is a basalt head on a basalt neck with slits of fire for eyes, `surf: 'rock'`: a STATUE, one of the circuit's "watching
  idols". Left as it is (its `swing` shader would make a stone head nod if it were ever placed: a one-word change, `anim`
  removed from the kit entry, if he wants it still; not made, the brief says leave a statue).

## What was changed (working copy /home/claude/w-acinder; files: src/world/Crabs.js (rewritten), src/world/props/firebird.js,
## src/world/scenery/Cinder.js (the three `_firebird(...)` option objects, `_firebird` itself, one line of `tick`); kit untouched)
- CRABS, a new body built as a crab is jointed (same scale, same role, same five instanced meshes = five draws for all of them):
  a carapace made as a surface (broad, wider than long, five teeth down each front-side edge, the gastric/branchial swellings
  and the cervical groove in its relief, paler where it swells, rusty to the rim, a belly under it); eye stalks with dark
  beads; mouthparts; leg sockets. Each walking leg THREE segments (merus, carpus-propodus, a curved dactyl with a horn tip),
  solved by IK each frame with the knee pushed up AND OUT (over the shell's edge, as a crab's is, not straight up like a
  spider's). Each cheliped four (merus, carpus, a long flattened palm with its toothed fixed finger, a movable finger on a
  hinge). Triangles per crab 10.8 k (was 2.9 k: counted from the built geometry); 5 crabs on the circuit, posed only within 420 m, so at most about 54 k triangles more in the cave and none elsewhere; draws unchanged (5).
- CRAB GAIT from the reference: alternating tetrapod (L1 R2 L3 R4 / R1 L2 R3 L4, a small wave front to back), duty 0.58, a
  stride of 2.3 x its half-width (about 1.3 strides a second at the 11 m/s peak of a crossing, from 3 before), feet planted
  (still driven by how far it has actually gone), the swing lifting the leg and curling the dactyl, the body low and level
  with a small bob at each change of group. Walking: claws folded across the face. Standing: it picks at the road with one
  claw and brings it to its mouth (2.1 s), then the other; now and then lifts one leg and sets it down; breathes. A car
  within 170 m ahead: turns to face it, rises, claws up and out wide and open (the meral spread), snapping; nearer than
  90 m it rises higher and lunges.
- FIREBIRDS: each wing now has a WRIST: the shader meets the ray with two sheets per wing (the arm to 8 m, the hand beyond),
  the hand turned up/down from the arm, swept back and twisted about its span, all in the bird's own frame, so the fire of
  the feathers is unchanged. The pose is worked out per bird per frame on the CPU (`wingbeat` in firebird.js) and handed as
  four angles in the `flap` attribute (a `trail` attribute is new): downstroke 45 % of the beat, wing full and swept a
  little forward at the bottom, hand lagging a tenth of a beat (bent below the arm at the bottom, trailing low as the arm
  rises), hand swept back and folded early in the upstroke and flicking out at the top; twist leading-edge down going down.
  BURSTS AND GLIDES: crater and far birds 'soar' (7-14 s glides, one or two beats), road birds 'cruise' (2.5-6 s glides,
  3-5 beats, more and sooner when climbing); gliding wings straight in a shallow V, flexing a little. The body heaves up on
  each downstroke. The TAIL'S FIRE TRAILS: it swings out on the outside of a turn (from the bird's real yaw rate) and lags
  each rise and fall. Still one draw for every bird; the box grew 2 m each way vertically for the hand. Banking along the
  paths is the paths' own (unchanged).
- THE HEAD: not changed (see Before: it is not placed on Cinder at all; it is a stone idol).

## Stills (issues/stills/a6-cinder/, all on his card, his Chrome, w-acinder.html r=1..3)
- Reference: ref-ghostcrab-walk.png, ref-shorecrab.png, ref-mudcrab-threat.png, ref-stork-beat.png,
  ref-baldeagle-beat-side.png, ref-vulture-soar.png.
- BEFORE: before-crab-walk-strip-1.8s.png, before-firebird-strip-tail-1.8s.png, before-firebird-strip-above-1.8s.png.
- AFTER: after-crab-walk-top-0.8s.png (from above, 12 frames 0.067 s apart: the two tetrapods alternating, feet planted, the
  legs on the leading side reaching, trailing side pushing), after-crab-walk-behind-1s.png, after-crab-threat-3s.png (claws
  up and out, open, legs braced; the fingers snap), after1-firebird-side-strip-2s.png (24 frames: the downstroke, the hand
  bending below the arm, folding back on the upstroke), after1-firebird-below-glide-then-beat-6s.png (a glide of about 3 s,
  then a burst). after1-crab-walk-insideout-shell.png is the first build (shell wound inside out, thin pipe legs): kept to
  show why it was rebuilt.
- Method: world time frozen (`__game._frame` driven by hand at 1/60 s), the camera following the animal, a frame copied into a
  canvas sheet every N steps; fault box and console errors checked after every strip (none).

## Checks
- Loaded on his card three times, `__review.up()` ready with no errors; no console errors; no fault box; `prof(120)` with a
  firebird filling the view: 2.0 ms wall, card 1.7 ms (picture pass 1.2 ms).
- `flock /tmp/cloud.lock node tools/check.mjs quick cinder`: all clear.
- `node tools/lap-test.mjs cinder boost`: PASS, 228.5 s, nothing threw, geometries/textures/heap held (393/32/157 MB).
- NOT verified: Firefox; the owner's eyes; the standing crab's feeding seen clearly (the cycle runs by the numbers,
  `feed` 0 → 1 over 2.1 s a claw, alternating; the one strip taken was from behind, the claws hidden by the shell); the
  firebirds' wingbeat close up at race speed (the strips are from beside and below a following camera); the crater birds'
  glide/beat cycle seen (smoke hid them; by the numbers: 10 glide samples then a 5-sample burst over 12 s).

## Below the bar, not mine to change (one line each)
- The head by the jumps is never placed on Cinder (both take-off spots fail `occ.free` in Extras.gapsStep): the jumps have
  no head. If it should be there, that is Extras.js or the occupancy at those spots.
- The crater birds bank at a fixed 0.3 rad (their circle in Cinder.js is a fixed one; correct for a steady circle).
- The crabs' shell and limbs read very dark (near black) in the cave's light from most angles; their own glow is only the
  seams. The cave's lighting was just done by another helper and was not mine to touch.

## Text for animals.md (Cinder Crown inventory; replaces the three entries)
- MAGMA CRABS (rig `world/Crabs.js`; obstacles `crab` across Glowstone Deep's road). Rebuilt 16 December from footage (a
  ghost crab and a shore crab walking, a mud crab's threat display) and the literature: a crab's carapace with toothed
  edges and relief, eyes on stalks; walking legs of three segments (merus, carpus-propodus, dactyl), knees up and out;
  chelipeds of four (merus, carpus, palm with its fixed finger, the movable finger). Walks sideways in an alternating
  tetrapod, duty 0.58, a long stride (2.3 x half-width), feet planted from how far it has really gone, claws folded across
  the face. Standing: feeds, one claw then the other, to the mouth; resets a leg now and then; breathes. A car ahead within
  170 m: turns to face it, rises, claws up, out and open (meral spread), snapping; lunges when near. Five draws for all of
  them, 10.8 k triangles a crab, posed only within 420 m. Judged in motion by the assistant on his card (strips in
  issues/stills/a6-cinder/). Not yet judged by him.
- FIREBIRDS (`props/firebird.js`; `_firebird` and `tick` in `Cinder.js`). Volumes of fire, one draw for every bird. Since
  16 December each wing has a wrist (arm and hand, two sheets) and the beat is from a black stork's and a bald eagle's
  footage: downstroke 45 %, hand lagging and bending below the arm at the bottom, hand swept back and folded on the
  upstroke, twist; bursts of beats between glides (crater and far birds soar on the crater's heat, a beat or two every 7-14
  s; road birds cruise, 3-5 beats between 2.5-6 s glides); body heaves on the downstroke; the tail's fire swings out in a
  turn and lags each rise and fall; banking from their paths. Judged in motion by the assistant. Not yet judged by him.
- THE HEAD BESIDE EACH JUMP'S TAKE-OFF (`x_head`, kit): a stone idol (basalt head and neck, slits of fire for eyes, one of
  the Caldera's "watching idols"), not an animal. On Cinder it is never placed: both take-off spots are taken
  (`occ.free` false), so no jump has one. Left as it is.
