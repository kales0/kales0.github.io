TAB: 535457195

# frostbite, round 15
- Start: read brief, gpu-fix, HANDOFF 4bh + dated entries, r14 log, DECALS-READY. Files identical to main. Tab made.
- Baseline: index.html load in my tab served an OLD cached game (no prof, 6651 props, 2.276M/486). Same-size file (3307306) = my build at start:
  start line 5 takes 1.878/1.880/1.831/1.812/1.810M, calls 529/542/512/500/501 -> median 1.831M / 512 (show swings).
- JOB1 mammoth cape: new `hide()` in props/mammoth.js (one shell cast over hump/back/skirt top, rows by arc length, hanks, streaks along fall,
  strand normals, locked hem with turned-under edge). x_mammoth 8868 -> 10540 tris (x4 movers). Seen in place (seat sheet 7300-7590, cams side/behind/above).
  Coordinator: new cells lancet/lancetlit/batten in my copy (rebuild done). Next: A/B pair with #oldcape (TEMP switch, remove after).
- JOB1 A/B on card (same 3 cams rel. to mammoth #2, side 3/4, behind-high, above): side BETTER (one mane, hem of locks, no shingles), behind EQUAL,
  above BETTER (streaked hide over hump to rump vs bare barrel). TEMP switch removed. Movers drawn near always (no far check needed).
- NOTE: a load right after commit can still serve the PREVIOUS build (seen: serac 378 vs 403). Always check a tri count after load.
- JOB2 x_serac rebuilt (kits/frostbite.js): 3 towers of stepped jittered tiers (sloped broken heads), snow caps with overhang, fallen slab,
  blocks, snow drift; mat 'ice' (lake ice: frost, cracks, translucent), deep blue at foot; glow ring REMOVED (no glow: -1 draw). 366 -> 403 tris x5.
  Seen in place s 6953 from 3 cams (road side, far side, above) + seat. BETTER than prisms+ring. Next: JOB3 Slot.
- JOB3: `_raised()` in Frostbite.js: on 1140-1390 / 4880-5000 / 5880-6140: strings of lanterns across (`_garland`) midway between the
  r14 lamp masts (11), ice spires (icespike_ns, 'dress' batch) scaled so tops rise 12-24 m over the deck, kept 5.8*sc+3 m off the edge,
  roadNear-checked (Slot's other route), pairs at the Slot (15 placed). Seen seat sheets 4870-5020, 5900-6000, 1200 + drone. Slot jump
  hump itself (4925-4975) still mostly sky ahead (no string allowed over bumps). Start line 1.819M/501 (=baseline).
- JOB5 try: every garland + garlandpost (lodge, lake, timberline, watchers, camps' masts) into ONE district 'strings' (were 5 batches;
  3 visible at start = garlandpost 6 + garland 4 draws). Measuring next.
- JOB5 measured from a FIXED camera on the grid (prof stable): r15 off 246 pic draws/936k; strings in lake 248/967k; crevasse 247/957k;
  all garlands merged ('strings') 244.5/974k; watchers+r15 strings into 'lodge' 244/956k. Shadows equal (49/66/83) in all.
  FOUND: r14's watchers batch 'crevasse/garlandpost' spans 5 km (r 1982 m) -> always in view, +2 draws at start. Chose 'lodge'. Temp switches removed.
- Coordinator added B2 (chalet far version red front wall) and B3 (snowshed spindly/not joined). Next: B2, B3, then JOB4 palace windows.
- B2 chalet: props sheet NEAR lacks the shutters because they live in `chalettrim` (drawn over near squares in game, not in the sheet).
  In game at ~57 m (cam at the chalet by s 792): brown timber wall, red door AND red shutters = the far version's colours. No change.
- B3 snowshed: alone it is ONE bay (girts/braces run 5 m, meant to meet the next bent's). In place (s 3185, cams outside, along, below):
  continuous girts, chevron braces landing on girts, trusses, snow roof: joined. Nothing unjoined found: no change.
- JOB4 icepalace windows as geometry (`lancet` in props/icepalace.js): two lit lights with pointed heads + lit lozenge roundel as ONE flat
  glow face (8 tris, was a 12-tri box), near: jambs, two arch halves, mullion + Y tracery in pale ice, wider sill. icepalace near
  10000 -> 19072 solid (glow 1972 -> 1540), far 5160 unchanged (+ glow 1540). x2. Seen close on the card: Gothic lancets; near/far sheet match.
  Next: FINISH (prettier, counts vs index.html, medium, cloud runs).
- FINAL counts (same session): start line 5 takes mine 1.847M median / 510 calls; index.html 1.831M / 512. Fixed grid cam prof: mine pic 243/943k,
  index 245/925k, shadows identical (42/66/83). time(120) (tabs live, NOT trustworthy): index 4.14, 4.10; mine 7.59(outlier), 4.34.
  High + Medium up() errs []. Prettier done. Tab resting. Next: cloud check quick + lap-test.
- Cloud: check quick frostbite ALL CLEAR; lap-test frostbite boost PASS (geoms 625->625, textures 19->19, heap 139->139). Closing tab. DONE.
