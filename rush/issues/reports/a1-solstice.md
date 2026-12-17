# A1: Solstice Circuit's animals (helper w-asol)

Working copy /home/claude/w-asol. Report kept as the work goes. Stills: issues/stills/a1-solstice/.

## What there is (from the code and on his card, live index.html, 16 Dec)
- Sky whales: 3 (`stats.sky.whale` 3), scales 2.6 / 3.6 / 4.6, 734 / 874 / 1080 m up, each one rigid mesh of an ellipsoid,
  a belly ball, four boxes (flukes and pectorals) and a cylinder; a mover on a circle, tipped a few degrees on sines.
  BEFORE: before-whale.jpg (side, 260 m): a dark rigid blob with two lights; nothing in it moves.
- Birds: 360 single triangles in three flocks each circling a fixed point (0,300,-150), the bay, the carnival; wingtips on
  one sine, never gliding, never banking, never going anywhere. BEFORE: before-birds-flock0.jpg (specks only).
- Sky jellies: 74 copies (one batch), shader `pulse` (bob 0.8 m, lower half swells 9 %, colour throbs).
- Paper dragons 2, lantern carp 2, serpent rings 5 (movers); show serpent; heads by the jumps.

## Reference (stepped in my own tab on his Chrome: Commons video seeked frame by frame into a canvas sheet)
- JELLY: "Chrysaora fuscescens swimming.webm" (Commons), 1.0-4.4 s at 0.2 s (ref-jelly-chrysaora.jpg), side view.
  Bell narrowest and deepest (contracted) about 1.0-1.2 s and 2.6-3.0 s; widest, flattest about 1.8-2.0 s and 4.0-4.4 s:
  a cycle of about 1.6 s for a bell some 25 cm across. The contraction is the quick part (about a third of the cycle), the
  hem drawn in and the bell made taller; the relaxation is slower, the hem spreading wide again, then a short rest. The body
  surges on the contraction and coasts. The oral arms and the long threads trail behind, drawn in a little at each stroke;
  the threads are never straight: each carries a slow wave down its length, a beat behind the bell.
- WHALE: "Underwater video of melon-headed whales at Palmyra Atoll.webm" 6.6-8.9 s at 0.1 s (ref-whale-melonheaded.jpg):
  cetaceans swim with an UP-AND-DOWN stroke: the front two thirds of the body near stiff, the bend growing fast toward the
  tail stock, the flukes pitching a quarter-beat behind the stock's heave (they lead into each stroke angled), the head
  nodding a little against it; the pectorals held out and used to steer, tilting as it turns; rolling into turns.
  Timing: large whales stroke at about 0.25 Hz cruising (literature: Fish 1998, Rohr & Fish 2004); for a sky whale of
  100-180 m, 6-9 s a stroke. Whales alternate strokes with glides; here it strokes climbing and glides sinking.
  (Better side-on whale footage not found on Commons in the time: humpback clips there are from the surface or the air.)
- GULLS: "Black-tailed Gulls, Matsushima, Japan 2008-8-8.webm" 6.0-8.0 s at 1/12 s (ref-gulls-matsushima.jpg); and the
  title card of "Möwenflug (Schiffsheck).webm" (a gull holding station for a minute in a ship's wake with almost no wingbeats:
  gulls glide and soar much of the time). Wingbeat about 0.3 s (3 Hz; herring gull 2.8-3 Hz in the literature). Downstroke:
  wing fully spread, tips sweeping down below the body. Upstroke: the wrist flexes, the hand-wing swept back and folded, the
  arm-wing raised in a V (7.57-7.83, 8.00), then the hand flicks out again at the top. Flapping comes in bursts of a few
  beats between glides on flat or slightly drooped wings; turns are banked.
- DRAGON DANCE: "Chinese New Year parade staged in New York's Chinatown.webm" (Commons) 20.2-24.7 s at 0.3 s
  (ref-dragon-dance-nyc.jpg). The poles are lifted and dropped in turn from the head back, so humps run down the body from
  head to tail (two humps on the body at once at 20.5-21.1 s); the body sweeps from high arches to near the ground (21.4 low,
  21.7 one arch, 22.0 an S); about 1.2-1.5 s a rise and fall; the pearl (red ball on its own pole) ahead of the head (20.8,
  22.9, 24.7), the head lifted high behind it (23.8). (Lion dances in "Danses del Drac i Lleó.webm" are lions, not used.)

## What was changed (working copy /home/claude/w-asol; files: world/Props.js (whale, jelly only), world/props/skywhale.js (new),
## world/scenery/SolsticeLife.js (new), world/scenery/Solstice.js (animal code only))
1. SKY WHALES (done). `whale` rebuilt as a humpback (props/skywhale.js): one smooth body tube of 41 rings x 22 (snout -33 to
   stock +30, widest a third back, the stock laterally flattened, the head flat on top with the jaw low), vertex-coloured dark
   back / pale belly with throat pleats and a mottle; broad swept flukes with the notch and pale undersides; long pale flippers
   with the knobbed leading edge, swept back 0.75 rad, tips down; dorsal hump; eyes; the six lights a side kept, on the skin.
   Motion `LIFE.skywhale` (SolsticeLife.js, vertex shader, also on its glow): up-and-down stroke, the bend growing from mid-body
   to the stock (tail heave 4.2 model units = 0.13 of the length each way), the flukes pitched a quarter beat behind, the head
   nodding against it; sections turned with the line's slope (no shear); flippers lifting with each stroke. Stroke 6.0 / 7.3 /
   8.6 s (bigger slower), each whale out of step (its identity from its size, so one program); full stroke while climbing,
   a small slow stroke (0.28) while sinking. Line (Solstice.js mover): nose up as it climbs and down as it sinks (pitch from
   its real climb rate over its speed), banked 0.16 rad into the circle with a slow change, yaw along the circle as before.
   The three are drawn together (mover instancing) by a hidden, empty InstancedMesh of the life material, so no draw is added.
2. BIRDS (done). `skyBirds` (SolsticeLife.js): each bird 11 triangles: body, tail fan, arm-wing turned at the shoulder, hand-wing
   turned at the wrist on the end of the arm. Beat 2.4-3.0 Hz: shoulder +-0.62 rad, hand lagging 0.9 rad behind the arm,
   hand swept back up to 0.85 rad with the wrist flexed on the upstroke, body lifted on each downstroke; glides on still,
   slightly raised arms with the hands bowed down; beats in bursts (10-17 s cycles) and more while climbing. Bank from the
   real sideways pull of its path (atan(a_side / g), up to 0.8 rad). Each flock streams on a wandering route round its own
   place at about 12 m/s, every bird on the same line 0-9 s behind the leader, up to 35 m to the side and 17 up or down,
   weaving 9 m on its own. Routes walked first like everything else that flies here (`take`: land, towers, floating islands,
   airships, balloons, whales, radius 46 m); where not clear, higher, then smaller: today flock 0 at 475 m (was 300, it went
   into the high ground and the houses on it: measured 2 m under the ground at one point), the bay's at 320 (was 120),
   the carnival's at 185 (was 160); all at full size. Same 360 birds, same one draw.
3. SKY JELLIES (done). `jelly` rebuilt smooth: bell a dome lathed from 10 points x 16 (was 5 x 10, faceted), arms of 11 rings,
   ten threads of 9 rings hanging in gentle curves (were 8 threads of 3 points: straight sticks that could only bend at two
   joints). Motion `LIFE.skyjelly` (replaces `pulse` for it): cycle 3.0-4.4 s each; contraction in the first 0.3 of the cycle
   (hem drawn in 24 %, the hem down and the crown up: the bell taller), relaxation over the next 0.55, then rest; the body jets
   up on the stroke and coasts down (no drift over cycles), plus a slow 0.8 rise and fall; every point below the bell takes the
   pulse later the further down it is (0.035 cycle a unit), so the threads are drawn in and let out after the bell and the jet
   stretches them; a slow side wave runs down each thread; the bell brightens a little at each contraction.
4. PAPER DRAGONS (done as a danced puppet, not as an animal). `LIFE.dragondance` (SolsticeLife.js), given to the two dragons'
   movers by `Solstice._mover` (an override: only `x_dragon` is touched): humps run from head to tail (1.4 s and 1.57 s, wave
   number 1.8 rad a unit, about one and a half humps on the body), the side swing a quarter beat behind so the S travels; the
   head carried at the front, nodding; the pearl circled ahead by its bearer; the poles' lower ends (grips) stay put and each
   pole leans with the body it holds. The kit's `flicker` on their lights never reached the movers before and does not now.
NOT DONE (budget): the show serpent (shows/serpent.js), the serpent rings (`x_hoop`) and heads (`x_head`) by the jumps, the
lantern carp (`x_koi`: a ball, two boxes and fins on a cart; it is a lantern, so the rule may not reach it: his call). Not
judged against the rule here; all still as the inventory describes.

## Cost
- Whale 2172 triangles + 576 glow a copy (was about 550 + 70), 3 copies: +5k triangles; draws unchanged (instanced as before:
  the life material is made instanceable for movers by the hidden InstancedMesh).
- Birds 3960 triangles (was 360), one draw as before; vertex shader evaluates the path three times a vertex (11.9k vertices).
- Jelly 1420 triangles (was about 460), 74 copies: about +71k triangles, no draw added (one batch). The biggest cost of this
  work; if it measures, threads can go to 6 rings and the bell to 12 sides.
- Dragons: geometry unchanged; their movers now have two materials (each dragon its own tempo) instead of the prop material,
  so they are drawn one by one: +2 draws (solid and glow) against the instanced pair before.
- Not measured with `__review.prof` (other helpers' tabs were live on his Chrome throughout: timings would not be fair).

## Stills (issues/stills/a1-solstice/, all on his card, his Chrome, w-asol.html builds r=1..4)
- BEFORE: before-whale.jpg (rigid blob, two lights), before-birds-flock0.jpg (specks).
- AFTER: after1-whale-3q.jpg, after-whale-strip-6s.jpg (12 frames 0.5 s apart, side-on, world clock stepped: the stroke runs
  down the body, the flukes lead into each stroke, the nose rises and falls with the climb), after-whale3-instanced-strip.png
  (the biggest whale, 1 s apart, after instancing: still bends); after-birds-bayflock.jpg (the bay flock overhead),
  after-birds-flock.png, after-birds-beat-0.00/0.09/0.18.png (three moments 0.09 s apart: downstrokes, folded upstrokes,
  glides, banks, all out of step); after-jelly-strip-3.6s.png (12 frames 0.3 s apart over one pulse: bell narrows and deepens
  at 9.65-9.95, opens at 10.25-10.55; threads curve and trail); after1-jelly-strip-coarse.png (first build, stick threads,
  kept to show why they were rebuilt); after-dragon-strip-1.4s.png (12 frames 0.12 s apart: humps running head to tail).
- Method for strips: world time frozen (World.update wrapped), stepped by a set amount, the frame drawn synchronously and
  copied into a canvas sheet in the page (as `__review.sheet` does).

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick solstice`: all clear (after the last change).
- No shader errors on his card (the page loaded and drew every build; `__review.up()` gave no errors).
- NOT verified: Firefox; the owner's eyes; road-level look at race speed; `prof` timings; the whale's pale specks under the
  belly in one strip (looked like distant floating-island crystals behind it; not traced).

## Below the bar, not mine to change (one line each)
- The paper dragons read nearly black at dusk from the roadside (their colour and light are as they were).
- The lantern carp is a ball and boxes on a cart.
- The show serpent, the jump-gap serpent rings and heads: not looked at in motion.

## Text for docs/shared/animals.md (Solstice entries), ready to paste
- SKY WHALES (`whale`, props/skywhale.js; `LIFE.skywhale` in scenery/SolsticeLife.js; flown by `_skyLife`): three humpbacks,
  one smooth jointed body (41 rings), flukes, long flippers. They SWIM: an up-and-down stroke growing toward the tail, flukes
  a quarter beat behind, head nodding against it, flippers lifting with each stroke; 6.0 / 7.3 / 8.6 s a stroke, out of step;
  stroking while climbing, gliding while sinking; nose up climbing and down sinking, banked into their circle. Reference:
  "Underwater video of melon-headed whales at Palmyra Atoll.webm" (Commons) 6.6-8.9 s at 0.1 s, and large-whale stroke rates
  from the literature (about 0.25 Hz). Judged in motion by the assistant on his card (strip of 12 frames over a stroke,
  16 December). Not yet judged by him.
- BIRDS (`skyBirds`, SolsticeLife.js): 360 in three flocks, each bird jointed at shoulder and wrist; beats at 2.4-3 Hz with the
  hand lagging and folding back on the upstroke, glides between bursts, banks by its turn; each flock streams round its own
  place on a wandering route, birds strung along it out of step; routes walked clear of land, towers, islands and other fliers.
  Reference: "Black-tailed Gulls, Matsushima, Japan 2008-8-8.webm" (Commons) 6-8 s at 1/12 s; "Möwenflug (Schiffsheck).webm".
  Judged in motion by the assistant (three moments 0.09 s apart, 16 December). Not yet judged by him.
- SKY JELLIES (`jelly`, Props.js; `LIFE.skyjelly`): smooth bell, arms and ten threads with rings all along; a real pulse
  (quick contraction drawing the hem in and down, slow relaxation, rest; jet up and coast), the threads taking each pulse later
  the further down, a slow wave down them. Reference: "Chrysaora fuscescens swimming.webm" (Commons) 1-4.4 s at 0.2 s.
  Judged in motion by the assistant (12 frames over a pulse, 16 December). Not yet judged by him.
- PAPER DRAGONS (`x_dragon`; `LIFE.dragondance`, given by Solstice's `_mover`): danced as a troupe works one: humps run from
  the head to the tail every 1.4-1.6 s, the S swings a quarter beat behind, the head nods at the front, the pearl is circled
  ahead; poles lean with the body. Reference: "Chinese New Year parade staged in New York's Chinatown.webm" 20.2-24.7 s.
  Judged in motion by the assistant (12 frames 0.12 s apart). Not yet judged by him.
- Not yet done: the show serpent, the jump-gap serpent rings and heads, the lantern carp.
