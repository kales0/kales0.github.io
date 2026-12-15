# Unfinished: the Deeps' pipes, awnings and poles (helper d4, stopped by the usage limit on 15 December)

The work: `agents/wip/d4/` in his folder, and `/home/claude/w-d4` in the cloud workspace while it lasts (diff against
`/home/claude/base-0615/src`). Files: `src/world/props/wallworks.js` (rewritten), `src/world/scenery/Deeps.js`,
`src/world/scenery/Narrows.js`, new `tools/pole-audit.mjs`. It builds. No report was written; this note is the coordinator's
reading of the diff and the helper's stills (`issues/stills/d4/`).

## What is in it, and how far each part got
1. POLES IN THE ROAD (his "just random poles in the middle of the road here wtf", 6728 m): DONE AND LOOKED AT ON HIS CARD.
   Cause: the market's lines of cloth were never strung (`_stringLine` refuses a line over road), but their 32 masts were put
   down first and stood holding nothing; at about 350 m into the market street D runs into B and two masts stood in the open
   street. The masts and the calls are removed (`mast` prop gone). Windsocks' guy plates are kept off the road. A new audit,
   `node tools/pole-audit.mjs deeps`, lists every pole-like thing near a road; after: none in the road
   (`issues/stills/d4/C-pole-audit-after.txt`, still `C-after-card-his-camera-3394_29_-2082.jpg`).
2. AWNINGS (his "placed like shit, clipped into columns here and curtains here"): DONE AND LOOKED AT, BUT AGAINST THE OLD HALL.
   Each house now says where its awnings hang (`AWNING_BAYS` in `Narrows.js`), and each awning is kept only if its whole sweep is
   clear: 213 placed, 0 clipping (`B-awning-audit-after.txt`). THE CLIFF HALL AND TOWER WERE REBUILT THE SAME DAY (d5, merged):
   the bays for `cliffhall` and `clifftower` were measured on the OLD models and must be measured again on the new ones before
   this part is merged. `cliffhouse` is unchanged and its bays hold.
3. THE STEAM MAINS (his "there pipes are much too small ... they could be way larger and more important looking, given real
   space .. also they are clipping into the rock and poorly placed"): CODED, NOT LOOKED AT. `wallworks.js` builds ten parts (main,
   clamp, arm, corbel, valve, loop, end, pump house, single, tee) with far versions; `_mains` in `Deeps.js` runs them along the
   rock in straight 24 m spans tested against the rock. Only BEFORE stills exist (`A-before-*`). Next: stills from his camera
   near 7168 m and along a run, the bury and float audits on the mains, and a triangle and draw count against before.

## To finish it
- Merge parts 1 and 3 by hand into the main tree (`Deeps.js`, `wallworks.js`, the tool); `Narrows.js` conflicts with the new hall
  in three places.
- Measure `AWNING_BAYS` for the new `cliffhall` and `clifftower`, rerun the awning check, and look.
- Look at the mains on his card; count; `check quick deeps`; `lap-test deeps boost`.
