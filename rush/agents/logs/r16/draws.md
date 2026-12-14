TAB: 535457229

# PROGRESS (helper "draws", round 16)

- Started: read brief, gpu-fix, CLAUDE.md, HANDOFF 4bh/4bi + dated entries, r15 draws log. Tab made.
- drawsBy extended (Prof.js): kinds `car` (player+rivals, later `fleet`), `road-near` / `road-far` / `road-run` / `road-other` (TrackMesh), `o.cheap` = cheapest N draws by triangles a draw.
## TABLE (step 0, this round's start = main r15), High, noon, draws/frame: total | pic kinds | shadow kinds (3 cascades) | cheapest 100 pic draws by kind
solstice@0     825 | car55 rnear15 rfar136 roth27 land7 near75 far119 glow112 mover31 scn19 farglow20 crowd27 | car8 rnear16 rfar63 near46 far12 | rfar44 glow26 scn8 car6 mover6
solstice@6000  856 | car62 rnear24 rfar145 roth25 near83 far131 glow119 mover30 farglow25 crowd9 | car8 rnear26 rfar50 near41 twin12 scn13 | rfar45 glow29 scn7 mover6
frostbite@0    456 | car55 rnear28 rfar8 roth18 near43 far25 glow13 mover12 crowd29 | car24 rnear27 rfar15 near75 land21 | car55(!) glow11 near10 far7
frostbite@8020 737 | car55 rnear21 rfar98 roth20 near76 far100 glow57 crowd12 | car10 rnear45 rfar56 near59 far27 land17 | glow35 rfar31 near9
cinder@0       719 | car43 rnear30 rfar83 roth27 near71 far43 glow76 scn52 crowd28 | car8 rnear29 rfar52 near67 twin35 land21 | scn29 rfar25 glow22
cinder@8760    718 | car55 rnear12 rfar122 roth29 near62 far81 glow95 scn65 | car8 rfar53 near25 land24 | rfar38 scn34 glow21
starfall@0     486 | car52 rnear30 rfar54 roth27 near29 far55 glow77 crowd33 scn19 | car8 rnear21 rfar30 | rfar50 glow17 car13 scn11
starfall@10090 538 | car62 rnear18 rfar88 roth29 far74 glow92 | car15 rfar37 near22 | rfar78 glow20 car13
rapids@0       446 | car55 rnear20 rfar9 roth16 scn35 far62 near35 crowd28 | car8 rnear19 twin27 far26 land23 | scn29 car14 far13 glow11
rapids@1130    747 | car13 rfar117 roth20 scn79 far183 near56 glow47 | car9 rfar44 far30 land25 | rfar71 glow16
wake@0         507 | car51 rnear12 rfar51 roth21 far56 scn32 crowd28 | car16 rfar45 scn31 land31 | rfar51 far17
wake@1940      732 | car55 rnear24 rfar153 roth29 far79 scn40 near41 | car16 rnear30 rfar39 scn44 near45 land28 | rfar145
deeps@0        851 | car55 rnear15 rfar66 roth37 land21 near76 far85 glow204 scn66 crowd27 | car24 rnear31 land44 near36 | rfar58 glow38 scn29
deeps@7830     678 | car55 rfar63 roth31 land22 near66 far99 glow152 scn38 | rnear15 land31 near22 | rfar45 glow32 scn23
dreadnought@0  371 | car58 rnear15 rfar30 roth20 far40 glow32 scn26 crowd27 | car8 rnear17 rfar25 | rfar30 scn22 car20
dreadnought@5050 550 | car62 rnear31 rfar124 roth29 far59 glow55 | rfar32 rnear25 land12 | rfar120 glow12
=> BIGGEST: the road's distance chunks (rfar: 9-153 pic + up to 63 shadow; 76 chunks x 3 meshes on Solstice, ~200 m each); cars 43-62 pic + 8-24 shadow; glow (Deeps 204).
Plan: (A) cars in BatchedMeshes (CarModel only), (B) runs of far road chunks merged (TrackMesh), (C) glow seed + merge, (D) crowd.
- Step A CARS (CarModel.js): every car added straight to a Scene (player + 7 rivals; never the garage car) drawn in SIX BatchedMeshes (body, glass, accent, dark, lamps, light ring), per-car colour, matrices relative to an origin near the camera (512 m snap) from scene.onBeforeRender, one shared matrix texture; player's two front wheels one InstancedMesh (3 draws for 6, exterior and cockpit). `feature('fleet')`.
  Solstice start (drone): car draws pic 56 -> 14 (6 fleet + 6 player wheels(before wheel change) + 2), shadows 9/9 -> 2/1/1. abFeature fleet on/off, Solstice noon: seat 0.0001% (noise 0.002), chase cam 0.029 (noise 0.08), grid cam 0.07 (noise 0.27); dusk: chase 0.023 (0.058), grid 0.034 (0.149), seat 0.0005 (0.0013) = no difference beyond the measure's own noise. Chase stills noon/dusk on/off looked at: same car.
- Step B ROAD RUNS (TrackMesh.js `_runSteps`/`_makeRun`/`_applyRuns`): runs of up to 9 neighbouring distance chunks (jump gaps up to 400 m allowed) merged one mesh a material (opaque only), plus sub-runs of 3 inside each; a run drawn whole while all its chunks are far, else its sub-runs, else the chunks. `feature('roadRuns')`.
  Wake 1940: road-far pic 153 -> 58, shadows 39 -> 18; Wake 0: 48 -> 21. Solstice start total 780 -> 618 (pic 605 -> 492, sh2 76 -> 38); s6000 803 -> 670. abFeature roadRuns: Wake seat 0/0, drone 0.0004 (noise 0.002), high 0.002 (0.010); Solstice drone 6000 0.0008 (0.010), high 0 0.0018 (0.011) = same pictures.
- Step C GLOW BAKE (Scatter.js `bakeGlow`/`_bakeMat`/`bakeOn`, called at the end of SceneryBase build): glows that always draw all copies (no far glow, not filler, plain glowMat, untinted, not Cinder's cave / coarseSkip) baked per 1 km square (<=60k tris) into one Mesh about the square's middle; window pattern from per-vertex `aWxz` (= the instance's x,z the instanced shader used: the glow material's shader is patched by string in a material twin, SurfaceTex.js untouched); the batch's `reach` cut-off kept per vertex (`aCut`: centre + reach + radius, whole triangles thrown out past it). Originals kept, layers off. `feature('glowBake')`, `#glowbake=0`.
  Deeps (default tod): 130 batches -> 17 meshes; glow pic 203 -> 154 at s0, 153 -> 97 at s7830. Solstice dusk: 69 -> 12; glow 105 -> 67 (s0), 117 -> 76 (s6000).
  Pixel check (own `__abx`: pixels differing >100 on/off but <30 on/on): Deeps drone0 0, seat7830 0, seat0 8 px and high7830 8 px (of 3.4 M; a cluster at the same SCREEN spot ~(108,289) in two different views = the far-pixel resolve's history, not the scenery); Solstice dusk seat0 0, high0 0, drone6000 1, seat6000 1.
- Step D CROWD (SceneryBase.js `_crowdBatchOf`/`_crowdVis`/`_crowdLayers`/`_crowdBatchOn`): each shape (full figure, plain, speck) one BatchedMesh of all nine kinds holding every seat once (matrix+colour written at build); dealing = visibility only; the full-figure batch culls per figure (perObjectFrustumCulled). Crowd shader: `#define instanceMatrix getBatchingMatrix(getIndirectIndex(gl_DrawID))` under USE_BATCHING; one uTime for both programs. Old batches kept (layers 31) for `feature('crowdBatch', false)`.
  Fixed on the way: the switch's re-deal returned early (camera had not moved its step): `_crowdAt = null`.
  Solstice start: crowd 27 -> 3 draws, triangles 3.376 M -> 3.274 M (per-figure culling). abFeature + __abx (>60): seat 0 px, high 0, drone 0. The crowd has NO shadow draws (castShadow false): nothing to cut there.
## TABLE AFTER (A-D), same method, draws/frame start / heavy (before -> after) and triangles after
solstice 825->569 (-31%) / 856->622 (-27%)  3.27 M / 3.37 M
frostbite 456->357 (-22%) / 737->564 (-23%) 1.98 M / 2.52 M
cinder 719->586 (-18%) / 718->545 (-24%)    3.27 M / 2.94 M
starfall 486->359 (-26%) / 538->390 (-28%)  2.06 M / 1.64 M
rapids 446->377 (-15%) / 747->609 (-18%)    1.94 M / 2.75 M
wake 507->373 (-26%) / 732->558 (-24%)      1.70 M / 1.93 M
deeps 851->664 (-22%) / 678->528 (-22%)     4.34 M / 2.96 M
dreadnought 371->288 (-22%) / 550->392 (-29%) 1.29 M / 1.55 M
Next: Medium on 3 circuits vs index.html, low-sun far shadows on/off, finish counts vs index.html, prettier, cloud runs.
- CHECKS: index.html on the PC is round 15 (it has drawsBy/abFeature), not round 14. Medium, drone sheets of six, mine vs index.html: Rapids, Frostbite, Solstice: no difference seen in density (my thinning code is round 15's, unchanged; up() calls at Medium: Rapids 259 vs 336, Frostbite 203 vs 281, Solstice 439 vs 641). errs empty at Medium on all three.
  Far shadows with the cascade cull, abFeature('shadowDepth') high drone at a low sun: Frostbite s2000 0 (noise 0.0001) s6000 0.0044 (0.018); Wake s1940 0.0001 (0.0021) s5000 0.0043 (0.0143); Solstice dusk s0 0.0013 (0.0079) s3000 0.0149 (0.0459): below noise everywhere.
- Prettier (printWidth 160) on my six changed files; build 3321 KB. FINISH counts, Solstice start, default tod, median of five state(): index.html 914 calls 3.688 M tris; w-draws 609 calls 3.652 M tris (-33 % draws, -1 % tris). time(120) (other helpers' tabs live: not a result): index 4.85 / 5.35, mine 4.20 / 4.01. Deeps up() errs empty at High and Medium. In-page prof A/B with all four switches: too noisy with other tabs (not reported).
  Next: cloud check quick solstice + lap-test solstice boost (locked), then close tab 535457229.
- Cloud (locked): check quick solstice all clear; lap-test solstice boost PASS (geometries 472 -> 472, textures 46 -> 46, heap 188 -> 188 MB). Tab 535457229 closed. DONE.
