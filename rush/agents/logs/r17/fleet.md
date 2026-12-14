TAB: 535457244
# PROGRESS (fleet, round 17)
- Read brief, gpu-fix, HANDOFF 4bi/4bj. Tab made. Next: baseline drawsBy at start lines, fleet A/B.
- Item 1 diagnosis (Solstice start, index.html, gl call counts per frame via wrapped WebGL fns = noise-free): fleet on cuts drawArrays 105.7 -> 45.9 (+8.2 multiDraw)
  BUT texSubImage2D 1.9 -> 13.6 a frame (BatchedMesh re-uploads its indirect texture in EVERY pass for every batch, sorted lists differ per pass),
  and three r170 bug: WebGLRenderer checks `object.colorTexture` (undefined on BatchedMesh) -> batches without colours (glass/dark/lamps) re-evaluate
  their program EVERY draw (uniform calls 947 -> 884 with a getter). Owner's GPU: ANGLE D3D11 (multi-draw emulated by ANGLE as a loop).
- BatchedMesh on ANGLE/D3D11 issues one emulated sub-draw per instance (crowd: ~3700 sub-draws a frame at Solstice start), yet crowdBatch on/off in-page
  (7 alternations, medians): on wall 3.76 / gpu 2.79 vs off 3.90 / 3.08 -> crowdBatch stays ON, it is not the culprit pattern.
- Fleet with the fixes (colorTexture getter, sortObjects off, no per-pass indirect upload) vs bugged fleet: pic cpu 1.30 vs 1.43; gpu noisy (others' tabs live).
  Next: put the fixes into CarModel.js Fleet (+ own materials so shared glass/dark/lamps do not flip batched/plain programs), measure fleet on/off on my build.
- Built fixes into CarModel.js (colorTexture getter, sortObjects/perObjectFrustumCulled off + own side-plane cull in sync, own glass/dark/lamp mats) and
  Game.js shadowProxy (material visible only inside shadowMap.render). Solstice start, my build: gl calls fleet off/on: drawArrays 106.7 -> 50.8 (+10.5 multi),
  uniforms 1128 -> 951, uploads 1.8 -> 3.6. Yet pic CPU on 1.52 vs off 1.37 ms (9 alternations, medians; others' tabs live). Fleet stays OFF for now.
  Next: item 2 survey (drawsBy at the eight places), then decide whether an instanced fleet is worth it.
- Replaced the BatchedMesh fleet with an INSTANCED fleet (CarModel.js): six InstancedMeshes, all four rival designs merged per part with aShape,
  per-copy iShape, vertex shader throws other designs' triangles off-picture; body customDepthMaterial same hook; player keeps own meshes.
  Default ON (feature 'fleet'). Frostbite grid (seat, fresh load): pixel A/B on/off 0.001% >30 = on/on 0.001% (equal); car draws in renderBufferDirect
  84-94 -> 28, their script 0.61-0.71 -> 0.30-0.47 ms; 7 alternations x25 frames: wall 3.08 vs 3.11, gpu 2.85 vs 3.15, cpu level. Kept ON.
  Old BatchedMesh version saved at /tmp/CarModel.batched.js (not in tree). Next: road-other merge (TrackMesh), survey other circuits.
- TrackMesh: (a) `_fixtureSteps` merges static opaque fixture meshes (gates, frames, noses, their lights) per material per 4 km square, feature 'roadFix'
  (Solstice start road-other 23 -> 15 pic draws, +4k tris); (b) NEAR RUNS: 3 full-detail chunks merged, drawn while all three are near, feature 'roadNear'
  (Frostbite start road-near 28 -> 10+6 = 16, shadows -4/-4/-3, +1k tris). Pixel A/B at Frostbite grid and abFeature(3000): on/off <= on/on for roadNear,
  roadFix, fleet. up() calls Frostbite 385 (r16) -> 306. Next: item 4 (SceneryBase fires), item 3 verify, survey rest, finish.
- Item 3 verified by counting: shadowProxy draws in picture 0 (was 1), still 3.75 shadow draws/frame. Item 4 NOT done: flameSpots keyed by prop NAME globally
  ('gantry' spots from Cinder.js, 'brazier' from softflame.js; Deeps has its own 'brazier' with Shows fire) -> a base hook would add fires on other circuits. Unsafe.
- Counts at(0) median of 5 (mine vs index.html): Solstice calls 470/533 tris 3.42M/3.26M; Frostbite 328/413, 2.20M/2.05M; Cinder 556/612, 3.45M/3.28M.
  (tris up = fleet's thrown-away designs: counted by three, vertex-shaded only, never rasterised). prof timings noisy (others' tabs): Frozen A/B (G.render(0) x60,
  alternated x6, Frostbite at(0)): fleet 3.28 vs 3.98 ms, roadNear 4.03 vs 4.66, roadFix 2.77 vs 2.98 (on faster in each). Next: 5 circuits counts, medium/low ups, seat sheets.
- Counts at(0) (mine/index): Starfall 332/408; Rapids 360/411; Wake 343/407; Deeps 627/714; Dreadnought 257/322. up() grid: Sol 455/524, Frost 306/386, Cinder 530/594,
  Star 319/390, Rapids 340/399, Wake 329/393, Deeps 599/678, Dread 236/297. Tris +5-17% (fleet's discarded designs, counted not rasterised).
  prof wall noisy (2.3-7 ms swings with other tabs); cpu/gpu level-ish. Deeps grid frozen A/B all three: 5.33 vs 6.51 ms.
- Medium and Low up() errs empty on all eight. Seat sheets Frostbite low+medium, Deeps low+medium: road continuous, gates, rivals fine. Chase view at Solstice
  start in motion: rivals whole and coloured. Next: cloud check + lap-test (solstice, deeps).
- DASH (coordinator's added item): (a) `dashSkip` ON: redraw+upload only when a shown value changes (lit segments, figure, unit, gear, boost colour, boost length
  to 1/255 px): exact picture by construction; but while driving the key changes at every 20 Hz update (uploads/frame 1.45 both ways at Cinder) -> it saves only
  when the shown figures hold (grid, pause, steady). (b) `dashSoft` (OFF by default): dash drawn on a willReadFrequently (main-memory) canvas: Cinder s0, 6 alternations:
  pic gpu 2.77 vs 3.22 ms, total gpu 4.00 vs 4.34, pic cpu +0.08. Canvas pixel compare at 3 speeds: 0 / 2283 / 3050 bytes differ, max 2/255 (text edges) -> not
  identical, left OFF for the owner/coordinator. Mipmaps-off: card helper found no difference, not repeated.
- Cloud (locked): check quick solstice + deeps all clear; lap-test solstice boost PASS (geo 420->420, tex 36->36, heap 225->225), deeps boost PASS (510/30/254 level). Tab closed. Done.
