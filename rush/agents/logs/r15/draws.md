TAB: 535457214

# PROGRESS (helper "draws", round 15)

- Started: read brief, gpu-fix, HANDOFF 4bh, code of Scatter/PropDef/ShadowFar/SceneryBase/Prof/Remote. Tab made.
- Step 1 MEASURE: added `__review.drawsBy(n,{top})` (Prof.js): every renderBufferDirect sorted by pass and kind (near/far/glow/farglow/twin/trim of prop squares, crowd, scenery-other, world-other) with material/program switches and busiest objects.
  Solstice start (w-draws = main), draws/frame: sh0 36.5, sh1 74, sh2 126, pic 811 (world-other 236 [track Standard 100, track Basic 56], scenery-other 104, near 86, far 189, glow 175, farglow 22), post 13 = 1061. At s 6000: 37/55/115/881/13 = 1101.
  Cheapest hundred: prop squares holding 1-2 copies: boat 82 copies in 42 squares (34 draws), floatrock 43 in 34 (26), lamp 27 sq, buoy 13 sq (26), junk 16 sq (18): heavy-batch 500 m squares (and `cell`) far too fine for few copies.
- Step 2a COARSER SQUARES (Scatter.buildSteps, COARSE = 3*EXCHANGE tris a square on average; cells doubled up to 8 km; each copy keeps the lodAt its old square gave it (`pc.L`, `_swap`); not for `reach` props or squares with a size cut-off; Cinder's cave props skipped (`sc.coarseSkip` in SceneryBase). `#coarse=0` = old squares, `#coarse=1` = not for cast+far props.
  Solstice start: 1061 -> 879 (-17%), pic 811 -> 624; s 6000: 1101 -> 925 (-16%). Shadows +3 at start, at 6000 sh0 +5 sh1 +11 sh2 -10. Built squares 458 -> 252. Next: other circuits, triangles, stills.

## TABLE (step 1), main as published (= my build with #coarse=0), High, tod=noon, draws a frame by pass and kind (drawsBy(10))
"world-other" = road/track, sky, sea etc. (not my files); "multimat" = 41 draws on every circuit (multi-material meshes under Group<Group<Scene: the cars, not mine).
circuit@s      total  sh0/sh1/sh2   pic  | pic: near far glow farglow mover crowd land scn-other world | land in shadows
solstice@0     1054   33/72/128     807  | 85 188 173 22  51 27  7 19 195 | 10
solstice@6000  1129   41/65/108     902  | 95 224 197 27  48  9 10 19 232 | 7
frostbite@0     519   56/79/103     268  | 48 31 14 0     8 29 15  8  73 | 47
frostbite@8020  883   67/99/149     556  | 79 132 63 0   15 13 30 23 160 | 41
cinder@0        977   75/120/157    612  | 116 67 106 0  34 28 22 45 153 | 67
cinder@8760    1073   58/89/131     783  | 135 123 152 2 42 10 31 58 190 | 66
starfall@0      679   35/45/69      516  | 24 103 123 0  48 27  0 13 136 | 0
starfall@10090  744   27/39/74      591  | 25 126 149 0  66  9  0 13 161 | 0
rapids@0        626   58/77/107     370  | 36 101 21 1   26 28 17 36  63 | 60
rapids@1130    1130   49/74/125     867  | 64 304 68 2   80 10 35 83 179 | 77
wake@0          593   49/81/95      355  | 18 60 12 0    36 28 22 32 105 | 75
wake@1940       860   70/97/116     564  | 37 88 20 1    60 10 43 40 224 | 76
deeps@0         965   52/68/96      736  | 86 89 230 0    8 27 53 68 134 | 104
deeps@7830      920   36/60/99      712  | 78 123 169 0  70  9 53 42 127 | 98
dreadnought@0   458   27/43/51      325  | 14 44 36 0    19 27  6 41  97 | 14
dreadnought@5050 698  38/48/73      525  | 34 78 75 0    31  0 13 43 210 | 34
Cheapest to lose: (a) prop squares of 1-2 copies (heavy-batch squares too fine), (b) LAND tiles (~7000 tris each, 25-60 a circuit, drawn in pic and all 3 cascades: Deeps 157 draws), (c) MOVERS (each a Mesh + glow Mesh: 26-80 draws in pic).
- Step 2b LAND MERGE (SceneryBase `_mergeLand`, end of build): land tiles of one material/shadow/attrs in a 1300 m square (max 60k tris) drawn as one mesh; tiles kept as isl.mesh out of the scene; `#landmerge=0` / feature('landMerge').
- Step 2c MOVER INSTANCING (SceneryBase `_instanceMovers` + `_moverSync` at end of update): mover meshes sharing geometry+material(+shadow, order, handedness) drawn as one InstancedMesh; originals keep moving/hiding, layers.mask 0; only materials already drawn instanced; mirrored ones in a mirrored batch; `#moverinst=0` / feature('moverInst').
  New tool `__review.abFeature(s, name, o)`: frozen moment, picture with a switch on/off/on, pixel diff. Deeps s0 seat+drone, s7830 seat+high: landMerge and moverInst differ 0 % over tol 30, max diff 1 (= the on/on noise). Deeps start: 924 -> 795 with both (land 117->37 over passes).
- Step 2d SHADOW DEPTH CULL (ShadowFar.js `depthCull`, per cascade k>0): a caster whose sphere swept along the sun down to the world's floor lies wholly nearer than where band k begins (fade margin incl., 5 % spare) is left out of cascade k; restored after. feature('shadowDepth').
  Solstice s0 shadows 238 -> 154 (sh1 72->43, sh2 130->75), s6000 216 -> 181; abFeature seat+drone at s0/s6000: 0 px differ. Frostbite gains little (its sun is low: L.y -0.13, long shadows).
- (tab id changed: my w-draws tab now shows as 535457213; using it)
- tab 535457213 (mine) went to sleep: new tab 535457214; 213 parked on idle.html, close both at the end
- Step 2e DISTRICT MERGE (Scatter `_mergeDistricts`): light uncut batches of one prop in several districts made one batch (per-copy lodAt from its own district batch, far version only where parts had one (`lodOn`), not for reach/size-cut props); cut at 500 m then coarsened; never more squares than districts. `#merge=0`.
  COARSE_CAP = 4*EXCHANGE tris max per coarsened square (`coarser`), land MAX_TRIS 32000: triangle rise cut from +27 % to +8 % on Frostbite start.
  drawsBy now also gives ktris by kind. Frostbite s0: 537 -> 468 draws (-13 %), tris 1927k -> 2088k; land merge in-page: -37 draws for +92k tris.
  Next: full 8-circuit old/new table, stills, time.
- 8-circuit table old (#coarse=0&merge=0&landmerge=0&moverinst=0 + shadowDepth off) -> new, draws/frame (shadow share) and ktris, start / heavy:
  solstice 1071->834 (-22%) 3532k->3295k | 1085->923 (-15%) 3325k->3423k
  frostbite 537->468..458 (-13..15%) 1927k->2088k | 849->735 (-13%) 2294k->2533k
  cinder 999->769 (-23%) 3244k->3360k | 1064->836 (-21%) 2969k->3362k
  starfall 677->512 (-24%) 2246k->2126k | 741->568 (-23%) 1811k->1829k
  rapids 641->442 (-31%) 2107k->2087k | 1118->829 (-26%) 2694k->2822k
  wake 600->486 (-19%) 1555k->1712k | 857->706 (-18%) 1871k->1913k
  deeps 987->850 (-14%) 3954k->4374k | 899->707 (-21%) 2743k->2996k
- Coordinator items: (1) PropDef wantsFar(..., own): a prop with a hand-made `far:` takes part in light far versions whatever its kind (Scatter + pack pass def.ownFar). (2) Remote find/props read every copy (near and far lists, `copyLists`), and find falls back to meshes named so (movers).
  dreadnought 470->399 (-15%) 1314k->1340k | 693->598 (-14%) 1642k->1621k
- Stills: Solstice drone 300/3000/6000 old vs new and Frostbite seat x6 old vs new: no difference seen (only animated sky/speed lines). abFeature 0 px for landMerge/moverInst/shadowDepth.
- FINISH counts, Solstice start (default tod, others resting), median of five state(): index.html 1082 calls 3.556M tris; w-draws 942 calls 3.684M tris. time(120): index 5.16/4.97/4.14, mine 4.39/4.36/3.86. Deeps q=medium up(): errs empty.
- Prettier done on my six files; build 3249 KB. Cloud: check quick solstice all clear; lap-test solstice boost PASS (geometries 670 -> 670, textures 25, heap 148 -> 148 MB). Closing tabs 535457213 and 535457214 (both mine). DONE.
