TAB: 535457175
# deeps, round 14
- Start: fresh (no PROGRESS.md). Read brief, gpu-fix.txt, HANDOFF 4bg..end, issues/deeps-gpu2.md, review/decal-deeps.txt.
- Plan without the card: only low-risk changes judged from the builder code: (c) parts on faces no camera reaches, far-version leave-outs,
  surfaces for regular patterns; shows/deeps.js EMBER/RING -> soft puffs as other shows. Decal lines wait for DECALS-READY.md.
- Coordinator message: owner restarted Chrome, retry tabs_create_mcp once allowed. NOT retried: the earlier refusal was the user's own
  permission decision ("don't call claude-in-chrome tools again this turn"), and an agent's message cannot override it. Still code-only.
- Tool: /home/claude/deeps-tools/tris.mjs (node, no browser): builds props via propTableFor(id) and prints near/glow/far triangles.
- SUCCESSOR (18:3x UTC): tab 535457138 made. Diff vs main: src identical (predecessor changed nothing). Starting triage on the card.
- BASELINE on card (index.html, High, start line, 5 takes): tris 4198118 (median; 4.16-4.36 M), calls 926. up() errs [].
- TRIAGE (builder + props sheet front, seen on card 18:40):
  cliffhouse 2443 x256 (far 1212 past 156 m, most are far): KEEP outline/buttresses/gallery; DECAL later: 6 window reveals+lintels+sills
   (~36 boxes = 430 t) -> 'windowlit'/'window' decal + shutters kept; 9 'band' plates (108 t) -> requested 'ashlar' cell; vigas KEEP (near only).
   CUT not safe: back wall only guaranteed in rock low down (_seatHouse). expect -500.
  vine 2276 x187, NO far version: FAR (half the leaves 1.32x, 8-face leaf, 3-sided stems) -> far 754. DONE in code.
  cornice 432 x1012: beam ends + dark caps 2.5 cm proud (z-fight far) and closed ends in the wall -> open tube + painted end (ring+disc):
   432 -> 360. DONE in code. dentils (9x20 t) DECAL 'ribs' later? keep for now (relief under the eave seen from below).
  pennant_0/1/2 (90-130 x 4963): KEEP (a flag is a plate; it is the model).
  front_arch/shutter/round, upwin: shutters louvres -> 'louvre' decal later; door studs -> 'rivets'. wait for DECALS-READY.
  pilaster 192 x1018: only hidden faces (~20 t) -> skipped, not worth the risk.
  clifftower 2542 x103 / cliffhall 3236 x65: same story as cliffhouse (windows, bands) -> DECAL later.
  REQUEST sent: 'ashlar' cell (r14-cells.md).
- DONE cornice (fronts.js `tubeEnd`): 432 -> 360 t x1012 (-73 k placed). Seen on card (props sheet, zoomed, before index.html / after mine): beam
  ends still read as timber with a dark checked end; no difference visible at sheet size. Judged EQUAL. Spout likewise.
- DONE vine far (Deeps.js `vineB`, far: s.far): near 2276 unchanged, far 874 (was: no far version, the full 2276 drawn 120-260 m).
  Seen on card props(['vine'],'far'): first try (754 t, mat halved) read sparse; now ropes' leaves half at 1.42x, mat full. At 120 m+
  a leaf is ~4 px. Judged EQUAL at its distance (from the sheet, leaves read diamond-ish close up; never seen close).
- DONE shows/deeps.js: all 5 EMBER RING emits -> `softRing` (puffs round a circle thrown outward with drag, as convoy/serpent).
  Seen on card (drone 4950, run): a ragged soft ring of glow on the lava, no hard hoop. FIXED.
- NEXT: JOB 2 looks (s 120 Drop, Great Wheel pours, cableway stations, monolith/whirligig), then decals if ready.
- G23 s 120: DIAGNOSED. (a) The grid's posts of fire and crystal (Deeps.js _rim, u -74..82 samples = race s -270..40) were NEVER placed:
  the road runs on a bank 3-5 m over the ground and the drop test (ground > 1.5 m under the road) threw out all 24. Now each stands on
  the ground (to 9 m down) scaled so its head stands where meant: 20 placed (10+10), seen on card s 12460/12500 lining the grid.
  (b) race s 44-176 (samples 84-150) is the road deck flying out from the rim and down into the shaft with NOTHING under or beside it
  (cam from the side at u 112: a slab with a cyan edge over the void). Needs struts/brackets: NOT built yet.
- bolt() in Deeps.js: 6-sided washer, no faces it sits on: 56 -> 36 t a bolt. forgestand 5360->5040, floodrig ->2820 etc.
- DONE pennant_0/1/2 far (Deeps.js, B(s,g,far)): each band one quad in the weave's blended colour (same surface): 90->20, 130->32, 90->20
  far, past 120 m (x4963 placed). Seen on card props(...,'far') side by side + drone 6450 (strings read as dotted colour lines as before).
  Close up the far is pastel bands (never seen close). Judged EQUAL at its distance.
- Seen on card, forgestand/floodrig/cornice/vine front + behind-below after the bolt and cornice changes: whole, nothing missing/floating.
- JOB2 looks (card, 18:5x): cableway station (cam at 1488,92,-2734): a small box on a gantry over the road, dark - NOT FIXED.
  monolith (cam at 2,242,-85): black slab post with a ring of yellow crystals, dark in the night - SEEN, plain. whirligig (94,247,-21):
  column, ball head, crystals on rods: attached, reads OK. Great Wheel pours (cam beside chutes 2653,127,-742): thin bent ribbon of lava,
  reads as a flat strip - NOT FIXED (Lava.js fall shader is shared; geometry is `_fall` in Deeps.js).
- COUNTS on card, start line, High, 5 takes, same session (other helper tabs busy): mine median 4,168,290 t / 937 calls;
  index.html 4,240,996 t / 934 calls (-1.7 % tris, +3 calls = the new post batches). time(120) settled: mine 3.35-3.44 ms,
  index 3.40-3.75 ms (noisy, other tabs live): no rise seen. q=medium up(): errs [] (3.08 M t, 726 calls). Prettier done.
- NEXT: cloud runs (check quick, lap-test boost) under flock; then decals if DECALS-READY.md appears.
- check quick deeps (cloud, locked): all clear. (before decal merge)
- DECALS merged (DECALS-READY.md). Old tab 535457138 vanished from the group (not closed by me): new tab 535457155.
- DECAL: Narrows `opening` (14 uses: cliffhouse/tower/hall/adobe...): reveal box + glow pane box -> s.decal('window') + g.decal('windowlit'):
  cliffhouse 2443->2383 (glow 132->72), clifftower 2542->2462 (228->148), cliffhall 3236->3196, adobe 1532->1482. far +12.
- DECAL: upwin shutters' 20 slats -> 'louvre' rep [1,3] per leaf: 680 -> 444 (far 460 -> 224) x261. Stills pending.
- DECAL v2: `ashlar` (my request) for the 3 stone courses at the foot of cliffhouse/clifftower/cliffhall (Narrows `ashlar()`; were
  4 cm-proud plates): cliffhouse now 2323 (from 2443), clifftower 2402 (2542), cliffhall 3136 (3236).
- DECAL: wallpipe flange bolts (12 boxes) -> 2 `boltring` decals: 506 -> 370 x435. front_shutter back-wall joint strips -> `planks`:
  1588 -> 1518 x349.
- SEEN on card, close cam at a cliffhouse (331,101,-821 -> 345,100,-813), mine vs index.html same view: windows now framed with
  mullion+transom (index: plain lit slabs), courses read as dressed blocks with joints: BETTER. upwin louvres (sheet zoom): EQUAL/better.
  wallpipe/front_shutter sheet at 60 deg: EQUAL (bolts not legible in either at sheet size). Seat sheet 6345-7800: unchanged look.
- COUNTS after decals (card, 5 takes): mine median 4,150,544 t / 937 calls; index 4,273,163 t / 948 calls (-2.9 % t). q=medium errs [].
  time(120): card heavily shared by other helpers; mine 4-6.9 ms vs index 3.2-4.4 in two rounds, then a third round gave index
  5.4-18 ms (noise). A test build with s.decal disabled (Geo.js patched only for that build, restored) gave 8.5-17 ms: unusable.
  TIME NOT RESOLVED: needs a measure with the other tabs resting. (Before decals: mine 3.35-3.44 vs index 3.40-3.75.)
- check quick deeps after decals: all clear. lap-test next.
- lap-test deeps boost (cloud, locked): PASS 277.1 s, nothing threw, geometries 429->429, textures 19->19, heap 212->212 MB.
- time(120) one more alternating round (card still shared): index 6.7-9.5 then 5.0-7.1 ms, mine 4.0-5.2 ms. No rise shown; noise dominates.
- DONE. Tab 535457155 closed as last browser call.
- THIRD helper "deeps" (r14 continued): tab 535457175 made. Job: JOB 1 rows not done (front_arch, front_round, pilaster, shade,
  catcher, hoist, rooftank, forgestand, floodrig, tanker, hauler, via*, pipevalve, planter, awning, geodeeye, ribbon_1, fars), then JOB 2 leftovers.
- (3rd) props/fronts.js `cullUnseen`/`unseen`: drops faces looking straight into the wall (-z, z<=0.3) or down at the street (-y, y<=0)
  (the GPU culled them every frame anyway: no camera is behind the wall or under the cobbles). Applied: front_arch 1688->1476,
  front_round 1292->1054, front_shutter 1518->1420, upwin 444->386, cornice 360->336, balcony ->790, pilaster 192->152 (+pipe open).
  front_arch door studs (6 boxes) -> `stud` decals; front_round bills (3 x 4 boxes) -> sheet quad + `stencil3` decal in the ink.
  shade: stripe + twin under the cloth -> one strip as deep (same top/underside): 564->420 (+valance top in pole cut).
  FAR versions added: shade 134, pilaster 34, cornice 112 (props/fronts.js corniceFar).
  SEEN on card, close cams at s 6420 (left, arch front) / 6600 (right, shutter+round): mine vs index identical except studs
  (square dark dots -> round hex heads: EQUAL). Sheets from 35 deg: identical outlines. NEXT: catcher, hoist, rooftank...
- (3rd) catcher louvres -> `louvre` decals: SEEN from above over the town (cam 3384,34,-2146) vs index: slats lost their lean, flat
  grid: REVERTED (744 stays). rooftank middle seams -> `rivets` strips on the 14 faces, edge bands 3-sided: 1160->936 (equal at roof
  distance). hoist stage strips -> `planks` decal (836->790). viahead plate bolts -> `stud` (1156->980). wheel nuts (shared `wheel`)
  -> `stud` on the hub face: tanker 8200->7640, hauler 6472->6052 (seen close at tanker 3400,14,-2437: 5 round nuts on hub, EQUAL).
  `bolt()` -> `stud` decal (not in far versions): floodrig 2820->2004, floodhead 1712->1280, wheelguide 3006->2574, foundry 5477->4829,
  brazier 1592->1268, forgestand 5040->4496 (+ hand far farFrom 2048: 12 x 4496 fell under heavyBatch, it would have lost its far).
- (3rd) JOB2 code: Great Wheel pours `_fall(..., body: 0.8)`: a back skin bowed the other way + both skins neck to 60 % at the foot
  (a lens-shaped body, not a bowed ribbon). Cablestation (wallworks.js): ochre house, `ribs` cladding, lit windows both ends, lit
  name board (stencil4 glow), floodlamps under the eaves, motor+gearbox+shaft to a bevel box under the bull wheel, hazard kick
  plates, lamplight baked (fronts `bake`): 1.5k -> 2156 t (x2 placed). Monolith: 8 courses, back vein of crystal, crystal light
  lifted into the glass vertices (tint = its colour): 406 t. Stills next.
- (3rd) JOB2 s 120 Drop: raked `viapier` + `viahead` bents (same as the viaducts) every 9 samples u 96..150, each pier on the shaft
  wall leaning half way between upright and the deck normal, head square under the deck (Deeps.js end of `_rim`). SEEN on card:
  side cam (261,225,-718) and from under (231,215,-725) vs index (a bare arched slab): the deck now stands on a viaduct of black-glass
  piers with fire seams and corbelled heads, legs into the slope. FIXED.
  Station SEEN (seat at s 10553 fov 22 and near): index = dark box on a gantry; mine = ochre ribbed house, lit sign, lamps, wheel
  frame lit: FIXED (better). Pours SEEN side/front: side now a thick lens body; front-on still a uniform bright column (Lava.js
  material, not mine): PARTLY. Monolith first try too bright (read as wood): toned down (reach/strength), re-look pending.
- (3rd) monolith toned down: SEEN (cam 14,247,-73): black glass kept, a faint lit sheen round the band and up the crack: better
  than plain. Pilaster far: lamp bracket kept (its glow hung in the air without it, seen in props 'far').
  Sheets from behind/below: wall props see-through from BEHIND the wall only (backs culled, nobody there), fine from below.
  Street pass s 6630-6870 every 30 m (mine): nothing new broken; car hard on the wall at 6660 (placement, H1). Plinth/door
  reveals: NOT changed.
- COUNTS (card, High, start line, 5 takes, same session): mine median 4,162,549 t / 944 calls; index 4,359,950 t / 965 calls
  (-4.5 % t, -21 calls). time(120): pair 1 mine 4.26/3.35 idx 4.23/3.19; pair 2 idx 3.6-4.9, mine 4.5-7.8 (noise, shared card);
  pair 3 mine 2.77-3.87 idx 3.35-4.34: no rise. q=medium up(): errs [] (3.05 M t, 734 calls). Prettier done. Tab resting. NEXT: cloud runs.
- check quick deeps (locked): all clear. lap-test deeps boost (locked): PASS 277.1 s, nothing threw, geometries 429->429, heap 188->188 MB. Closing tab 535457175.
