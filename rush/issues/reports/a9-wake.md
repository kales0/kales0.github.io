# A9: Leviathan's Wake: calves, seals, terns (helper w-awake2)

Working copy /home/claude/w-awake2 (base /home/claude/base-1216g, identical at start). Report kept as the work goes.
Stills: issues/stills/a9-wake/.

## Status
- DONE (17 December): all three rebuilt and judged in motion on his card; checks pass. Tab parked on idle.html.

## BEFORE, judged in motion on his card (build r=1 = base source; tab of my own; world time frozen and stepped, frames
## drawn right after the game's render into a canvas sheet; fault box checked after every frame: never up)
- CALF (before-calf-strip.jpg, before-calf-zoom.png; calf 0 of 3 on The Pack, side-on from 22 m, 12 frames 0.25 s apart
  from 204.3 s): one rigid back with an oversized fin seesaws up and down as it slides across; the back lies out on the ice
  beyond the hole; the flukes are a separate piece that stands up on the ice off to one side of the hole (206.05 s). Fails.
- SEAL (before-seal-strip.jpg; the seal at (2326, 2.9, -589), side-on 11 m, 12 frames 1 s apart): the whole rigid body
  turns a few degrees each way about its belly (`swing`); nothing in it moves. Fails.
- TERN (before-tern-strip.jpg, before-tern-zoom.png; mover 8, camera following it from below, 12 frames 0.165 s apart): an
  egg with a ball head; two flat boards for wings, each hinged at the shoulder and swung up and down on one sine. Fails.

## Reference (all YouTube, stepped frame by frame in my own tab on his Chrome: video seeked, each frame drawn into a canvas
## sheet, screenshot; tab parked on idle.html after)
- CALF: "Killer Whales (orcas) on the Ice Edge of McMurdo Sound, Antarctica" (WhaleOfATime), 126-145 s at 1 s, then
  134.8-137.8 s at 0.2 s (ref-calf-orca-Pv8c70bUsWA-134.8-137.0.png, ...-137.8.jpg). An orca travelling along an ice edge
  and rolling up to breathe, side-on, beat by beat:
  - 134.8: a dark hump under the surface, a bow wave over the head.
  - 135.0-135.2: the head breaks out climbing at about 25-30 deg; the blow bursts from just behind the head as it clears.
  - 135.4-135.8: the front third out, nose up and then levelling; the body follows its own path up: the back and the fin
    rise behind the head, the body arched (convex up).
  - 136.0-136.2: the head goes back under, nose down, a bow wave where it re-enters; the back and the fin are at their
    highest.
  - 136.4-136.6: the back rolls down and forward: what shows runs back along the body, the fin moving back to the place the
    head went in; the stock shows, low and arched.
  - 136.8-137.0: only the fin's tip and the slick left; the flukes stay under (a travelling roll, not a dive).
  - Out to under: about 2.0 s for an orca of about 7-8 m at speed (real time); the second, smaller animal behind
    (136.2-137.4 s) the same. For the calf (14.6 m of back and stock) the roll is scaled by the root of the size: about 2.8 s.
- SEAL: "Beautiful Weddell Seal Yawning and Eating Snow in Antarctica" (WhaleOfATime), 0.5-45.5 s at 3 s, then 22-31 s at
  0.6 s (ref-seal-RrvK2NNNl7E-0.5-36.5-3s.jpg, ref-seal-RrvK2NNNl7E-22-31.jpg). A seal hauled out on the ice:
  - At rest (0.5, 3.5-15.5, 29.2-31): flat on the ice, chin down on it, the fore flipper flat against the side, hind
    flippers together on the ice behind; nothing but the breath.
  - 21.5-25.6: the head up on a raised neck (the neck bends at the shoulders, the head held level or tipped), turned toward
    something (yaw about 45-60 deg), small turns of the head as it looks; the mouth opens a little (a call) 23.2-23.8.
  - 26.2-27.4: the yawn: head turned forward and tipped back, the jaw wide, held about 1.2 s.
  - 28.0-29.2: mouth shut, head comes forward and goes down: from up to chin on the ice in about 1.2 s.
  - The shoulders roll a little toward the side the head turns.
- TERN: two clips. "Arctic Tern Slow Motion Flight" (Hot Pocket Birding), 0-33 s at 3 s, 24-27.75 s at 0.25 s
  (ref-tern-Y_TSxaEWnk0-24-27.75.jpg); "Arctic Tern Flying in Slow Motion" (Art Villem Adojaan), 0-44 s at 4 s, 18.6-21.6 s
  at 0.2 s, terns hovering and flying overhead against the sky (ref-tern-JfRlV1kIEZY-18.6-21.6.jpg). The beat:
  - Top (24.75-25.0; 18.6, 19.2, 19.8): both wings raised high above the back in a V, the hands swept back.
  - Downstroke (25.25-25.75; 19.0, 19.6, 20.2): the wing fully spread, long and narrow, swept forward and down through
    the level; the primaries spread at the tip.
  - Bottom (25.75-26.0): the wings below the body, the tips forward.
  - Upstroke (26.25-27.0; 18.8, 19.4, 20.0): the wing FOLDS at the wrist: the wrist leads up and forward while the hand
    trails back and down, the span about two thirds; then the hand flicks up and out to the top.
  - The downstroke takes a little more than half the beat. Body steady, the head still (looking down when hovering), the
    deep forked tail spread and tilted down in a hover, closed to two streamers in straight flight. The slow-motion beat is
    2.75 s (Hot Pocket) and 0.6 s (Adojaan) a beat; neither clip states its slowing. Terns beat about 3 times a second in
    life (the assistant's knowledge, not measured here); scaled for this bird (wings 9 m, 1.4 x a model of 6.4 m) the
    beat is taken slower, see below.

## Work, as it went
- CALF (r=2, r=3): world/Creatures.js `fin` (Wake-only code in a SHARED file; see "What changed"). One body, bent in the
  shader along its swim line. r=2: the fin curled like a banana where the spine bent (its upper points laid out from a bent
  spine); r=3: the fin stands as one stiff blade, laid from the spine where it is rooted.
- Harness fault (mine, fixed before any still was kept): with the game paused its loop runs one frame in two, so the rig's
  time-integrated state ran at half speed against the clock I set (a sounding took 7 s instead of 3.6). The strips now call
  the world's own update once a step themselves (the game's own calls get dt 0). The fault box was never up.
- SEAL (r=3): `LIFE.sealhaul` judged on his card (after-seal-strip.jpg, after-seal-zoom.png, same seal and camera as
  BEFORE, 16 frames 0.75 s apart from 327.3 s): chin on the ice at rest (327.3-328.8), the head comes up on the bending neck
  (329.6), held up and turned toward the camera (330.3-331.8), turned the other way (332.6), nods, then down again (337.8).
- CALF sounding (r=3, after-calf-sounding-strip-r3.jpg): the arch, the run forward, the stock up and the flukes raised, then
  straight down; a still with the depth taken out (diagnostic, not kept) showed the shape whole: head low at the front, the stock
  arched up at the back of the hole, the flukes raised behind. For r=5 the stock lifts more (0.55) and the flukes stand
  higher (1.5 rad).
- TERN (r=4): after-tern-strip.jpg / after-tern-zoom.png (bird 0, side-on from a little below, 16 frames 1/16 s apart, one
  whole beat): top V (b0.93-0.06), downstroke spread and swept forward (b0.13-0.51), below the body at the bottom (b0.58),
  upstroke with the wrist leading and the hand swept back (b0.72-0.86). after-tern-hover-strip-r4.jpg: the same bird
  hovering, from below as in the Adojaan clip: body pitched up, tail spread into its fork, quicker beat. There the hand
  swung back nearly ninety degrees on the upstroke, more than the reference's; r=5 takes it to 0.8 rad and spreads the wrist's
  bend over a metre.

## What changed (files)
- src/world/Creatures.js (SHARED FILE, Wake-only code in it): the `fin` kind only (`finParts`, `finTick`, new `calfY`,
  `CALF_GLSL`, `calfHook`, constants `CF`, `FIN_Z`), plus two imports (`InstancedBufferAttribute` from three, `addHook` from
  render/Graphics.js). The drake and turtle code is untouched. Unavoidable: the calf's rig lives in this file and nowhere
  else; moving it out would have meant exporting `drive`/`hide` and the module's scratch vectors, a larger change to the
  shared file. Parts: `back`, `fin`, `fluke` (three wet meshes) are now one `body` (the back, the stock, the fin and the
  flukes, lofted 31 rings from the stock's end to the nose), bent in the vertex shader by two per-copy attributes (`aCalf`,
  `aCalf2`, written each frame); the material hook goes on the rig's own wet and glow materials with their own program key.
  The hole is now an ellipse the length of the obstacle's two circles, laid along their line and centred between them (it
  was a circle round the first circle only: half of what you hit had no hole); the rim plates are set round it.
- src/world/scenery/Wake.js: `_calfBlow(p, r)` (the calf's blow, at the whale's blow's recipe and the calf's size), called from
  the rig through `S._calfBlow`; `skyLife`'s terns build one flock (`buildTerns`) instead of fourteen `_flyer`s; `tick` runs
  the flock.
- src/world/scenery/WakeTerns.js (new): the tern model, its `LIFE.ternfly` shader, the flock's flight (circles and heights as
  before from `airPlan`; hovers, glides, the beat's pace).
- src/world/scenery/WakeLife.js: `LIFE.sealhaul` (installed by `levLife`).
- src/world/scenery/Leviathan.js (Wake's own parent world; only Wake.js imports it): the seal uses `sealhaul` instead of
  `swing`; the old `tern` and `ternwing` props are gone (nothing else used them).

## Cost (counted in the page on his card, r=4)
- Calf: 4 instanced draws for the three calves (body, fin lights, plates, hole), was 6 (back, fin, lights, flukes, plates,
  hole). Body 1828 triangles a calf (back + fin + flukes were about 1300). CPU: as before (3 calves within 420 m), plus two
  attribute uploads of 12 floats.
- Terns: ONE instanced draw for the fourteen (was three: `moverInst` read 8+8+14+14+14 before, 8+8 after). 1362 triangles a
  bird, 19 k for the flock (the old box birds were a few hundred). Vertex shader: a few rotations per vertex.
- Seals: no draw or triangle change (same batches, same geometry); the vertex shader does two rotations and a little more per
  vertex in place of `swing`'s two.
- Not measured with `__review.prof`/`feature`: other helpers' tabs were live on his Chrome all through (seen in the tab list),
  which the performance notes say ruins a timing; there is no `feature` switch for these.

## AFTER, judged in motion on his card (build r=5 unless said; same harness; fault box never up; console: no errors)
- CALF, a breath (after-calf-roll-strip.jpg, r=3, the roll unchanged since; calf 0 followed across the road, side-on from
  20 m, 16 frames 7/32 s apart from 205.0 s, R = how far through the roll): only the fin cuts along through its slot of open
  water between breaths (the district's "The fins do not": the fin is what keeps the hole open); R0.3: the head breaks out
  climbing at the front of the slot and the blow goes up; R0.4-0.6: the back follows its own path up behind the head, arched,
  while the head levels and goes back under; R0.65-0.75: the back and the fin at their highest, the fin pitched back as the
  hump passes; R0.8-1.0: the back rolls down and away behind the fin, the flukes stay under. One breath a crossing (the run
  across the road is about 7 s; a breath every 6-8 s), as the calf passes the middle of the road.
- CALF, a sounding at the end of its run (after-calf-sounding-strip.jpg, after-calf-sounding-zoom.png, 16 frames 1/4 s apart
  from 208.4 s, S = how far through): up as for a breath (S0.33), the back arching higher (S0.4), the fin stood upright as the
  front goes down (S0.47), the rear of the back rolling up (S0.54), the stock and flukes up out of the water at the far end
  of the slot, flukes raised (S0.61-0.75), all sliding straight down (S0.82-0.95), fin and all under; it turns round under the
  ice and its fin comes back up the other way (212.15 s).
- SEAL (after-seal-strip.jpg, after-seal-zoom.png, r=3, the seal code unchanged since): see "Work, as it went".
- TERN (after-tern-strip.jpg and after-tern-zoom.png r=4; after-tern-hover-strip.png r=5, bird 0 hovering, from below, 12
  frames 1/16 s apart): top V (b0.96-0.06), downstroke spread wide (b0.16-0.46), below (b0.56), upstroke with the wrist
  leading and the hand trailing back about 45 degrees (b0.66-0.86), the tail spread into its fork, the body pitched up.

## Checks (final source, build r=5)
- `flock /tmp/cloud.lock node tools/check.mjs quick wake`: all clear, 1 circuit, 0.5 min.
- `flock /tmp/cloud.lock node tools/lap-test.mjs wake boost`: PASS, finished in 215.8 s, nothing threw, script 0.26 ms a frame
  (worst 0.75), geometries 259 -> 259, textures 35 -> 35, heap 188 -> 188 MB. (Script times are not comparable while other
  helpers run: the cloud's two cores were shared with l1's float audits.)
- His card, r=2 to r=5: `__review.up()` errs empty on every load; the fault box never up after any load, camera set or
  frame; console errors: none (read on r=5).

## Not verified
- Firefox. His eyes. Timings (`__review.prof`): other tabs were live.
- The seal from the driver's seat at speed and its far shape (same shader, not looked at past 30 m); the seals' shadows
  (the shadow pass draws the prop's own pose, not the bent one, as for every `LIFE` prop: not looked at).
- The yawn from the reference is NOT done: the seal's head is one closed skin, and opening a jaw would stretch it; a mouth
  needs a model change. Nor anything the reference did not show (scratching, rolling on to a side, flipper flexing).
- The calf's blow was seen in the strips as a puff behind the head; its size against the whale's not judged. The plates round
  the slot are the old boxes, re-placed round the ellipse, not rebuilt.
- Calves 1 and 2 (same code, other places and periods) were not filmed; terns 1-13 not filmed (same code, own timings).
- The terns' beat (1.1 a second, 1.6 hovering) is a judgment for a bird drawn with wings of nine metres; neither clip states
  its slowing, so the real beat rate was not measured from them.

## Below the bar, not mine to change
- The calf's fin is about 7.5 m tall on an animal of about 20 m (two fifths of its length; an orca's is about a fifth). It is
  the circuit's "fin"; its size is the model's, kept.
- The terns are drawn very large (wings of 9.5 m, at 1.4 times) to be seen 50-120 m up; kept ("same scale and role").

## Text for docs/shared/animals.md (Wake entries), ready to paste
- CALVES UNDER THE PACK ICE (rig `fin` in `world/Creatures.js`, the Wake-only part of that shared file; obstacles of kind
  `fin`, two circles long, on The Pack in `layouts/wake.js`). ONE body from nose to flukes (back, stock, fin and flukes in one
  mesh) bent in the vertex shader along the line it swims, from two numbers a copy written each frame. Its fin cuts along
  through the slot of open water it keeps (the slot is now the length of what you hit, centred between the two circles);
  once a crossing it ROLLS UP TO BREATHE as a killer whale does in a lead: the head breaks out climbing and the blow goes up
  (`Wake._calfBlow`), the body follows its own path up so the back and the fin come up as the head goes under, and the back
  rolls down and away behind the fin. As it slows at the end of its run it SOUNDS: the back arches, the stock and flukes come
  up at the far end of the slot and slide straight down; it turns under the ice. Reference: "Killer Whales (orcas) on the Ice
  Edge of McMurdo Sound, Antarctica" (YouTube, WhaleOfATime) 134.8-137.8 s at 0.2 s; the roll's 2 s scaled to 2.8 s by the
  root of the size; the sounding from the whale's (e2). Judged in motion by the assistant on his card (two strips of 16
  frames, 17 December; issues/reports/a9-wake.md). Not yet judged by him.
- SEALS (`seal` in `Leviathan.js`, `LIFE.sealhaul` in `scenery/WakeLife.js`; strewn by `Wake._seals`). The neck bends: each
  lies with its chin on the ice, breathing, and now and then (every 26-38 s, its own time) lifts its head on the neck (1.4 s),
  holds it up and looks about with quick turns and small nods, the shoulders rolling toward the side it looks, and puts it down
  again (1.2 s). The fore flippers stay on the ice. Reference: "Beautiful Weddell Seal Yawning and Eating Snow in Antarctica"
  (YouTube, WhaleOfATime) 22-31 s at 0.6 s. The yawn is not done (the head is one closed skin). Judged in motion by the
  assistant on his card (16 frames, 17 December). Not yet judged by him.
- TERNS (fourteen; `scenery/WakeTerns.js`, one instanced draw, `LIFE.ternfly`; placed by `Wake.skyLife` on the same circles and
  heights as before). A tern's body, black cap, red bill, forked tail with streamers, and long pointed wings that bend at the
  wrist. The beat from slow-motion reference: high V at the top, the wing spread wide and swept forward on the downstroke,
  folded at the wrist on the upstroke (the hand trailing back), flicked open at the top; short glides; now and then a hover
  (slowing to a stop on its circle, pitched up, the tail spread, a quicker beat). Reference: "Arctic Tern Slow Motion Flight"
  (YouTube, Hot Pocket Birding) 24-27.75 s at 0.25 s and "Arctic Tern Flying in Slow Motion" (YouTube, Art Villem Adojaan)
  18.6-21.6 s at 0.2 s. Judged in motion by the assistant on his card (two strips over a whole beat, 17 December). Not yet
  judged by him.
