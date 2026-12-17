# B2: the wyrm's wing given an elbow (helper b2, Frostbite)

Working copy /home/claude/w-wing, against /home/claude/base-1217a/src. My tab on his Chrome: 535457933 (parked on idle.html).

## 1. The cause
- The wing model (`Frostbite.js` `wyrmwing`) had ONE straight rod from the root to the wrist, and the fold (`Wyrms.js` FOLD)
  had only two joints: the shoulder (the wing's group) and the wrist (the hand). So the only way to shrink the span on the
  upstroke was to raise the whole straight arm and drop the hand 115 degrees at the wrist: from behind, arms straight up and
  hands straight down, a square frame (A8's own note; still `before-wyrm0-behind-side-front-beat-0.46s.png`, 66.05-66.97).
- Shared code? NO. The wing model and its fold are Frostbite's own: `wyrmwing` is defined in `scenery/Frostbite.js` and used only
  by `world/Wyrms.js` (grep: nothing else names `wyrmwing`, `wyrmSetup` or Wyrms.js). `props/flyers.js` (Rapids' macaws and
  dragonflies) has no wyrm part and is untouched.

## 2. What changed
- `src/world/scenery/Frostbite.js` `wyrmwing` (model): the arm is now a humerus (root to elbow) and a forearm (elbow to wrist)
  with an ELBOW knuckle between them, set a little back of the old straight line (model [6.5, 1.3, -1.6] before the 1.5 scale)
  as a bat's elbow is when the wing is spread; the root, wrist, fingers, skin colours and size are as they were. The arm's skin
  (one triangle root-wrist-body) is four triangles round a point behind the elbow, so it can slacken and fold; its edge from the
  wrist to the body is left whole (no T-junction with the hand's skin beside it). The arm's vein is split at the elbow.
- `src/world/Wyrms.js`:
  * FOLD (wing vertex shader): after the hand is folded at the wrist, the forearm and all it carries turn about the elbow:
    `uWyE.x` swings it forward in the wing's plane (the wrist drawn in toward the body), `uWyE.y` bends it down/up at the elbow;
    a new `uWyE.z` turns the hand down about the forearm's length (what makes a hand folded back along the forearm hang; the old
    flex about the body's length only tips an open hand). The skin follows by a weight (`aWy.w`, now 4 floats a vertex): 1 for
    the forearm, wrist and hand, 0 for the upper arm and the body's edge, the elbow knuckle split across the bend, the skin by its
    nearness to each (worked out once from the model in `wingJoints`; the arm's skin is never counted as the hand's).
  * THE WINGBEAT keys: three channels more (elbow flex EF, elbow bend EB, hand turn HR). The downstroke is as A8 had it (elbow
    straight). TURN: the elbow starts to bend, the wrist rises ahead, the hand turns down. TUCK: upper arm raised 0.85, elbow
    bent 1.0 rad (the wrist drawn in and forward), forearm drooping 0.2 from the upper arm, hand down 1.9 and turned 0.45, fan
    shut 0.9. UNFOLD: the wrists lead up and out with the elbow still part bent, the hands flicking open. The hand's tuck angles
    were SOLVED (a grid search, `/home/claude/scr-b2/solve.mjs`) so the fingers hang down, a little out and back, given the arm.
  * GLIDE: the elbow trims in and out a little (0.03 rad, slow), as a soaring bird adjusts its span.
  * Program cache key `wyrm2:` -> `wyrm3:`.
- Not changed: the wyrms' design, size, colours, flight paths, bouts, banks, body wave (all settled).

## 3. Reference and stills (issues/stills/b2-wyrm-elbow/; all on his card, his Chrome, agents/builds/w-wing.html, world time frozen and stepped, camera in the wyrm's own frame)
- Reference used, stepped frame by frame (A8's sheets in /home/claude/solstice-rush/issues/stills/a8-wings/):
  ref-greyheaded-flyingfox-MbhFKcqNFUU-behind-96.8-98.73s.jpg (97.53-97.67: the "M", elbows and wrists high, two dark triangles
  of skin, hands hanging), ...-front-75.0-76.93s.jpg (75.40-75.53, 76.53-76.67: the compact tuck from in front, wrists at the
  shoulders, hands hanging inside a third of the span), ref-flyingfox-PYqkwb7T_vk-upstroke-44.1-45.55s.jpg (side/below: the
  inverted V over the back, the hand hanging back and down; the wrists leading the unfold).
- BEFORE (r=1, the base): before-wyrm0-behind-side-front-beat-0.46s.png (66.05-66.97 the square tuck from behind),
  before-wyrm0-belowside-below-beat-0.46s.png, before-wyrm0-from-road-beat-0.46s.png (fixed camera 3 m over the road).
- AFTER (r=2/r=3, final): the same cameras and times: after-wyrm0-behind-side-front-beat-0.46s.png (66.05-66.97: from behind the
  bat's "M" of two triangles with the hands hanging outside; from in front the compact tuck of 76.53; from the side the
  inverted V with the hand hanging back), after-wyrm0-belowside-below-road-beat-0.46s.png (below: the span in the tuck about
  half the glide's, the hands hanging), after-wyrm0-behind-side-upstroke-0.17s.png (the upstroke every 0.17 s: no pops, tuck
  held ~0.85 s, about 18% of the beat; the bats ~22%), after-wyrm1-behind-belowside-front-beat-0.5s.png (the smaller wyrm).
- diagram-wing-joints-before-after.png: the wing's joints worked from the code (before/after, from behind, above and the side,
  u 0-0.86): red the arm, yellow the elbow, orange the fingers.

## 4. Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick frostbite`: all clear, 1 circuit (0.5 min).
- His card, final build (r=3): loaded, `__review.up()` no errors, no fault box after every still (my strip helper counts it:
  0), console errors on reload: none. The wing renders folded as drawn, so the shader compiled in Chrome.
- Cost: DRAWS UNCHANGED (each wyrm still 4 meshes: body, lights, two wings; checked in the page). Triangles: +87 a wing (a
  second rod 12, the elbow knuckle 48, three more skin triangles, two more vein boxes 24): 564 a wing now, +348 for both
  wyrms. Vertex shader: two 2D rotations and a mix more per wing vertex. Memory: one float more a wing vertex. Script: three
  channels more in the 6-key spline per wyrm per frame. Not timed with `__review.prof` (no switch for it; nothing here a draw).
- NOT verified: Firefox (no pow, no normalize, no division in the new shader code); his eyes at full frame rate (judged from
  stepped strips at 0.17-0.5 s); every chase-camera angle (judged from behind, in front, the side, below, below-side and
  the road).

## 5. Below the bar, not mine
- The wing's bones are square boxes (`rod`), visible as such up close (the free camera at under 100 m).
- Pale veil frames now and then near the wyrm (below 65.13 in the after sheet), as A8 noted; not traced.
- The arm's skin panels are flat-shaded each (as the one triangle was); in the tuck the triangle from the wrist to the body
  shows faint creases between them.

## 6. Text for docs/shared/animals.md (ready to paste, under THE WYRMS OVER STORMCROWN)
- The wing has an ELBOW (17 December, b2, `issues/reports/b2-wyrm-elbow.md`): `wyrmwing` is a humerus and a forearm with a
  knuckle between, and FOLD in `Wyrms.js` turns the forearm and hand about the elbow (forward in the wing's plane, and down),
  besides the shoulder and the wrist; the arm's skin follows by its nearness (`aWy.w`). The upstroke draws the wrists in and
  up at the elbows and hangs the hands outside them, as the flying foxes do (MbhFKcqNFUU 97.53-97.67 from behind, 75.40 and
  76.53 from in front): from behind the tucked wings are the bats' "M" of two triangles, not the square frame of arms straight
  up and hands straight down it was. Same draws (4 a wyrm), +87 triangles a wing. Not yet judged by him.
