# A8: Frostbite's wyrms and Rapids' dragonflies from footage (helper w-awings)

Working copy /home/claude/w-awings. Report kept as the work goes. My tab on his Chrome: 535457917.

## Before (from the code, 16 Dec)
- WYRMS (src/world/Wyrms.js, A2): body a travelling wave in the vertex shader; each wing ONE shoulder angle (rotation.z) plus a
  hand fold about the wrist picked by rest x (smoothstep 16-30) and a span pitch; 2 beats of 5 s every ~46 s, otherwise held
  out. Built WITHOUT wing footage (A2 report).
- DRAGONFLIES (props/flyers.js `LIFE.dragonfly`, Monsoon skyLife): built from the literature, NO stepped footage (A3 report).

## Reference, stepped frame by frame in my tab on his Chrome (video seeked, frames drawn to a canvas sheet, screenshot)
Sheets in issues/stills/a8-wings/. Times are the clip's (slowed); the beat's share of the cycle is what is used.
### BAT 1: YouTube PYqkwb7T_vk "Flying fox (megabat) flight in slow motion" (Pteropus, seen from below and side, flying past)
ref-flyingfox-PYqkwb7T_vk-43.8-46.1s.jpg (0.1 s), ref-flyingfox-PYqkwb7T_vk-upstroke-44.1-45.55s.jpg (0.05 s, zoomed).
- Cycle 2.0 s clip time (wings flat-spread at 43.95 and again 45.95); new frame about every 0.1-0.15 s (slowed ~4-5x: real ~2-2.5 Hz).
- 43.85-44.05 bottom of the downstroke: both wings fully spread, flat, the hand-wing tips curled a little down.
- 44.10-44.40 upstroke begins: the ARM rises first, the WRIST leading; the hand-wing trails down and back (tip below the wrist).
- 44.45-44.60 wings over the back, folded at the wrist, hand-wings hanging back and down: an inverted V seen from the side.
- 44.65-45.00 fully flexed: the wings drawn in to the body, a compact shape (the smallest silhouette of the cycle, ~0.35 s).
- 45.05-45.20 unfolding: wrists up and forward, the hands swing out and up.
- 45.25-45.55 the top: wings extended UP and forward, full span; then swept down, the trailing membrane billowing, to flat at 45.95.
- Split: downstroke (top 45.2 -> bottom 45.95) ~0.43 of the cycle; upstroke with the fold and unfold ~0.57.
### BAT 2: YouTube MbhFKcqNFUU "Grey Headed Flying Foxes - Slowmotion and dipping behaviour" (Pteropus poliocephalus)
ref-greyheaded-flyingfox-MbhFKcqNFUU-front-75.0-76.93s.jpg (every 0.067 s, the bat flying almost straight at the camera, a little below).
- Cycle 1.2 s clip time (high V at 75.73 and 76.93).
- 75.73-75.93 TOP: wings spread in a high V (~35-40 deg above level), fingers spread, membrane taut.
- 75.93-76.27 DOWNSTROKE: swept down through level to ~20 deg below, the tips lagging behind the arm and curling down at the bottom.
- 76.27-76.40 the turn: the hand folds down and in at the wrist; the elbow draws in.
- 76.40-76.67 TUCKED: wings flexed tight against the body, hands folded under the forearms, wrists out at the shoulders' height;
  the silhouette shrinks to a third of its span.
- 76.67-76.80 UNFOLD: wrists lead up and out, the hands flick open upward into the next top.
- Split of 1.2 s: down 0.40 (33%) + turn 0.13 + tucked 0.27 + unfold 0.20 + top hold 0.2: downstroke about 45% counting the top.
- Same clip, from BEHIND and a little above, low over water: ref-greyheaded-flyingfox-MbhFKcqNFUU-behind-96.8-98.73s.jpg (0.067 s).
  Cycle 1.13 s (high V at 96.80 and 97.93).
  * 96.80-96.87 TOP: wings straight in a steep V (~50 deg).
  * 96.93-97.13 DOWNSTROKE: the arm leads down; the hand-wing lags, so the wing BENDS UP behind the wrist (tips still high while
    the wrist is at level): the membrane billows up, translucent.
  * 97.20-97.27 BOTTOM: wings flat out, level or a little below, the whole span.
  * 97.33-97.47 the wrist rises while the hand turns DOWN at it (tips pointing at the water): the upstroke starts at the wrist.
  * 97.53-97.67 FOLDED: elbows and wrists high, hands hanging down: an arch / "M" over the body, the span at its least.
  * 97.73 the hands FLICK up and out, fingers spreading; 97.80-97.93 at the top again.
  * Split: downstroke 0.40 s (35%), upstroke 0.73 s (65%).
### CONDOR SOARING: YouTube ieUOSrh4Npw "Soaring Andean Condor" (real time, camera following)
ref-condor-ieUOSrh4Npw-soar-bank-33-62s.jpg (every 1 s, 30 frames).
- NOT ONE flap in 30 s. Glides (35-41, 46-50, 54-57 s): wings held out still, a little dihedral at the arm, the hand level or
  a touch down (a shallow gull shape), only the tip feathers flexing up.
- Turns are STEEP and held: 42-45 s banked 45-70 deg (at 43-44 the wings are seen nearly edge-on), rolled in over about 1 s,
  held 2-3 s, rolled out over about 1 s; again 51-53 s and 59-62 s (~60 deg). Between turns it rolls level and glides straight.
- So the wyrm should alternate long straight glides with held, steep banked turns, not wander on a gentle constant bank.
### CONDOR TAKEOFF (a bout of beats): YouTube O8r5texOfx4 "Flight of the Condor (slow-motion)" (California condor, cliff top)
ref-condor-O8r5texOfx4-takeoff-6.0-14.7s.jpg (every 0.3 s).
- 6.0-7.2 crouch, wings opening; 7.2-8.1 wings raised to VERTICAL over the back (the top of the first beat, held ~0.6 s).
- 8.4-9.3 first downstroke: deep, the wings swept forward and far below the body; the body lifts off and pitches up.
- 9.6-10.5 upstroke, wings again near vertical; 11.1-12.3 second downstroke; 12.6-13.5 up; 13.8 third (shallower) down.
- 14.1-14.7 the wings SET out level and it glides away. Beat ~2.7 s clip time; amplitude full at the first beats, less at the last.
- So a BOUT is three or four deep, full-amplitude beats that shrink, then the glide is set; not a constant flap.
### LONG BODY IN THE AIR: YouTube gpW5aWMxrEw "How flying snakes glide: Swimming through the air" (Socha lab, Virginia Tech;
paradise tree snake filmed from below in the glide arena, slowed). ref-flyingsnake-gpW5aWMxrEw-below-127.0-130.5s.jpg (0.12 s).
- 127.0-127.5 launch: the body straight, then bends from the head back. 127.6-129.0: a big S, ~1.5 waves on the body, the
  bends nearly FIXED IN SPACE while the body slides forward through them (the wave travels head to tail at the forward speed);
  the head and neck held steady on the line of flight, the amplitude about the same down the body, the tail end swinging widest.
- 129.0-130.5 (further away): the same S kept, the loops turning with the body when it turns.
- For the wyrm: the wave should run from the neck to the tail at about the speed the body moves through the air (bends stay
  put in the sky), the head steady, the tail's last third swinging widest; plus a smaller up-and-down wave.
### PTEROSAUR (best animated membrane-winged giant): YouTube YvQRH1BvKSk "Prehistoric Planet [2022 - 2023] - Quetzalcoatlus
Screen Time" (Apple TV+ / MPC animation, real time; studied for motion only, nothing copied).
ref-pterosaur-PrehistoricPlanet-YvQRH1BvKSk-12.3-19.5s.jpg (0.25 s, beating, side and below), ...-glide-26.6-33.9s.jpg (gliding).
- Beating (12.3-16.5): the DOWNSTROKE is fast and blurred (~0.4-0.5 s), the UPSTROKE slow (~1 s) with the wing lifted high and
  a little forward, the hand-wing bent up at the wrist; downstroke about a third of the cycle (the bats: 35-45%).
- The HEAD AND NECK HOLD STILL in the frame through every beat (the neck an S that takes up the body's heave): the body rises
  on the downstroke, the head does not. The wyrm's head is to be stabilised the same way.
- Gliding (26.6-33.9): wings out flat with the membrane cambered, the far wing a little higher (gentle bank), small slow
  changes only; nothing flaps.
### FILM DRAGON (a long-bodied winged dragon, the nearest thing to a wyrm on film): YouTube 0mExrd4BJQY "Vhagar & Caraxes
(Daemon & Laena) flying scene HD HotD S1 E6" (House of the Dragon, HBO; Caraxes is the long, thin red dragon; studied for
motion only). ref-dragon-HotD-Caraxes-0mExrd4BJQY-behind-4.4-10.2s.jpg (0.2 s, from behind, low over the sea).
- Beat ~1.8-2.0 s (wings spread flat at 6.4, 8.2, 9.7). 5.6-6.0 high narrow V (top); 6.2-6.6 downstroke, wings spread their
  widest, membrane billowing; 6.8-7.2 bottom, wings swept below and drawn in; 7.4-7.8 upstroke narrow and folded; again.
- The long TAIL swings side to side SLOWER than the beat (one swing over about two beats) and lags behind: a travelling wave;
  it also heaves up and down with each beat, a beat late; the neck holds the head on line.
- The animators gave a long body the bats' stroke (fold on the way up, spread on the way down), slowed for its size.

### DRAGONFLY 1: YouTube IBSzvtBfJ1E "Emperor dragonfly in flight in slow motion" (Anax imperator, Panasonic GH5 at 180 fps)
ref-dragonfly-emperor-IBSzvtBfJ1E-patrol-hover-42.6-48.4s.jpg (0.2 s), ref-dragonfly-emperor-IBSzvtBfJ1E-hover-45.0-45.97s.jpg
(every frame, 0.033 s, zoomed).
- PATROL (42.6-44.4): flies straight across the reeds; 42.9-43.47 the wings HELD OUT FLAT AND STILL (a glide, ~0.1 s real),
  then 43.5-43.9 beating again (blurred). Patrols in straight runs with short glides between bouts of beats.
- HOVER (45.0-46.6): holds station facing the camera, small drifts; beat about 6 frames at 180 fps = ~30 Hz; the fore and
  hind pairs COUNTER-STROKE (45.067-45.10, 45.30, 45.50: one pair up while the other is down). Body held still, abdomen
  straight, a little raised; then (46.8-48.4) it slides off sideways slowly, turning to face its new way.
### DRAGONFLY 2: YouTube uUCoKoPst7w "Dragonflies filmed in slow motion" (Fastec TS5, flame skimmer, Lake Murray CA)
ref-dragonfly-flameskimmer-uUCoKoPst7w-takeoff-16.0-18.9s.jpg, ...-takeoff-18.9-21.8s.jpg, ...-approach-84.6-87.5s.jpg,
...-approach-landing-81.5-93.1s.jpg (0.1 s steps; one beat ~0.5 s of clip at takeoff, ~1.1 s on the slow approach).
- At rest (16.0-16.8) all four wings out flat. TAKEOFF (16.9-20.6): the forewings rise first to ~70 deg; then counter-strokes,
  fore up while hind down (19.2-19.4) and the reverse (19.5-19.6); the body tilts nose-down and leaves forward (20.1-20.6).
- WING TWIST: on the downstroke the wing is flat to the stroke (the whole membrane seen, 19.5, 85.4); on the upstroke it is
  turned edge-on (a thin line, 19.2, 86.0).
- SLOW APPROACH / HOVER before landing (84.6-87.5): body pitched nose-up ~20 deg, hind pair down at 85.4 and again ~86.5, the
  fore pair down at 86.0: the fore LAGS the hind by ~0.55 of the beat (near counter-stroke). Landing (89.5-93.1): it slows,
  sinks onto the twig, wings stop spread flat.
### DRAGONFLY 3: YouTube cJJowVxiaRU "Investigating the Secrets of Dragonfly Flight" (University of Virginia, Haibo Dong lab,
high-speed, side and top views in the lab). ref-dragonfly-UVA-cJJowVxiaRU-side-takeoff-52.4-55.3s.jpg, ...-top-flight-56.0-58.9s.jpg.
- SIDE (53.0-55.3, leaving the perch and climbing): cycle ~0.5 s of clip. 53.0 both pairs up; 53.1-53.4 the HIND pair goes
  down first while the fore is still up; 53.7 the fore up (edge-on, thin) while the hind is down; 53.9-54.0 both up again:
  the HIND LEADS THE FORE BY ABOUT A QUARTER BEAT in forward/climbing flight. The stroke runs down-and-forward, up-and-back
  (the stroke plane tilted to the body), the downstroke broad, the upstroke feathered.
- TOP (56.0-58.9, flying forward and up toward the camera): when one pair is spread across (mid-stroke) the other is at the
  end of its stroke (foreshortened): a quarter beat apart. The wings sweep fore-aft as well as up-down. TURNING (58.3-58.8):
  the left forewing stays raised and back while the right one sweeps: an ASYMMETRIC stroke, the body yawing and banking.
### DRAGONFLY 4 (darting and turning): YouTube fE8IYukB7KE "How a Dragonfly Hunts - ScienceTake | The New York Times"
(Combes lab, Harvard, high speed from below). ref-dragonfly-NYT-fE8IYukB7KE-intercept-roll-16.0-24.1s.jpg (0.3 s).
- 16.0-18.7 it lifts off the perch and climbs, beating; 19.0-20.5 it ROLLS the body ~90 deg (seen edge-on, wings vertical)
  to point its lift where it wants to go, the head turned at the target; 20.8-21.4 the dash; 21.7-22.3 rolls back level,
  wings spread wide; 22.6-24.1 flies on straight. A turn is a quick roll (and yaw) of the whole body FIRST, then the dash,
  then rolling level: not a flat slide.

### The motion, written down before the code
WYRM (each source's part):
- WINGBEAT from the bats (BAT 1 and 2, the film dragon confirming it for a long body): a cycle of TOP (wings spread in a high V,
  hold) -> DOWNSTROKE (~40% of the cycle: the arm leads down, the hand lags so the wing bends up behind the wrist, the membrane
  billows; ends flat or a little below level with the tips curled down) -> the TURN (the wrist rises, the hand turns DOWN at it)
  -> TUCK (elbow and wrist flexed, hands hanging down: an arch, the span at its least) -> UNFOLD (wrists lead up and out, the
  hands flick up into the next top). Body rises on the downstroke, sinks through the upstroke (PTEROSAUR, condor).
- BOUTS from the condors: a bout starts with 3-4 deep, full-amplitude beats that shrink, then the wings SET and it glides; the
  glide is the normal state (ieUOSrh4Npw: no flap in 30 s).
- GLIDE AND BANK from the condor: wings held out still with a little dihedral, hands level or a touch down (gull), tips curled
  up; turns are steep (45-70 deg) and HELD, rolled into over ~1 s (scaled up for its size), with straight glides between.
- BODY, NECK, TAIL from the flying snake and the film dragon: a lateral wave that travels neck -> tail at about the speed the
  body moves through the air (the bends stay put in the sky), the last third swinging widest; a smaller vertical heave a
  beat late; the HEAD stays steady on the line of flight while the body heaves under it (PTEROSAUR).
DRAGONFLY:
- Two pairs; FORWARD: hind leads fore by ~a quarter beat (UVA side and top); HOVER/slow: near counter-stroke, fore lagging
  ~0.5 beat (Emperor hover, flame skimmer approach). Stroke plane tilted: down-and-forward, up-and-back; the wing flat on the
  downstroke, edge-on on the upstroke. ~30 Hz real (Emperor at 180 fps: 6 frames a beat).
- BEHAVIOUR: patrols in straight runs with short glides (wings flat and still) between bouts (Emperor); stops dead into a
  hover facing out, body still, abdomen a little raised, drifts and yaws; turns by ROLLING (and yawing) the body first, then
  dashes, then rolls level (NYT); takes off with the forewings rising first and the body tilting nose-down.

## What I changed (working copy /home/claude/w-awings)
- src/world/Wyrms.js rewritten (same model, same 4 draws a wyrm, same haze rule):
  * WING JOINTS in the wing's vertex shader: the shoulder (elevation and sweep, on each wing's group, order YZX), the twist
    along the span, and at the wrist the HAND: fingers fanning shut toward the first finger, the hand swept back and flexed
    down, the skin between the fingers billowing. Per-vertex weights `aWy` worked out once from the model (`wingJoints`:
    hand = nearest bone is a finger and not inside the wrist knuckle; slack = distance from every bone; fan angle round the
    wrist). The model itself is unchanged.
  * WINGBEAT: six keyed poses from the bats (TOP, mid-DOWN with the hand lagging and the skin billowing up, BOTTOM with the
    tips curled down, TURN with the hand turned down at the wrist, TUCK, UNFOLD), Catmull-Rom between them; downstroke 42%.
  * BOUT: four beats (the first 1.05 deep, shrinking to 0.7), starting from the glide by rising to the first top, ending as
    the wings set level on the last downstroke; one bout as it rolls out of each turn (wyrm 1) / every other turn (wyrm 2).
    Beat 4.6 s at scale 2.2 (4.0 s at 1.7). The body rises 10 m on each downstroke (x size).
  * FLIGHT PATH: a rounded polygon round the summit (three legs for the big one, four for the other; turns of radius 200 m /
    180 m), turning slowly about the summit (0.003 rad/s). Speed 45 m/s (40 for the smaller). Bank from the turn: tan b =
    v^2 k / g = 46 / 42 degrees in the turns, level on the legs, rolled in and out over ~3.6 s (curvature averaged along the
    way). Height: climbs 45 m through each bout, glides back down the rest of the round; pitch from that.
  * BODY (body + lights shaders): lateral wave travelling neck->tail at its speed through the air (k 0.07/unit, 7 units at
    the tail, 9 in a bout), zero at the shoulders; a small vertical wave at twice the frequency; the tail heaves a beat late
    with the wingbeat; the head and neck held steady against the heave; the whole body BENT along the arc of the turn
    (exact arc about the shoulders, in the turn's plane allowing for the roll). Bounding sphere grown 45 units for the swing.
- src/world/scenery/Frostbite.js `skyLife`: the wyrm call passes N (3, 4) and r (200, 180); its comment.
- src/world/props/flyers.js (dragonfly only): comment with the sources; `DRAGON_FN`: stroke plane tilted (sweep back at the
  top, forward at the bottom, wider hovering), twist flat on the downstroke (0.3) and near edge-on on the upstroke (1.05),
  amplitude 0.62 (0.82 hovering), span lag 0.14. Macaws untouched.
- src/world/scenery/Monsoon.js `skyLife` (dragonfly part only): `where()` gives the hover/dart position (smootherstep dart,
  drift and bob in the hover); per frame velocity and acceleration by central differences (deterministic from the clock);
  heading snaps about in small steps hovering, turns to face the next place, faces its way darting; ROLL from the lateral
  acceleration (+ the yaw snap), PITCH nose-up 17 deg hovering, nose-down accelerating, flaring nose-up braking; wings
  counter-stroking hovering -> hind leading darting (aFly.y = 1 - moving); a GLIDE (wings set flat) mid-way through a long
  dart; roll and pitch eased (12/s) so a sudden change of heading does not twitch.

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick frostbite rapids` on the first build: all clear, 2 circuits (0.9 min).
- His card (w-awings.html r=1 frostbite, r=2 rapids): loaded, `__review.up()` no errors, no "Something went wrong" box,
  read_console_messages onlyErrors: none. The strip helper checks for the fault box after every frame and refuses a `__cam`
  without pos/look/fov. (The frostbite strips of r=1 were taken before that check existed; they are redone on the final build.)
- Strip method: world time frozen (scenery.update given `window.__T`), stepped, frames run by hand (`__game._frame`), the
  canvas copied into a sheet in the page; the camera a free `__cam` following the animal or fixed.

## Cost
- Draws: unchanged (wyrms 4 each; dragonflies 2 for the flock). Triangles: unchanged (no model change). Shader programs: the
  wyrm's three (wave, wave+glow, fold) replaced by three (key `wyrm2:`). Vertex shader: the body adds a few trig ops and one
  branch; the wing three 2D rotations. Script: per wyrm per frame ~9 path samples for the curvature + 2 height samples + a
  7-channel spline (well under 0.05 ms); per dragonfly 3 position evaluations instead of 1. Memory: aWy 3 floats per wing
  vertex (one geometry). NOT measured with __review.prof (no feature switch for this).

## Text for docs/shared/animals.md (ready to paste)
- THE WYRMS OVER STORMCROWN (`world/Wyrms.js`; models `wyrm`, `wyrmwing` in Frostbite.js; flown from `skyLife`). An invented
  flier, its motion composed from footage stepped frame by frame (issues/reports/a8-wings.md, issues/stills/a8-wings/):
  the WINGBEAT from flying foxes (YouTube PYqkwb7T_vk; MbhFKcqNFUU front and behind): high V, downstroke with the hand lagging
  and the skin billowing, flat bottom with the tips curled, the hand turned down at the wrist, the tuck (wrists high, hands
  hanging: the span roughly halved), the unfold; the BOUT from a condor's take-off (O8r5texOfx4): four deep beats that
  shrink, then the wings set; the GLIDE and STEEP HELD TURNS from a soaring Andean condor (ieUOSrh4Npw: no flap in 30 s),
  on a rounded polygon round the summit, banked 42-46 degrees in the turns from v^2/(r g); the BODY from a gliding flying snake
  (gpW5aWMxrEw) and House of the Dragon's Caraxes (0mExrd4BJQY): a wave running back at its airspeed, the tail heaving a beat
  late, the whole body bent along its turn; the HEAD held steady through the heave as Prehistoric Planet's Quetzalcoatlus
  (YvQRH1BvKSk). Wing joints (shoulder, twist, wrist, fingers' fan, billow) in its own vertex shader, weights from the model.
  Rebuilt 16 December (A8); not yet judged by him.
- DRAGONFLIES (props/flyers.js `dragonflyGeo`, `LIFE.dragonfly`; flown from Monsoon `skyLife`). From high-speed footage
  (YouTube IBSzvtBfJ1E emperor at 180 fps; uUCoKoPst7w Fastec flame skimmer; cJJowVxiaRU University of Virginia lab; fE8IYukB7KE
  NYT ScienceTake): hind pair a quarter beat ahead flying, counter-stroking hovering; stroke tilted (down-forward, up-back);
  wing flat down, edge-on up. Hangs nose-up 17 degrees, snapping its heading about; turns to face, rolls into the move, darts
  nose-down, glides a moment on a long dart, flares and stops dead. Rebuilt 16 December (A8); not yet judged by him.

## Stills (issues/stills/a8-wings/; all on his card, his Chrome, w-awings.html)
- BEFORE (the A2/A3 builds this replaces, their own strips): issues/stills/a2-frostbite/after-wyrm-flap-0.5s-strip.jpg (one
  shoulder hinge, hand folded back about a fixed axis, circle at constant gentle bank); issues/stills/a3-rapids/
  after-turtle-stroke-macaw-dragonfly.jpg and before-turtle-macaw-dragonfly.jpg (dragonfly).
- AFTER, final build (r=3/r=4, fault-checked every frame):
  * after-wyrm0-behind-beat-0.3s-strip.jpg: one beat from behind, BESIDE ref-greyheaded-flyingfox-MbhFKcqNFUU-behind-96.8-98.73s.jpg:
    63.75 high V; 64.05-64.65 downstroke with the hand bent up behind the wrist; 64.95-65.25 flat; 65.55-65.85 the hand turned
    down; 66.15-66.45 the arch ("M") with the hands hanging; 66.75-67.05 unfold; 67.35-68.85 rolling into the turn (bank 46 deg)
    while the tail swings.
  * after-wyrm1-front-below-beat-0.25s-strip.jpg: the second wyrm, one beat from in front and below, BESIDE
    ref-greyheaded-flyingfox-MbhFKcqNFUU-front-75.0-76.93s.jpg: V -> sweep down -> flat -> tips down -> tucked (the span ~40%)
    -> unfold -> V. The first wyrm gliding in the background.
  * after-dragonfly-dart-above-wings-1-60s-strip.jpg: every frame of a dart from above, BESIDE
    ref-dragonfly-UVA-cJJowVxiaRU-top-flight-56.0-58.9s.jpg: the pairs out of step (one spread across while the other is at the
    end of its stroke), sweeping fore and aft.
- AFTER, first build (same motion except the tuck, then F 2.2/HB 0.4, now 2.0/0.55; and the dragonfly's roll not yet eased):
  after1-wyrm0-side-below-bout-0.4s-strip.jpg (a whole bout from the side), after1-wyrm0-behind-beat-0.3s-strip.jpg,
  after1-wyrm0-fixed-600m-turn-1s-strip.jpg (a fixed camera 600 m off: the end of the bout, the roll into the steep turn, the
  glide out), after1-wyrm0-above-turn-1.5s-strip.jpg (from above: the body bent along the turn 70-74.5 s, straight on the leg),
  after1-wyrm0-from-start-line-2s-strip.jpg (from the start line: passing over banked, gliding off over the hills),
  after1-dragonfly-hover-dart-hover-0.1s-strip.jpg, after1-dragonfly-hover-wings-1-60s-strip.jpg (hover, every frame: the
  pairs counter-stroking, upstroke wing edge-on), after1-dragonfly-dart-fixedcam-0.05s-strip.jpg.
- Numbers for the dragonfly dart (fly 3, 40.9-42.4 s, every 0.05 s): speed 0 -> 19 m/s -> 0 smoothly; nose up 0.29 (17 deg)
  hovering -> rolled to ~44 deg as it sets off -> nose down 0.27 accelerating -> nose up 0.34 braking -> hover; hover
  parameter 1 -> 0 -> 1 (counter-stroke -> hind leading -> counter-stroke).

## Judged as the owner would (the assistant's own reading; his eyes decide)
- Wyrm: the beat now has the membrane wing's shape changes (spread down, folded up, the hand flicking) and reads from 300-600
  m as a silhouette that grows and shrinks; the glide/steep-turn rhythm is the condor's. Weakest: the tuck from straight
  behind looks a little square (arms straight up, hands straight down) — softened once; a true elbow would round it, but the
  model's arm is one straight rod (no elbow joint without changing the model).
- Dragonfly: hover/dart/brake with roll and pitch now read; the wing phases are right in the every-frame strips. At road
  distance the wings are a pale blur (5-6 beats a second at their 75x size), as a real one's are.

## NOT verified
- Firefox (no pow, no normalize of possibly-zero vectors; the arc bend guards k > 1e-4; the fan uses a precomputed angle, no atan).
- __review.prof timing (not measured). His eyes at full frame rate (judged from strips).
- The second wyrm's steep turns and both wyrms seen from every point of the lap.

## Below the bar, not mine to change (one line each)
- The wing model's arm is one straight rod: no elbow, so the tuck cannot draw the wrists in toward the body as a bat's does.
- A pale full-frame veil appears in a few frames near the dragonflies (41.6-41.7 s, the camera a few metres over the river) and
  in two frames near the wyrm (63.6-64.0 s at altitude): a particle/cloud sheet passing the camera, not traced.
- From the start line the grandstand roofs hide the wyrms for much of their round.
- "Last session was cut off" banner shows at the bottom of the frostbite page (the game's own notice from an earlier session).
- FINAL: `flock /tmp/cloud.lock node tools/check.mjs quick frostbite rapids` on the final source: all clear, 2 circuits.
  Final build on his PC: agents/builds/w-awings.html (r=3 frostbite, r=4 rapids looked at): no fault box, no console errors.
  My tab (535457917) parked on idle.html.
