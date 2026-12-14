TAB: 535457268
# rapids r17 log
- start: read brief, gpu-fix, review RA section. Tab made.
- kapok rebuilt (Rapids.js; helpers in new props/canopy.js): tapering trunk, leader + 6 boughs in 2 tiers each forking, 7 open clusters (leafMass, 3 greens, dark under), 4 crossed leafcards per cluster. near 926 -> 1280 t, far 250 -> 210 t. Seen on card (props sheet, close cam s3552, seat 3000/3500/5000): branched, sprays, open crown; better than lollipop. up() calls 399 -> 402 (to fix: squares).
- palm: near rebuilt in Monsoon.js with palmFrond (leaflet fronds), dead fronds, crown shaft, nuts; far = old far recoloured. Asked card for 'frond' cell (not used: not in my copy).
- trims: kapok near 1122 -> ~1080 (open trunk, 4-side boughs, 3 cards/cluster), palm near 896 (12 leaflet pairs, 6-side trunk), palm cell 700->800. up() calls 399 = index 399; at(0) x5 median 412 vs index 408 (noise ±4; recheck at end). kapok cell:400 tried: WORSE (413/428) -> removed.
- palm seen on card: close cam against sky (s 7089) feathered fronds, rib, crown; seat 7100 reads as palm. better.
- next: W1 land, W4 spouts, W5 gorge.
- W4 spouts: tubes removed; new props/spray.js = ray-marched soft spray volume (jet streaks, crown umbrella falling back, foot mist), premultiplied alpha, one instanced draw for all spouts (count = spouts standing). Seen on card seat sheet 7740-7900: soft streaky jets with spreading tops instead of opaque pillars. better. up() calls 399.
- W5 gorge (cliffskin.js): per-block fault shift (±1.6 m) so lips do not run level, joints cut back 2.4 m and darkened, a block in three buff limestone (ROCK2), seep streaks under each lip, ferns x2 incl. broken lips, fallen mossrock blocks at the foot (existing batch), crest (tors) on the gorge run. Seat 5750-6200 on card: blocky broken courses, moss ledges; better (still mostly grey in shade).
- W1 land: hillskin colours (2 more greens field by field, wet soil at bank, stones x4 on bank) + hillskin on s 980-1320, 2860-3180, 6380-6660 (tile 240 m). Drone 1130 vs index: right bank patchy/darker instead of flat bright facets: modestly better. Tried a Terrain.js fields patch (jungle palette): no visible change on card -> dropped, no patch kept. Facet shading itself is render/Ground.js (card's).
- up() calls 399 (= index) after all of the above.
- palm far: foliage surface + darker greens (0x1c3416/0x2a4620), narrower blades: near/far pair now close in tone (seen 'far' sheet).
- FINAL counts on card, High noon, at(0) x5: mine calls 400 410 410 412 417 (med 410), tris med 1.848M; index 413 402 404 407 407 (med 407), tris med 1.900M. up(): 399 both. prof(60) x5 wall/cpu/gpu median: mine 3.13/2.48/2.98, index 3.28/2.53/3.10 (other tabs live: not a result).
- Medium: up() errs empty, calls 301; spouts, gorge, palms fine in seat sheet.
- prettier done on my files. Next: cloud check quick + lap-test (locked).
- cloud: check quick rapids all clear; lap-test rapids boost PASS (script 3.35 ms, geos 365->365, tex 35->35, heap 188->188). Tab closed. DONE.
- coordinator: switch palm fronds to new 'frond'/'frondDry' cells. New tab 535457268. Taking geometry-version stills first (build on PC is the geometry one).
- frond cells: palm near 896 -> 656 t (cardStrip 'frond' in 3 lengths per frond, both faces; dead fronds 'frondDry'); far 94 t, far greens 0x2c5024/0x3e6430 to match. Pair on card: close vs sky s7089 cell fuller/feathered = better; seat 7100/7104 better; two stills 80 m off 3-4 m apart: no sparkle. at(0) x5 med 411 vs index 409 (tris 1.925M vs 1.920M), up() 398 vs 399, Medium errs empty. check quick clear; lap-test PASS. Tab closed.
