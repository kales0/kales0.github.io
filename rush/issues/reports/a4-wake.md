# A4: Leviathan's Wake's remaining animals (helper w-awake)

Working copy /home/claude/w-awake. Report kept as the work goes. Stills: issues/stills/a4-wake/.
Not touched: the Colossus, the whale at the surface (`whaleback`, done in e2).

## What there is (from the code)
- `leviathan` model (world/Beasts.js): used ONLY by Wake.js (`def('leviathan')`, the movers in the leads) and shows/breach.js.
  (Shows.js, ShowTools.js and the other shows import it but never call it.) A smooth skin of 46 rings x 56, nose +Z, 100 m
  tusk to fluke; flukes, flippers, tusks, spines, eyes, barnacles; lights in a glow geo.
- Leads (Wake.js `_sea` makes `rollers`, `skyLife` makes a `_mover` each): up to 16; RIGID; slides 150 m along its line rising
  and sinking on a sine, pitched +-0.24 rad; one splash burst as it passes the middle; hidden 58 % of its 17-26 s round.
- Breach show (shows/breach.js): two, one per gap; RIGID; one arc 132 m over the gap in 3.5 s, pitched and rolled at a constant
  rate (it turns 2.6 rad over like a thrown log); spray at the surface both ways.

## Reference
- BREACH: "Best Breaching Humpback Whale Footage from Maui 2025" (YouTube 5hBfdI_2MO8, Domenic Biagini), stepped in my own tab on
  his Chrome, seeked and drawn into a canvas sheet: 86-103 s at 1 s (ref-breach-maui-86-103-1s.png), 98.4-104.15 s at 0.25 s
  (ref-breach-maui-98.4-104.2.png). (Commons has no usable breach: "Breaching minke whale 2.ogv" and "WhalesKGS.webm" are specks
  a kilometre off.) One breach, beat by beat:
  - 98.9: head out through the surface, steep (about 75 deg), flippers starting to come off the sides.
  - 99.15-99.65: rising, two thirds of the body out; flippers swung out wide in a V, like wings, pale; the body a slight curve.
  - 99.9-100.65: the top: the body held at about 60-65 deg, flippers spread widest; it is ROLLING about its long axis all the
    while (the flippers' V turns round the body), so it will come down on its side and back, not belly first.
  - 100.9-101.4: falling over sideways: pitch through 45 deg to 30, the roll carrying on, flippers still out.
  - 101.65-102.15: near level, on its side/back, the head end meets the water first.
  - 102.4-102.65: the body under, the near flipper the last thing up; the crash starts at the head and runs along the body.
  - 102.9-104.15: the crash: a wall of white water two body lengths wide and more than one high, growing for about 1.5 s.
  Out to back in: about 3.5 s (98.9 to 102.4) for a whale of about 14 m (the clip may be slowed a little; nothing on screen says).
  An earlier breach (92-97 s, 1 s sheet) is the same: steep exit, flippers out, roll, side landing, crash.
- SURFACING, BLOW, ROLL OF THE BACK, FLUKES ON THE DIVE: the reference e2 stepped for the whale (`Humpback whales in Boston.webm`
  28.5-33.25 s and `Boston Whale Watch Aug 2009.ogv` 12-20.5 s, Commons, 0.25 s steps; issues/reports/e2-whale.md): blow at the
  moment the head breaks, the back rolling forward over the surface (what shows rolls back along the body), the hump arching,
  the stock lifting and the flukes standing nearly upright, sliding straight down. Under water, the stroke (a1: `Underwater video
  of melon-headed whales at Palmyra Atoll.webm`): up and down, front two thirds near stiff, bend growing to the stock, flukes a
  quarter beat behind; large whales about 0.25 Hz.

## Change, first pass (built r=2, r=3; seen on his card)
- NEW `src/world/scenery/WakeLife.js`: `LEV` (the swim's table, the whale's (e2) path method scaled: lengths x2.3, times x1.6),
  `levState` / `levPoint` (JS twin, same table), `LEV_SPAN` (how far any part comes up, worked out from the swim, for placing),
  `levLife()` puts `LIFE.levswim` and `LIFE.levbreach` in (lazily: a show imports this file while SceneryBase.js may still be
  loading; the first build threw "Cannot set properties of undefined (setting 'levswim')" at load for that).
  Joints in the shader: the spine laid out from angles along it (20 steps from the nose: path angle where the head was, a sounding's
  lift of the rear, the stroke: up-and-down, growing from z 2 to the stock, wave travelling to the tail, 8 s; the flukes hinged at
  the stock end, a quarter beat behind); the flippers turned at the shoulder (told from the skin by being outside the body's
  section and beyond the root along their own line; the first metre outside the skin bends by part of the angle).
- Wake.js: new prop `levswim` (the same model, anim `levswim`); the 16 rollers are now placed as its copies (`_sea`), each line
  checked open water over `LEV_SPAN` (was: a fixed run); the movers are gone from `skyLife`; `_levTick` (new) puts up the blow as
  the blowholes clear, foam where the back cuts the water, water off the flukes, and widens the batches' bounds once.
- breach.js: same model with `levbreach:<n>` materials; motion from the reference beats (keys for pitch, roll, bend, stock, flukes,
  flippers, sweep, against k); the middle's path out of the sea beside the gap, up (37 m at its size 1), over, down across the gap's
  water; spray: out, boiling foam where it leaves the sea, water shed off the body, flippers and flukes in the air, the crash
  run from head to tail; goes when the car is 3.4-4.6 s out so the car comes through the crash.
- Harness fault (mine, fixed): my first `window.__cam` was given objects, not arrays; the game's fault box counted 960 frames of
  `lookAt` errors before I fixed it. No still taken during that is used.

## Second pass (build r=4) and the look on his card (16 December)
- Breach: flippers spread wider (raise up to 1.18 rad, swept forward up to 0.75: the reference's wide V), the top of the arc
  raised (middle 48 m up at size 1, was 37: at 37 the tail stayed in the water and the body crossed the road's line low).
- Method for strips: world time frozen (World.update wrapped), stepped, frame drawn synchronously, copied into a canvas sheet;
  a fault check (the game's "Something went wrong" box) after every camera set and every frame.
- AFTER, leads (after-leads-breath-strip.png, one leviathan at 0.80, side-on from 115 m, 12 frames 1.1 s apart from 0.6 s): the
  head and tusks break first (1.7 s), the blow column goes up at the blowholes (2.8 s), the head goes down while the back and the
  spines roll up behind it (3.9-7.2 s), the hump and the stock arch over (8.3-9.4 s), the stock slides under last (10.5-11.6 s),
  a foam footprint. after-leads-sounding-strip.png (same animal, its sounding, 2.0-14.6 s): blow, the roll, the back arching
  higher (8.9-10 s), the stock lifting and the flukes standing near upright out of the water (11.2-12.3 s), sliding straight
  down (13.5 s). after-leads-blow.jpg: the blow column over the back with the spines up.
- AFTER, breach (after-breach-strip.png, Breach I from over the road 280 m back, 12 frames 0.36 s apart): white water as it
  breaks out (0-0.7 s), out steep with the flippers coming off its sides (1.1 s), body up at about 65 deg, rolling, flippers out
  (1.4-2.2 s), falling over on its side (2.5-2.9 s), level on the water head end first (3.2-3.6 s), the crash wall (4.0 s).
  after-breach-top.jpg: at 1.75 s from beyond the gap: the body bent, flippers spread, rolling, the flukes clear of the water.
- BEFORE (live index.html, same cameras): before-breach-strip-live.png: the rigid body thrown over the gap like a log, turning
  at a constant rate, nothing in it moving; before-leads-strip-live.png: the rigid body sliding forward and down out of sight.
- Console on his card, r=4: no errors, no shader compile errors (the r=1 load error and the r=2 harness errors are the two faults
  described above, both fixed). Fault box: never shown on r=3 or r=4.

## Cost
- Leads: 16 copies of the full model (9126 triangles, 5483 vertices) and its far shape (2088 triangles) as an instanced batch,
  `levswim`; the batch came out in 4 squares (the `cell: 20000` did not hold them in one; not traced), so up to 4 near + 4 glow
  draws when all are in view, against the movers' 2 (instanced). Unlike the movers (hidden 58 % of each round) the batches draw
  always; a copy that is under between rounds has every vertex put at one point 200 m down (nothing rasterised, the vertex work
  still done). Vertex shader: the spine is laid out in 20 steps per vertex, twice (normal and position). Not measured with
  `__review.prof`: other helpers' tabs were live on his Chrome.
- Breach: same two meshes as before (one draw each, `frustumCulled` false while shown, as the animal is bent past its own bounds);
  14 steps per vertex. Spray: about 230 particles at the exit, 180 a second while in the air, about 580 at the crash (the old
  crash was about 330).
- CPU: `_levTick` per leviathan within 1600 m: one `levState`, the foam and fluke points (a few `levPoint`, 20 steps each).

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick wake`: all clear (r=3 source, and again on the final r=4 source).
- `node tools/lap-test.mjs wake boost` (a show was touched), final source: PASS, finished in 215.8 s, nothing threw, script
  0.31 ms a frame (worst 0.70), geometries 262 -> 262, textures 35 -> 35, heap 167 -> 167 MB.
- NOT verified: Firefox; his eyes; prof timings; the second breach (Breach II, size 0.82; same code); the far shape bending (it
  uses the same material, so it bends, but was not looked at past 300 m).

## Not done (budget): still as the inventory describes
- CALVES under the pack ice (rig `fin`, Creatures.js), SEALS (370, shader `swing`), TERNS (14 flyers with rigid box wings). None
  touched. The terns' and seals' references were not stepped.

## Below the bar, not mine to change
- The leviathan's flippers are about a sixth of its length; a humpback's are about a third (the reference's wide white "wings").
  Lengthening them is a model change for him to decide.
- The game's landing boom dims the whole picture for a frame or two (black/dim tiles in both the before and after breach strips).

## Text for docs/shared/animals.md (Wake entries), ready to paste
- LEVIATHANS IN THE LEADS (`levswim`: the `leviathan` model of `world/Beasts.js` bent in the vertex shader, `LIFE.levswim` in
  `scenery/WakeLife.js`; placed by `Wake._sea`, up to sixteen; breath and water from `Wake._levTick`). They SWIM as great whales
  do at the surface: the head comes up at a shallow climb, the blow goes up as the blowholes clear, the back rolls forward over
  the surface (the hump and the spines come up as the head goes down), and it arches and slides under; on a sounding the stock
  lifts and the flukes stand nearly upright, water pouring off them, and slide straight down; under water an up-and-down stroke
  (8 s) grows toward the stock with the flukes a quarter beat behind, the flippers sculling; rounds of 93 s each (a breath, a
  sounding further on, back the other way 12 units to the side), every copy at a time of its own. Reference: the e2 whale clips
  (`Humpback whales in Boston.webm` 28.5-33.25 s, `Boston Whale Watch Aug 2009.ogv` 12-20.5 s, Commons, 0.25 s steps), times
  scaled x1.6 for the bigger animal. Judged in motion by the assistant on his card (two strips of 12 frames, 16 December). Not
  yet judged by him.
- THE LEVIATHANS OF THE SHOW (`shows/breach.js`, `LIFE.levbreach`): a BREACH, from "Best Breaching Humpback Whale Footage from
  Maui 2025" (YouTube, Domenic Biagini) 98.4-104.2 s stepped at 0.25 s: out steep with white water boiling round it, the flippers
  spreading wide as it rises, held up near 65 deg and rolling about its length, falling over on to its side and back, level on
  the water head end first, the crash run from head to tail; it goes as the car is 3.4-4.6 s out, so the car jumps through the
  crash. Judged in motion by the assistant (12 frames 0.36 s apart, 16 December). Not yet judged by him.
