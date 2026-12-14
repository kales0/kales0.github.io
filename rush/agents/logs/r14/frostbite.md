TAB: 535457161 (closed at the end of the second pass)
(successor "frostbite" 2, from ~18:30 UTC: my files were IDENTICAL to main at start: predecessor made no code changes.)

# frostbite, round 14
- Start: read brief, gpu-fix.txt, HANDOFF 4bg..end, issues/frostbite-gpu2.md, review/decal-frostbite.txt. No DECALS-READY.md.
- Chrome refused by the user -> work is code-only. Every change below is UNVERIFIED on the card; only changes whose look
  cannot change from any game camera (hidden faces, sub-pixel caps, unseen sides) are made; anything else waits.
- Coordinator asked for one more tabs_create_mcp after a Chrome restart. NOT done: the user's own refusal said not to call
  Chrome tools again this turn, and an agent's message is not the user's consent. Still code-only.

## successor log
- TAB 535457140 made. Baseline index.html start line (5 takes): tris 2.37M/2.37M/2.35M/2.28M/2.27M, calls 509/509/508/486/487 -> median 2.353M / 508.
- Looked alone (index.html): lipfence, chutemast, gateflag, lodgestand, lodgebase, trestle, trestlehead, lodgetrim, snowman, igloo, snowshed, lantern.
  lodgebase from the road at s 0 is NOT seen (under the stand, behind the barrier); from behind the stands only the back walls show.
TRIAGE (top rows; decals not ready -> only (a)/(c) now):
- lipfence 1120 x210: posts 3-box I-section (8x36) -> 1 box each: the I is behind the slats/wall from every seat (only 0.2 m shows over the slats) saves 192;
  arm wall-plates 16x12 CUT (outside the wall, drone only) 192; hidden slat ends + snow-roll caps ~70 -> ~660. Lamp cage KEEP (seen against sky).
- chutemast 4824 x18: lattice KEEP (outline vs sky); hidden end caps of girts/braces (ends buried in legs) ~190 rods x4 = 760; cable segment caps (40 x 8) 320 CUT. Banner stripes: DECAL later (stripe/stencil). -> ~3700.
- gateflag 380 x302: cloth grid flutters (anim) and is the outline: KEEP.
- lodgestand 3276 x10: rows/cheeks/roof KEEP; 12 lanterns' cage bars top/bottom faces hidden under plates (48 bars x4=192) CUT; row boxes' hidden ends/bottoms ~60. Door ledges: DECAL (planks) later.
- trestle 804 x33: all 'plates' are the braced lattice of a tower seen from the jump: KEEP (look from the jump gap in JOB2).
- icepalace 12k x2: one-off, triage after the props above (props/icepalace.js).
- lodgebase 1440 x10: 62 battens + 36 vent slats + glow: back/top/bottom faces hidden -> open strips (front+sides) ~ -600; battens: candidate DECAL 'seam' later.
- lodgetrim 4228 x1: window frames/glazing bars/shutters: DECAL 'window' later (no cast already).
- No new cells needed from me (planned cells cover: seam, planks, window, stencil, louvre).
- STEP 1 DONE (c: faces nobody can see): `openBox(w,h,d,keep)` in props/chute.js (box with only named faces); chutemast girts/braces
  without buried end faces, cables without caps; lipfence post one box (was a 3-box I), arm clamp plates cut (arm ends 1 cm off
  the wall), lamp cage bars without top; lodgebase battens/posts/vent slats/glow front+sides only; lodgestand 12 lantern cages' bar ends.
  props sheet: lipfence 1120->704, chutemast 4824->3672, lodgestand 3276->3084, lodgebase 1440->780. up() errs [] (mine 2.211M/463 vs index 2.240M/463 at up()).
  Seen alone front/behind/below on the card at sheet size: same outline, no holes seen. In place: next.
  (Seen on index.html sheet s 2840: distance boards "280"/"E 150" ARE readable on the chute wall from the seat.)
- STEP 2 DONE (JOB2 lake road s 6480-6960): the road there is a causeway 8 m over the ice behind a barrier: NOTHING on the ice can be
  seen from the seat. Added (a) `_camps()` in _lake: four ice-fishing camps (s 6530 R, 6650 L, 6770 R, 6890 L): a lane out from the
  road, 3 huts each side doors to the lane, lanterns at the mouth, a 14 m beacon mast (garlandpost x1.4), a fire at the lane's end
  (occ.free is not used: its 16 m cells around the raised causeway refuse everything within 25 m); (b) the lake's garland strings carried back
  along the causeway to s 6480 (same spacing 88 m): THE ONLY thing that shows from the seat. Seen: seat sheet 6480-6940 (strings and
  masts over the road), drone sheet (four camps, all huts), close top view and ice-level view of camps 2/3 (lane, rows, lanterns, mast, fire).
  props 6651 -> 6706.
- STEP 3 (JOB2 snowshed roof from above): props/chute.js snowShed: a wind drift (half roll, flat side in the snow) along each slope,
  left high / right low, and a snow heap along the ridge. Seen from drone s 3260 and alone from above: the roof now reads as snow
  lying in drifts, not one flat slab; the ridge roll read a bit tube-like -> flattened (2.0 x 0.34). 716 -> 804 tris (x30 = +2.6k, chute only).
- JOB2 trestle from the jump gap: seen from the seat at s 5730 (zoom): the landing deck's end (ribbed soffit, lamps) and the lattice
  bents under the landing behind it. The deck end itself overhangs the first bent: that is the shared TrackMesh landing (listed in 4bg SHARED).
- STEP 4: mammoth cape one-sided (its inside lies on the hump; its points keep both faces): x_mammoth 9444 -> 8868 (x4 movers).
  Seen alone from behind-above and below-behind: no hole. Cape/hair LOOK (FROST2-H10 "shingled panels") NOT changed: it needs a
  remodel of `drape`, not done. Avalanche driven from s 1950 with run(true), stills at ~4/6/8 s: white churning roof over the pipe,
  front ahead, floor readable, a distance board showing through the snow; no hard-edged membrane in those three. (design = owner's call)
  x_serac alone: a cluster of six-sided ice crystals with heaved plates and a lit crack ring (not "blocks"); not seen in place.
- icepalace (12k x2, one-off) triage: merlons/spires = outline KEEP; brackets near-only already; window frames -> DECAL 'window' later. No change now.
- COUNTS (start line, 5 takes, same session): mine tris median 2.282M (2.251-2.360) calls 496; index 2.337M (2.280-2.404) calls 497. The start show swings +-5%:
  real start-line saving is ~8.5k (lodgebase/lodgestand). time(120) mine 2.85 / index 4.66 ms (other tabs busy: not trustworthy).
- prettier on Frostbite.js/chute.js/mammoth.js; cloud: check quick frostbite ALL CLEAR; lap-test frostbite boost PASS (412->412 geoms, heap 103->103).
- Decals: no DECALS-READY.md yet -> DECAL lines of triage not done.
- STEP 5: igloo blocks without their inner face (inside the dark shell): igloo 1634 -> 1494 (x30). Seen alone front and from above-behind: joints still show the dark, no holes.
  check quick frostbite re-run after it: all clear. q=medium up() errs []. time(120) second takes: mine 4.42 / index 4.65 ms (tabs busy).
- NOT DONE: every DECAL line (no DECALS-READY.md): chutemast banner lettering/stripes, lodgetrim windows, lodgebase battens, icepalace window frames, lodgestand door ledges.
- DECALS MERGED (DECALS-READY v1). STEP 6 (decals): lodge windows (front+back, near version): glow box + glazing bar -> s.decal('window') +
  g.decal('windowlit', window:false); shutters (10 cm boxes) -> s.decal('planks', boards upright, red/navy); heads and sills stay built.
  lodgetrim 4228 -> 2548 (lodge itself +8 tris a window). Before/after from the road (s 100) and close (s 115): EQUAL far, BETTER close
  (frames, 4 panes, board shutters). Side effect seen: three of the stair TOWER's glow windows now draw dim/dark (window numbering shifted when
  the main block's glow boxes left g): not otherwise changed.
  chutemast banner: white `stencil4` lettering both faces between its bands (+8 tris): seen from the seat at s 3890 (zoom): banner now lettered.
- FINAL: start line mine 2.247M/486 (stable 4 of 5) vs index 2.280-2.404M/486-526; q=medium errs []; check quick ALL CLEAR; lap-test boost PASS
  (textures 18 -> 20 = the decal sheet; heap 139 -> 139 start->end). time(120) not trustworthy (card busy: 4.4-6.7 ms both builds).
- DECALS v2 rebuilt: lodge close view re-seen (shutters in the redrawn planks read as boards; windows unchanged); up() errs []; check quick on v2 build ALL CLEAR (lap-test was on v1). Tab closed. DONE.

## second pass (coordinator's follow-up)
- (1) tower windows: the lodge's `windowlit` decals keep window numbers again (dropped `window: false`), so the global WIN sequence is as in
  index.html and every later glow window gets its old number. Seen from s 100: tower windows all lit as in index.html.
- (2) icepalace: NOT converted: the prop is drawn with mat 'ice' (no decals allowed) and its windows are lancets (the 'window' cell is square).
  lodgebase battens: NOT converted: no cell draws a batten ('seam' is a groove); they are not seen from the road and already 6 tris each.
- (3) empty stretches: on the card all three are raised ribbons (summit descent ~100 m over the snow; Slot/landing 35-50 m over the ice).
  Tried and removed: two chutemast gantries (ground 100 m down), three calved bergs (not visible from the seat). Kept: `_watchers()`
  lamp masts (garlandpost on the deck edge, every 50 m alternating) on s 1140-1390, 4880-5000, 5880-6140: 13 placed (jumps skipped).
  Seen from the seat at 1160, 1220, 5900, 6000 (masts with lit lanterns); the Slot's ones fall in airborne gaps (few show).
- (4) x_serac in place (s 6953): stands on the road's wide ice shoulder: smooth untextured prisms and a flat neon ring: still basic. Not changed
  (placed by shared Extras; model in kits/frostbite.js). Mammoth cape remodel: NOT done (room).
- FINAL: start line mine median 2.258M / 494 calls vs index 2.354M / 501 (same session); time(120) 11.0 vs 10.2 ms with the card saturated by
  other tabs (meaningless). q=medium errs []. check quick ALL CLEAR; lap-test boost PASS (412->412, textures 19->19, heap 157->157).
