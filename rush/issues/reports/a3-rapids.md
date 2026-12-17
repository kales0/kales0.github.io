# A3: Jade Rapids' animals (helper w-arapids)

Working copy /home/claude/w-arapids. Report kept as the work goes. My tab on his Chrome: 535457894.

## What exists (from the code, 16 Dec)
- turtle: rig in Creatures.js (shell+shrine one rigid part, 4 flippers each ONE rigid bone hinged at the shoulder and swung by
  sines of distance, 2-bone neck, head, tail bone). Obstacles kind `turtle`, body 2 (two circles), Floating Market.
- fish: `fish` in Monsoon.js: one ball (1 x 0.5 x 0.8 x 2.3) + two 4-sided cones; shader `leap`: rigid, under the water then out
  on an arc 6.5 m high, rotated nose up then down. Placed by Monsoon `_afloat` in _rapids (26), _lily (16), _leap (12), and one
  more step (18), times density.
- macaws: 12 `_flyer('macaw','macawwing')`: body of two balls, cone beak, box tail; each wing three flat boxes hinged at the
  shoulder, beating as one rigid plate on one sine (7 rad/s, 0.8 rad). Path: road's line round the lap.
- dragonflies: up to 10 `_flyer('dragonfly','dragonwing')` (Rapids.js defs override Monsoon's): ball + box body, two flat box
  wings a side moving together on one sine (30 rad/s).

## Reference (stepped frame by frame in my tab on his Chrome; sheets in issues/stills/a3-rapids/)
- TURTLE: Wikimedia Commons "Grüne Schildkröte. Chelónia mýdas. Зелёная черепаха. DSCF1118.webm" (green turtle, blue water,
  side and rear views), 0-12 s at 0.33 s and 3.5-9.3 s at 0.167 s (ref-turtle-surface-0-12s.jpg, ref-turtle-stroke-3.5-9.3s.jpg).
  Also looked at: "Carettochelys insculpta -London Zoo…-swimming-8.ogv" (a long-necked turtle paddling, diagonal limbs: not a flipper stroke).
  * Fore flippers beat TOGETHER (seen from behind 10-11.7 s: both out and up at the same angle).
  * One stroke ~3.0 s (flipper pointing straight down at 5.9 s and again 8.9 s): downstroke from raised (above the shell line,
    tip up and back) to straight down ~0.9 s, flat to the water; then swept BACK along the body, blade curling, ~1.0 s; then
    recovery ~1.0 s: lifted up and forward with the blade turned edge-on (feathered), the wrist bent, to raised again.
  * Hind flippers trail as rudders, small movements. Head held forward, steady.
  * Breathing (2.0-5.3 s): it angles up to the surface, the front of the shell and head break it (~1.8 s at the surface, still
    stroking), then it pitches down and dives.
- MACAW: Adobe Stock 2264401604 "Two Scarlet Macaws Fly against a Pale Gray Sky in Tambopata, Peru" (preview, 30 fps, slowed),
  0-16 s overview and 2.00-2.77 s every frame zoomed (ref-macaw-pair-0-16s.jpg, ref-macaw-wingbeat-2.0-2.77s.jpg). Commons has
  no macaw flight footage (searched); Getty's clip page is behind a bot check (not passed).
  * Top of upstroke (2.13-2.20): wings high over the back, spread, tips up. Downstroke: wing fully spread, tips last, ends well
    below the body (2.33-2.47). Upstroke: wing FOLDED, wrist bent, hand swept back, level with the back at mid upstroke (2.07,
    2.50-2.57); opens at the top (2.63). Down and up about equal. Cycle 0.48 s in the clip (slowed); real scarlet macaw ~5 Hz
    (Pennycuick: 1 kg, 1 m span -> 4.9 Hz). Tail carried straight. Continuous flapping through the clip; the pair fly side by
    side, beats nearly in step, drifting.
- FISH: Adobe Stock 515084693 "Sockeye Salmon jumping Brooks Falls … slow motion" 6.9-9.3 s every 2nd frame, zoomed
  (ref-salmon-brooks-leap-6.9-9.3s.jpg); Adobe Stock 2171697522 "A large salmon leaps out of a river waterfall … Port Hope"
  1.3-3.7 s (ref-salmon-porthope-fall-1.3-3.7s.jpg).
  * Leaves the water nearly upright (60-80 degrees), body near straight, tail beating; turns over at the top (a C-bend, tail
    flick, 8.3-8.6 s); comes down nose first at ~45 degrees, the body following the head in; spray thrown up at entry.

## Cause (BEFORE, from the code and seen on his card: before-turtle-macaw-dragonfly.jpg, live index.html)
- Turtle: each flipper one rigid oval paddle on a hinge, rowed by sines of distance; head held up out of the water all the time.
- Fish: NONE were in the game. Monsoon `_afloat('fish')` puts them 11-24 m off the centre line: on Jade Rapids that is the road
  or the bank, and every try was refused (sc.built had no `fish` batch). Where they had stood they were a rigid ball+cone.
- Macaws: two balls, a cone, a box tail; each wing three flat boxes beating as one rigid board on one sine (before strip:
  boxes flapping). Dragonflies: a ball and a box with flat white opaque boards for wings, all four moving together.

## What I changed (working copy /home/claude/w-arapids; nothing else touched)
- NEW src/world/props/leapfish.js: the fish (mahseer build, loft body with scale pattern, eye, gill line, forked tail, fins,
  barbels; 1610 tris near, a coarse far shape) and `LIFE.salmon` (vertex shader on the scatter batch): ballistic leap with real
  g (time in the air = what the height says, 1.7-2.1 s), launch 62-75 deg, body axis follows the flight a little late,
  travelling-wave bend (stiff head, tail sweeping, hard at exit, a flick at the top), nose-first re-entry, folded away when deep.
  Per fish its own 7-11 s rhythm/height/angle. `fishLeap` JS twin of the timing (hash made card-exact: the first version used
  sin(x)*43758 and lp*3.1 modulo the round, which put the splashes seconds off the leaps on his card; fixed and seen in step).
- Rapids.js: `fish` def (anim 'salmon'); `_afloat('fish')` -> `_leapers`: in the water strip between road edge and bank, not
  under a road, not on a boat, 14 m apart, leaping upstream (the cars' way), 27 placed; `_fishFoam` (from `update`): foam
  stamps at exit/entry and a spray crown + column from the river's own `spray` particles, once per splash. Dead dragonfly
  defs removed.
- NEW src/world/props/flyers.js: `macawGeo` (scarlet macaw: loft body with white face, eye, two-tone hooked beak, blue rump;
  long tail of three feathers; jointed wings: red coverts, yellow band, blue flight feathers, dull below), `LIFE.macaw`
  (shoulder + wrist joints: arm elevation, hand lagging the arm, wrist folding and hand sweeping back on the upstroke,
  pronation/supination twist; glide pose; tail pitch/turn), `dragonflyGeo` (eyes, striped thorax, segmented abdomen; four
  wings as a separate see-through film with dark veins and pterostigma), `LIFE.dragonfly` (two pairs, hind leading by a
  quarter beat cruising and half a beat hovering, stroke twist, span bend, abdomen lift), and `Flock` (one InstancedMesh per
  shape, per-copy pose attribute aFly written each frame).
- Monsoon.js `skyLife`: macaws as SIX PAIRS (mate 1.25 spans out and a little behind, beat 3.5 % off so they drift in and out
  of step), same paths/four speeds/heights as before (airPlan clearance with the new reach); wingbeat 1.25 Hz x sqrt(1.5/size)
  (real 4.9 Hz scaled by the root of 17-23x size), heave with the beat, bank from the real turn rate (tan roll = v w / g, max
  40 deg, smoothed), climb pitch, glide on descents and now and then (never climbing). Dragonflies: same stretches of margin,
  now hover (wings in counter-stroke, bob, scanning yaw) and dart 0.8-1.3 rad of their path, turning to face the next spot
  first; 5.2 Hz beat. Old macaw/dragonfly defs removed (Monsoon and Rapids).
- Creatures.js (turtle rig only; the header/drake and fin/KINDS sections are byte-identical to base, diffed): fore flippers =
  arm bone + blade (sea-turtle blade airfoil with scale plates above, pale below, claw; L/R mirrored shapes), stroke from the
  reference keyframes (raised -> down -> back -> up-forward), synchronous, 7.5 s/stroke swimming (3 s for 1 m scaled by the
  root of 8.6 m), slower idle; blade face set from its motion (flat to the stroke on the pull, edge-on leading edge first on
  recovery) and bent at the wrist behind the motion; hind flippers trail, scull and steer; shell surge/heave on the pull, bank
  in turns; head carried low at the water; BREATH every 15-22 s (3.4 s: shell front lifts, neck up and out, head tipped up,
  blow of spray, back down). Foam swirls off the flippers on the pull.

## Cost
- Draws: macaws 12 flyers (body + two wing meshes each, mover-instanced to 3 batches) -> 1 instanced draw. Dragonflies (body
  solid + glow + two wing meshes, 4 batches) -> 2 (body, see-through wings). Turtles 5 meshes -> 7 (+2: two blade shapes and
  the hind flippers replace one flipper mesh). Fish: 0 before (none placed) -> scatter batches, 6 squares near (+far shapes)
  when in view. Net in the sky -4 draws; on the river +2 for turtles, + up to the fish squares in view.
- Triangles: macaw 1872 x 12 = 22.5k; dragonfly 620 body + 528 wings x 10 = 11.5k; fish 1610 x 27 = 43k near (far shape
  coarse); turtle shell 708 + head 232 + seg 80x5 + blades 270x2 + hind 180x2 + glow 56x3 per turtle, 3 turtles.
- CPU: 12 macaws + 10 dragonflies set per frame (matrix + 4 floats); fish twin within 300 m per frame (27 fish max); turtle
  rig as before plus a few vector ops. NOT measured with __review.prof (no feature switch; not done).

## Stills (issues/stills/a3-rapids/)
- Reference: ref-turtle-surface-0-12s.jpg, ref-turtle-stroke-3.5-9.3s.jpg, ref-macaw-pair-0-16s.jpg,
  ref-macaw-wingbeat-2.0-2.77s.jpg, ref-salmon-brooks-leap-6.9-9.3s.jpg, ref-salmon-porthope-fall-1.3-3.7s.jpg.
- BEFORE (live index.html, his card): before-turtle-macaw-dragonfly.jpg (turtle side 12 frames 0.5 s apart; macaw 6 frames
  0.05 s; dragonfly 6 frames 0.033 s).
- AFTER (w-arapids.html, his card, frames run by hand, motion blur off for the look only): after-turtle-stroke-macaw-dragonfly.jpg
  (turtle side 18 frames 0.42 s apart = one full stroke; macaw 6 frames 0.067 s; dragonfly 6 frames 0.033 s),
  after-turtle-top-strip.jpg (from above, 24 frames 0.6 s: symmetric stroke, a breath at the end), after-turtle-breath-strip.jpg
  (side, 18 frames 0.25 s: neck up out of the water and down), after-fish-leap-strip.jpg and after-fish-leap-strip-2.jpg (two
  fish, a whole leap each, 0.08-0.15 s apart), after-dragonfly-macaw-wip.jpg (earlier build, pair flying side by side).

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick rapids deeps wake`: all clear (3 circuits). Rapids again after the last
  edit: all clear. No errors in the page on his card. Prettier clean.
- NOT verified: Firefox (shaders use only ES3 basics; no pow of negatives; atan(y,x) with vh>0); his eyes at full frame rate
  (judged from strips); prof timing; the far fish shape close to its switch distance; the turtle breath's blow (framed out).

## Below the bar / not done (one line each)
- Fish splash is subtle: the river's spray points are small additive dots; against bright water/sky a crown barely reads.
  A proper splash sheet (or a bigger particle) is the next step.
- Macaw seen close from a following camera showed a dithered (screen-door) look once: the game's near-camera fade, not the model.
- Macaw wing tips: the dark primaries were near black (linear colour); lightened in the last build but not re-looked close up.
- Turtle neck is still two plain cylinders (the old segments); blades are long (0.8 r): fine at road distance.
- Macaws are 17-23x real size (as before; size kept); the path is still the road's line round the lap.
- The fish are 4.4 m (as the old prop); they leap only in the side water strip, not in the lagoon's open water further out.

## Text for docs/shared/animals.md (Jade Rapids entry, replace the four lines)
- RIVER TURTLES (rig `turtle` in `Creatures.js`; obstacles `turtle` in the Floating Market). A green turtle's stroke from
  reference (Wikimedia Commons "Grüne Schildkröte. Chelónia mýdas … DSCF1118.webm"): fore flippers together, each an arm and a
  blade, raised -> down -> swept back -> lifted forward edge-on, 7.5 s a stroke (scaled from 3 s by the root of size), blade
  face from its motion, bent at the wrist; hind flippers trail and steer; shell surges and banks; head carried at the water;
  a breath every 15-22 s (neck up, head tipped, a blow). Rebuilt 16 December (A3); not yet judged by him.
- FISH (`fish`, props/leapfish.js, `LIFE.salmon`; placed by RapidsScenery `_leapers`, 27 in the water strip beside the road,
  leaping upstream). A mahseer-built river fish leaping as salmon leap falls (Adobe Stock 515084693 Brooks Falls, 2171697522
  Port Hope): out near upright, a thrown body under real gravity, turning over with its flight, tail beating, nose-first back
  in; spray and foam at both ends from the river's own particles and foam map. Before 16 December none were placed at all.
- MACAWS (twelve, six pairs; props/flyers.js `macawGeo`, `LIFE.macaw`, one instanced draw; flown in Monsoon `skyLife`).
  Scarlet macaws with jointed wings: downstroke spread with the hand lagging, upstroke with the wrist folded and the hand swept
  back (Adobe Stock 2264401604 Tambopata pair), 1.1-1.25 beats a second at their size, gliding on descents, banking to the
  turn, mates side by side drifting in and out of step. Not yet judged by him.
- DRAGONFLIES (up to ten; props/flyers.js `dragonflyGeo`, `LIFE.dragonfly`, two draws: body and see-through wings). Four
  wings in two pairs (hind leading a quarter beat; counter-stroking in the hover), hover-and-dart along their stretch of the
  margin, turning to face where they go next. Motion from the literature on Anax flight; NO frame-by-frame reference was
  stepped for the dragonfly (Commons "DragonflyFlyingSequence.webm" is NASA's Titan rotorcraft). Not yet judged by him.
- Add to "the five ways": a FLOCK (props/flyers.js `Flock`): one instanced mesh for a whole kind, its joints posed in the
  vertex shader from four numbers per copy written each frame (phase, glide/hover, tail, amplitude).
