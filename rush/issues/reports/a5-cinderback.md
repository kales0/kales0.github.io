# a5: the Cinderback (Obsidian Deeps lava turtle), made to move as an animal

Working copy /home/claude/w-adeeps. Tab on his Chrome: 535457910. Files allowed: src/world/shows/deeps.js (Cinderback block),
src/world/scenery/Deeps.js (tort* props, _titan), new files.

## What it is today, from the code (read 16 Dec)
- Legs: ONE rigid prop (`tortleg`, a column 17 m sole to hip) per leg, instanced x4, placed with its sole on the rock and
  SCALED IN Y to reach the shell rim. No shoulder, elbow, wrist. A "stamp" lifts the sole up to 3.4 m by squashing the
  whole column (the foot rises because the leg shrinks). Legs splay by a fixed yaw. They never move from under the shell.
- Shell: a mover; rises 8 units, rolls/pitches by small sines and by which foot is up; shakes side to side.
- Neck: six rigid barrel joints along a quadratic bezier from under the front rim to the head; a swelling runs along it.
  Head is a separate mover aimed at the car; jaw a mover hinged to the head.
- Tail: five joints, sine wag.

## Reference (Wikimedia Commons, stepped in my own tab on his Chrome: video seeked into a canvas sheet; stills in
## issues/stills/a5-cinderback/ref-*.jpg)
- "Common snapping turtle in Iowa.webm" 10.0-13.0 s at 0.2 s, side-on (ref-snapper-walk-10.0-13.0.jpg). Plastron carried
  well clear of the ground on bent legs; neck out level and long, head low. Stride about 1.0-1.1 s (10.0 ~ 11.0 ~ 12.0).
  Near fore: planted 10.8-11.4 (forearm goes from sloping forward to sloping back as the body passes over it), swings
  10.4-10.6 and 11.6-11.8 (about 0.3 s, elbow bent, foot just clear of the ground). Near hind swings half a cycle from
  the near fore (11.0-11.2): diagonal couplets (near fore with far hind). Each foot on the ground about 70 % of the cycle.
  Tail hangs, sways a little; shell rolls a little toward the planted side.
- "African Spurred Tortoises (Geochelone sulcata).webm" 18.6-20.8 s at 0.2 s, three-quarter (ref-sulcata-walk-*.png).
  Slower: about 1.6-1.8 s a stride; the forearm a column, vertical in mid-stance, the foot elephant-like and flat;
  the hind leg straightish, foot pushed back behind the hip at the end of stance, then lifted and swung low.
- "Monster tortoise of galapagos video.webm" 3.4-7.2 s at 0.25 s, from the front (ref-galapagos-front-3.4-6.2.jpg).
  Elbows high and wide at the shell's front edge, forearms great scaled columns sloping down and a little in.
  Swing of the left fore 4.5-5.4 s (about 0.9 s): the forearm swings forward from the elbow and the WRIST FLEXES, the foot
  hanging with its sole turned back and in (4.9-5.15), then the foot is put down flat, forward and out (5.4). Neck comes
  out from under the front of the carapace, head low, level, turning; small nod with each step.
- "20150821 Aldabra giant tortoises mating in Tierpark Hellabrunn.webm" overview (ref-aldabra-rear.jpg): a tortoise reared
  up: the hind legs straight columns take all its weight, the plastron tipped up some 40-50 degrees, the fore legs
  hanging bent at the elbow, feet clawing; the neck stretched out and down from the raised front.
- "Macrochelys temminckii baiting.webm" overview (ref-macrochelys-gape.jpg): the gape is huge, about 70-80 degrees, and
  BOTH jaws move: the skull tips up as the jaw drops; held still while open.
- From the literature (not stepped by me; flagged as such): tortoises walk in diagonal couplets at very low speed with high
  duty factor (Jayes & Alexander 1980, "The gaits of chelonians"); Galapagos tortoises' dominance display is to rise to full
  height on straightened legs, stretch the neck up and open the mouth wide, the higher head winning (Schafer & Krekorian 1983).
  That display is the real-animal form of the Cinderback's rear-and-roar.

## BEFORE, in motion on his card (live index.html, 16 Dec; world clock stepped 1/60 s, show held at car-ETA e)
- before-strip-roadside-e10to-3.jpg (from the road side, 0.5 s apart, e 10 -> -3) and before-strip-side-e10to-3.jpg:
  across the whole show the creature reads as ONE STILL. Rising is eight units on a shell 88 long: hardly seen. The legs are
  hidden under the rim, and in the code they are columns squashed in height (a "stamp" is the leg getting shorter). Only the
  head moves (out on its neck, up for the roar). Judged by his rule: a statue. FAIL.
- Found while reading: the fire breath was emitted along `W.vz`, which the tail's joints had last set to the tail's own
  direction (down and back): the breath went from the mouth toward its tail, not over the road. Fixed (`W.aim`).
- Found while reading: on every INSTANCED part (legs, neck and tail joints) the `ember` pattern's phase comes from the
  instance's position (SceneryBase `lifePhase`), so the texture slid over a part as it moved (likely part of his "texture
  .. rapidly spinning as he moves his head"). Fixed for the Cinderback with its own kind `beastlimb` (phase by instance id).

## Design (what the motion is, from the reference)
- Legs: shoulder (inside the body) -> upper arm (a `tortneck` joint, no new draw) -> elbow -> forearm column (`tortleg`,
  rebuilt: wrist to elbow) -> wrist -> foot (`tortfoot`, new). Two-bone IK each frame from a shoulder that moves with the
  shell to a foot planted on the rock; elbows out, a little up and back; knees out and forward.
- Feet stay where they are put; a foot steps when it is 2.5 units from where it should be (rising, turning to face the car,
  lying down). One at a time or with its diagonal partner (fore with the opposite hind). Swing 1.15 s, lift 4-7 units, the
  forefoot hanging from a bent wrist and put down flat; toes never into the rock.
- Rises front first (forelegs, then hind), lies down hind first. Weight off a foot before and while it is up (shell shifts
  away from it, tilts away from it).
- Stamps: a forefoot, alternately, every 2.3 s or more once the roar is done and the car is under it (and after, until it
  starts to lie down): 0.45 s weight off, lift 11 units from a bent wrist, hold, sole turned flat, slammed down; the head
  jolts; the old blow, sparks, rock and splash.
- Rear (e 3.6 -> 1.5): up on straightened legs (front +5.5, hind +2 units; +7 put the forelegs past full reach: feet half a metre off the rock), the neck stretched up, the mouth wide; the skull
  tips up as the jaw drops (0.85 rad jaw + up to 0.27 rad skull); it snaps shut fast (rate 16 vs 5 opening).
- Turns up to 0.22 rad toward what it watches, slowly (max 0.12 rad/s), once up and still; its feet step after.
- Neck bends toward the car (its end carried up to 15 units sideways); the head turns at most 0.8 rad off the neck's end.
- Tail: five chained springs driven by the shell's roll and turn (a beat behind), pressed down for the rear; no wag.
- Lying: breathes with forelegs and head (limb pumping: head 1.3 units out and in, the front rising 0.35) in time with the
  glow's breath; posed whenever the camera is within 1.5 km (was: not posed at all while lying).

## What was changed (working copy /home/claude/w-adeeps)
- src/world/scenery/Deeps.js: `tortleg` is now the FOREARM only (wrist at 3.2 over the old sole, elbow 15.6; the old shin,
  thigh, knee fire and spike rings rearranged into one column with an elbow round, its fire fold, elbow spikes and spur);
  new `tortfoot` (the old foot: pad, five toes, bone claws, plus a ball of hide over the wrist). Drawn from the sole as
  before so `ember` is hot in the same places. Nothing else in Deeps.js touched (`_titan` unchanged).
- src/world/cinderback-rig.js (new): the rig. `limbKind()` (LIFE.beastlimb), `rigTitan(W)`, `poseTitan(W, o)`. (Not in
  shows/: tools/registry.mjs makes every file there a show.)
- src/world/shows/deeps.js: setup (15 joints; forearms and feet instanced on `beastlimb`), the posing block replaced by one
  call to `poseTitan` (the stamp's effects passed in as `onStamp`, the old blow/sparks/rock/splash), `rear`/`breathing`
  moved up, lying posed when the camera is within 1.5 km, breath emitted along `W.aim`.
- Debug handle `globalThis.__titanW` (the show's W) for review tools.
- Counts (his card): creature draws 11 (was 10: +1 for the feet; the upper legs are 4 more instances of the joints).
  Triangles about +2,500 (joints 15 x 360, forearms 4 x 872, feet 4 x 644).

## AFTER, in motion on his card (w-adeeps.html r=2/r=3, same harness: world clock stepped 1/60 s, a car simulated on the road
## at 80 m/s so it watches the road, not the camera; fault box and console checked after every load and strip)
- Numeric log over a whole show (e 13 -> -9): rises front first (pitch -6.6 deg at e 8.0, level by 6.0); shake rolls the
  shell to about 9 deg with feet planted (legs bend with it); a diagonal pair (left fore + right hind) steps to brace at
  e 3.5-3.0; rear e 3.0-1.5 (rim 26.5 units, pitch -4.4 deg, gape 0.9 rad); breath to -0.4, then the jaw snaps (0.9 -> 0.09
  in 0.5 s); forefoot stamps alternate at e -1.0, -4.0, -6.0, -8.5; it turns 13 deg toward the road; IK reach 0.74-0.92
  standing. In a real race after the car passes it starts to lie down, so expect one or two stamps per pass.
- after1-strip-roadside-e10to-3.jpg (same camera as the before strip): the rise and above all the rear (neck stretched up,
  front raised) change the silhouette; the breath goes over the road.
- after1-strip-roadside-stamp-breath.jpg and after1-stamp-close-e0.2to-1.4.jpg: a forefoot lifted from a bent wrist (claws
  hanging), held, brought down; head jolts; fire over the road.
- after1-rig-shell-hidden-standing.jpg (diagnostic, shell hidden): foot flat, forearm column, elbow, upper arm into the body.
- Fixed after the first look: the breath went straight up while it reared (W.aim now level, -0.2..0.18 up); the rear
  over-reached the forelegs (see above).

## Final look (w-adeeps.html r=4, his card), and the harness fault I found in my own strips
- The page's race camera, not a car, was what it watched in my first strips: Game.js resets `scenery.watchCars` every frame,
  so my simulated car was ignored and `W.tg` was my free camera. Fixed in the harness (a getter on `watchCars` with a car at
  80 m/s on the road); the numbers then: the head follows the car from front-right (e 3) across to front-left (e 0), the
  breath along it, level or up to 0.18. Strips taken before that (after1-*) show it watching the camera.
- after-strip-drivers-approach-e9to-0.75.jpg: the driver's view from the road on the approach (about 250 m). The rise, the
  shake and the rear show; the breath comes at the car and arcs up over the road. Legs are below the rock's edge from here.
- after-strip-roadside-e10to-3-carwatched.jpg (BEFORE camera): with the car watched its head is turned away from this side.
- after-strip-front34-e4.5to-1.25.jpg: rear and breath from the front three-quarter (camera-watched).
- IK reach on the final build: 0.74-0.92 standing, 0.95 at the rear peak; 1.01-1.03 for about 0.1 s at the shake's peak roll
  (a foot up to 0.8 m off the rock): fixed after the strips with a crouch of 1.8 units while it shakes (built, checked, numbers on his
  card r=5; no new strip taken).

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick deeps`: all clear (twice; the second on the build delivered as r=4).
- Third build (shake crouch): `check.mjs quick deeps` all clear; delivered as r=5; loaded clean on his card; over a whole
  show (e 13 -> -9, car pinned at 80 m/s): IK reach max 0.995 (within reach, no foot lifted), 12 steps, 3 stamps, no errors.
- `node tools/lap-test.mjs deeps boost`: PASS, 277.1 s, 16801 frames, script 0.67 ms a frame (worst 1.99), geometries
  488 -> 488, textures 32 -> 32, nothing threw. (Run on the r=4 source; the crouch changes no car or road.)
- His card: every load checked for the fault box and console errors. One real fault found and fixed: r=1 threw
  "Cannot read properties of undefined (reading 'beastlimb')" (my module read LIFE before SceneryBase made it; now made at
  show setup). r=2, r=3, r=4 loaded clean; no fault during any strip.
- NOT verified: Firefox (gl_InstanceID needs WebGL2, which three.js requires anyway); frame cost by `prof` (draws +1); his
  eyes; the sound (unchanged); the shake crouch on his card; the lying breath in a strip (only in the numbers: rim 13.4 +/-
  0.35, head 1.3 units out and in, 4.8 s).

## My judgement as he would judge it
- It now has a body that can move as a tortoise: legs with shoulder, elbow, wrist; feet that stay put; a gait in diagonal
  pairs; a front-first rise; weight shifted off a lifted foot; real stamps; a rear from a real display; a two-jaw gape and a
  snap; a passive tail; breathing while it lies. Close up and from the rock these read.
- From the road at racing distance (250-300 m) most of the leg work is hidden by its own rim and the rock's edge, and it is
  a hill 120 m long: what a driver sees move is the shell (rise, tilt, shake, rear), the neck and head following the car, the
  jaw and the breath. He may still find it slow and heavy-looking from the road; that is the size of the thing. If he wants
  more from the road, the levers are: more rise (eight units, his settled stance), steps that bring it toward the road (it
  turns but does not walk), a bigger rear. Not done: each changes what he settled.
- Below the bar, not mine: the eggs, its rock, the sound are unchanged; the forearm spikes and the elbow round can merge
  with the shell's spikes into one spiky mass in a close still.

## Text for docs/shared/animals.md (Obsidian Deeps entry), ready to paste
- THE CINDERBACK (...props `tortshell`, `tortleg` (forearm), `tortfoot`, `torthead`, `tortjaw`, `tortneck` (neck, tail and
  the four upper legs); scenery `_titan`; posed by `world/cinderback-rig.js` for the show, state `st.ti`). REBUILT 16
  December from footage stepped frame by frame (Commons: "Common snapping turtle in Iowa.webm" 10-13 s, "African Spurred
  Tortoises (Geochelone sulcata).webm" 18.6-20.8 s, "Monster tortoise of galapagos video.webm" 3.4-7.2 s, "20150821 Aldabra
  giant tortoises mating in Tierpark Hellabrunn.webm", "Macrochelys temminckii baiting.webm"): each leg shoulder, elbow and
  wrist solved each frame to a foot planted on its rock; steps in diagonal pairs when a foot is out of place (rising,
  turning up to 13 degrees to face the car, bracing for the rear, lying down); rises front first; weight off a lifted foot;
  stamps with a forefoot from a bent wrist; rears as a Galapagos tortoise does in a height contest, neck up and mouth wide,
  the skull tipping up as the jaw drops, and snaps shut; head turns at most 0.8 rad on its neck; tail swung by the body;
  lying, it breathes with forelegs and head. Seen in motion by the assistant on his card (strips in
  issues/stills/a5-cinderback/). Not yet judged by him.

## Text for docs/circuits/deeps-cinderback.md
- "How it is built": add: LEGS: three parts each: upper arm (a `tortneck` joint, instances 11-14), forearm (`tortleg`, wrist
  3.2 and elbow 15.6 over the sole), foot (`tortfoot`); two-bone IK from the shoulder (body-local (+-23, 8.5, +-26)) to the
  planted foot; homes lying (39, 36)/(37, -35), standing (34, 34)/(33, -32), braced (31, 30)/(33, -31). THE RIG is
  `world/cinderback-rig.js` (`poseTitan`), outside `shows/` because every file there is a show. Instanced parts use
  `beastlimb` (the pattern fixed per instance: `beast` placed it by position, so it slid over moving parts). The show's
  stamp effects are passed in as `onStamp`. `globalThis.__titanW` is the show's W, for review tools. Draws 11.
- "Settled by the owner / THE SHOW": unchanged in sequence; add that it rears up on straightened legs (front +5.5 units),
  stamps with its forefeet once the roar is done, and lies down hind first.
- "Traps": add: Game.js resets `scenery.watchCars` every frame (a harness that sets it is ignored); W.vz after posing is the
  tail's last joint (the breath once went along it); LIFE is not yet made when a module beside SceneryBase is read.
- "Not verified": replace "never seen in motion" with: seen in motion by the assistant (strips, 16 Dec); not by him.
