# Render architecture: the plan (17 December; stages 0 and 1 under way, 18 and 19 December)

The owner, 17 December: "ok I would like to make this reorganize our webgl2 code better the real task with the eye on that
we may transition to webgpu someday"; "well you can plan it out right now, not do the changes"; "ensure you save this plan
somewhere and ensure you research the code don't make assumptions and hallucinate things not there". Also: "\"These patch three.js's own shaders by text replacement, 85 times in all\"  that sounds absurd I would never have
approved coding in that fashion" (the figure he quotes was wrong: 165, see 1a). WebGPU itself is NOT to be started ("I'll decide when it is time"). Goal: one clean WebGL2 render layer, so a
later move rewrites that layer and nothing else.

"What is there now" was first found by searching the source on 17 December. The figures for hooks, replaces and custom
materials have since been MEASURED BY PARSER (stage 1, `node tools/shader-inventory.mjs`); where a 17 December search figure
differs, the parser's is the one to use and the search figure is kept only as history, marked so.

## 1. What is there now

### 1a. Patching three's own shaders (`onBeforeCompile`)
- MEASURED BY PARSER (19 December, `node tools/shader-inventory.mjs`; every row in `shader-inventory.md`):
  - 46 WRITERS: functions that write shader text. Every assignment to a `.vertexShader`/`.fragmentShader` (75) belongs to
    exactly one of them, so a writer cannot be missed whatever route installs it.
  - 165 REPLACES on shader text, counted by receiver, in 28 files; 4 more edit one of the game's own shader pieces (the
    beast's glow, made from the ember's), listed apart. All inside the writers.
  - 53 INSTALLS: 27 assigned to `onBeforeCompile`, 14 accessors, 7 handed to `_grain` as its extra hook (Penguins, Yeti,
    Mammoths, Crabs, two in Leviathan, SceneryBase's far range), 5 through `addHook`; 5 of the 53 are the stacking
    machinery in Graphics.js.
  - 2 writers run once on a material that already exists: World.js (the sky pinned to the far plane) and the convoy show
    (a gain put into Plume's shader).
  - three's pieces most often rewritten, by number of writers: `common` 35, `begin_vertex` 31, `color_fragment` 15,
    `project_vertex` 12, `normal_fragment_maps` 12, `roughnessmap_fragment` 12, `emissivemap_fragment` 10,
    `metalnessmap_fragment` 8, `beginnormal_vertex` 8, `map_fragment` 4, `fog_fragment` 3, then the light loop
    (`lights_physical_fragment`, `lights_fragment_end` 2 each, `lights_fragment_begin`, `lights_fragment_maps` 1 each).
- HISTORY, NOT TO BE USED (17 and 18 December): "64 hooks" was a line search that counted comments and plumbing; "85
  replaces", given to the owner on 17 December, missed calls written over several lines; the first parser count, "158",
  filtered by the look of the pattern and missed replaces whose pattern is a variable, and its hook list missed the 7
  hooks handed to `_grain` and the two run-once writers (found by the review of 18 December).
- What the writers are for, by family (from the inventory's purposes, read by hand; line numbers of 19 December; the full
  list with every row in `shader-inventory.md`, section 1):
  - MOVING VERTICES: the creatures (Wyrms 107 wave and wing fold, Yeti 168 and Mammoths 72 skinning, Penguins 166, Colossus
    137 sway, the calves Creatures 749), the crowd (SceneryBase 1377) and gliders (3375), moving props (SceneryBase 2055,
    `_lifeMat`), the pyramid's machinery (pyramid 817), Frostbite's instanced ice arches (5001, and into the shadow maps 5052).
  - SURFACE DETAIL: the grain of every prop and the land (SurfaceTex 600), decals on lit materials (SurfaceTex 739), the road's
    stones (RoadDetail 95), open ground (TrackMesh 586, 596), the shell's plating (TrackMesh 707), ice (Ice 24), the lake road
    (TrackMesh 2469), rugs (rugs 429), Cinder's cave walls (4793), the garage props' paint (garage/props 302), the land's
    smooth and faceted normals (SceneryBase 100, Leviathan 1574).
  - GLOW (emissive, lighting nothing else): windows (SurfaceTex 795), heat near lava (Lava 406), Cinder's veins (3623), the
    pipe glass (TrackMesh 825), Solstice's flood (210) and towers (3533), the Deeps' walls (5837, 5870), the Deeps show's
    boulders (shows/deeps 99).
  - LIGHT: the road's spill in pipes (TrackMesh 491, added to three's lighting), the ice cave (IceCave 708, its light loop),
    the crabs' own two crystal lights (Crabs 411), light painted into the colour (Cinder 4793; the crowd and gliders by the
    sun's angle), the crowd's lamps dimmed by stand (Solstice 4117).
  - FOG: limited by distance (SceneryBase 930 far land, Leviathan 1611 bergs and 1635 wet water).
  - SHADOW MAPS (what is drawn into them): decals left out (DecalTex 1179), fleet copies' own shapes (CarModel 849), skinned
    and swaying bodies (Yeti, Mammoths, Colossus), the ice arches (Frostbite 5052).
  - DISTANCE CUT: Scatter 1066 (its baked far material) sends far instances off screen at the `fog_vertex` line (an anchor;
    the fog is unchanged).
  - RUN ONCE ON A MATERIAL THAT EXISTS: the sky pinned to the far plane (World.js 17), a gain put into Plume's shader (convoy
    365).

### 1b. Three ways of stacking hooks, because three's shadow addon takes the same slot
- Shadows are three's `CSM` addon (`Graphics.js:25`, `three/examples/jsm/csm/CSM.js`). `csm.setupMaterial` assigns its own
  `onBeforeCompile`, and `csm.dispose` deletes it (comment at Graphics.js 320).
- To live with that the code has three mechanisms, all in use: `addHook` (Graphics.js 35: stacks a hook on whatever is
  there, including accessors), `userData.ownHook` with `_shadowHook`/`_ownHooksBack` (Graphics.js 326 to 348: the material's
  own hook kept aside and re-run before the shadow system's), and ACCESSORS (a property getter on `onBeforeCompile` that
  runs what is set into it and then its own: SceneryBase 394 and 2094, rugs 576, Deeps 5832 and 5865, Solstice 205, and the
  "rehooks" RoadDetail 161 mentions). This is the "put back whenever it has been replaced" pattern the comments describe.

### 1c. Custom shader materials
- By parser: 74 materials with a whole shader of their own: `new ShaderMaterial`/`RawShaderMaterial`, the car's exhaust (a
  class extending ShaderMaterial), PostFX's six made through its `makeMaterial`, and the garage floor given to three's
  `Reflector` addon; every one's shaders read. three's addons that bring shaders of their own (CSM, bloom, output pass) are
  listed in the inventory, section 4. (History: `grep -rnE "new (Raw)?ShaderMaterial" src` gave 67 in 29 files.) Most: GarageStage 8, Water 6, Cinder 6, Solstice 6,
  SceneryBase 4; Lava, Deeps, cinderAir, pyramid 3 each; Ground, Sky, Swell, TrackMesh, VeilMountain 2 each; one each in
  Maelstrom, Ocean, Particles, Plume, PostFX, ShowTools, comet, firebird, plasma, shiplights, softflame, spray, standfield,
  SolsticeLife, avalanche.
- Lighting and shadows in them, read by hand per material in stage 1 (inventory, columns shadows and lamps): none sets
  three's `lights: true` and NONE SAMPLES A SHADOW MAP, so no custom-shaded surface takes the sun's shadows or the scene's
  lamps. Thirteen shade themselves by the sun's direction ("own sun": Ground ×2, Ocean, Maelstrom, Swell, Sky ×2, Water ×2,
  spray, smoke, the garage planets, the falls' rainbow); the garage floor and light ring use the garage's own light colour;
  the rest (glows, particles, post) take no light at all. Among the writers on standard materials, light is changed by the
  road's spill in pipes (light added to three's lighting), the lake road (less environment light), the ice cave (its light
  loop), the road stones and rugs (physical inputs), the crabs (a light model of their own, two crystal lights, added as
  glow), and light painted into the colour, not a light: Cinder's cave walls (by their shape) and the crowd and gliders (by
  the sun's angle, in their vertex colour).
- Fog: three's scene fog is `FogExp2` (Graphics.js 166). Per material, read by hand in stage 1: three's fog in 6 custom
  materials (Water ×4, Lava falls, SceneryBase's unused flow ribbon); its own fog in 8 (Ground ×2, Ocean and Swell toward the
  sky's horizon colour, the avalanche sheet toward a white of its own, the pyramid machinery dimming its added light by a fog
  law of its own, the soft flames dimming theirs by three's fog density, the spray mixing toward three's fog colour by its
  own formula; a fade by a cut-off, as the stand field's or the lava smoke's, is not fog); the sky's bake carries its own horizon haze and the post pass adds air and depth haze; the rest
  (glows, particles, the garage) take no fog. Three writers change three's fog on standard materials (Leviathan's bergs and
  wet water, SceneryBase's far land: fog limited by distance). (18 December's "Scatter at the vertex" was wrong: Scatter
  only uses that line as an anchor for a distance cut; the review of 19 December found it.)
- Time: 35 files have a `uTime`, 15 places advance one by hand.

### 1d. GLSL written more than once
- 126 distinct GLSL functions are defined across `src` (search for typed function headers). Defined in 3 or more files:
  `hash` 8 (firebird, plasma, spray, comet, softflame, CarModel, Plume, PostFX, with at least three different formulas),
  `noise` 7, `vnoise` 4, `hash12` 4. GLSL sits in 45 files in all.

### 1e. Reaching under three
- Raw WebGL calls in 6 files: Graphics.js (146: the shadow map's `render` is replaced to set `gl.depthRange`; 250:
  reversed depth, because "three r170's setReversed sets the clip control the WRONG WAY ROUND"; 617: `render`), Prof.js
  (GPU timer queries, `readPixels`), CardProf.js (`readPixels`), Remote.js (`readPixels`, `readRenderTargetPixels`),
  Benchmark.js (its own WebGL2 context), SceneryBase.js 3234 (`ALIASED_POINT_SIZE_RANGE`).
- Readbacks: the light meter (PostFX 724, `readRenderTargetPixelsAsync`), PostFX 815 (`readRenderTargetPixels`),
  Remote 939.
- Two post-processing paths: the race uses our own `PostFX.js`; the garage uses three's `EffectComposer`, `RenderPass`,
  `UnrealBloomPass`, `OutputPass` and a `Reflector` floor (GarageStage.js 58 to 62, 910).
- Three WebGL renderers, each its own context: the game's (Graphics.js 100), the garage's (GarageStage.js 522) and the trophy
  room's (Trophy.js 393: car cards, the showroom picture, trophies). Inventory section 7.
- Per-draw callbacks that three runs around a draw (inventory section 6): the cars' reflection strength set and put back
  around each of their meshes (CarModel 791, 792), the rival fleet synced to the camera before each frame (CarModel 946),
  the smoke's pixel scale (SceneryBase 3231), the soft flames' depth direction (softflame 325), and Frostbite's far beasts
  drawn with the fog thinned and put back (Frostbite 5223, 5230). A new render layer has to give each of these a place.

## 2. The design

Four layers. Only layers A to C know WebGL; a WebGPU move rewrites A to C.

A. RENDER DEVICE (`src/render/device/`): the only code that touches WebGL or three's renderer internals. Render targets,
   passes, readbacks (async, one API for the meter, profiling, Remote), GPU timing (Prof, CardProf), capability queries
   (the point-size limit), the depth-range and reversed-depth fixes, and shadow-map rendering. Benchmark keeps its own
   context only if it must, behind the same API.

B. SHADER LIBRARY (`src/render/shaderlib/`): every piece of GLSL written once, as named modules with declared inputs:
   noise and hash (one chosen formula per kind; the different `hash` variants kept only where a look depends on one),
   fog (one fog model for three's materials and ours), lighting (sun with its cascaded shadow, lamps, sky light: the same
   maths everywhere, which is also what the headlamp task (NEXT 00) needs), surface grain, decals, glow, vertex motion
   (creature bend, crowd sway, wing fold), time. A module is plain data (GLSL text plus its uniforms and defines), so a WGSL
   or TSL twin can sit beside it later.

C. MATERIAL SYSTEM (`src/render/materials/`): one builder. A caller states what a surface is ("standard, vertex colours,
   grain: rock, glow from vertices, motion: crowd") and gets a material assembled from library modules. Replaces:
   - the 46 writers (165 replaces) and their 48 feature installs: each becomes a declared feature of a material, not text spliced into three's shader;
   - the three stacking mechanisms (1b): shadows become a feature the builder adds, so nothing takes anything's slot; CSM's
     patch is replaced by our own cascade lookup in the lighting module (the cascade matrices still come from layer A);
   - the custom materials (1c): each written against the library (its lighting, fog and time from shared modules), so
     water, lava, ground and the rest take shadows and lamps like everything else unless a surface is meant not to.
   Program caching by feature set, so building through the system does not multiply shader programs (measured: programs
   compiled per circuit before and after).

D. SCENE CODE (circuits, props, creatures, shows): describes what exists and what it is made of; no GLSL, no hooks, no
   WebGL. Fits the MAPS AS DATA task (NEXT).

The garage moves onto the same post path as the race (one bloom, one tone map), keeping its look; the `Reflector` floor
goes behind layer A.

## 2b. Assets made outside the code (his requirement, 17 December)
"know this is a real game, I may someday be using models, sounds, texture provided, we cannot assume only models
represented as code in future". Now (searched 17 December): no loaders in `src` (no GLTFLoader, TextureLoader, KTX2,
DRACO, FBX, AudioLoader, `decodeAudioData` or `fetch`); geometry is built in code, textures are generated, sound comes
from `src/audio/Audio.js` and `LavaSounds.js`; `tools/build.mjs` bundles one self-contained HTML file. The design must take
files as first-class, beside what is built in code:
- MODELS: glTF/GLB (the industry interchange format), with Draco or meshopt compression; skinned and animated models
  (three's `SkinnedMesh` and animation clips) alongside our code-driven creatures; LODs authored or generated; an imported
  model gets the same material features (shadows, lamps, fog, grain or its own textures) as a built one.
- TEXTURES AND MATERIALS: full PBR texture sets (base colour, normal, roughness/metal/occlusion, emissive), compressed for
  the GPU (KTX2 with Basis) so they cost little memory; the material builder (layer C) takes texture inputs as readily as
  vertex colours and grain. A model's own material is mapped onto ours, not left as three's default.
- SOUNDS: recorded files (Ogg/Opus, decoded once and cached) beside the synthesised ones, through one audio layer with
  spatial sound and mixing (`technology.md` audio).
- AN ASSET SYSTEM: a manifest of what each circuit uses, loading with progress, caching, sharing between circuits,
  unloading, and streaming of large assets so a circuit starts before every file has arrived; the scene code (layer D, and
  maps as data) refers to an asset by name whether it is a file or a builder.
- THE BUILD: a single HTML file cannot carry heavy assets well. The build moves to the game plus an asset folder (hashed
  file names for caching), keeping a one-file build for small tests. His site (`kaitlyncallow.com/rush/`) serves both.
- WHAT IS MADE IN CODE NOW, DECIDED ONE BY ONE (his words, 17 December: "you could save some or keep them as code, whatever
  makes sense, I would have assumed you were maintaining an assets folder but apparently not"). Every texture, mesh and
  sound made in code is listed and given one of two homes: BAKED to a file at build time (what is the same every load:
  fixed textures and atlases, fixed meshes, fixed sounds: loads faster, can be looked at and edited in ordinary tools,
  compressed for the GPU) or KEPT AS CODE (what varies with its inputs: per-circuit placement, seeds, live animation,
  sound that follows the car). Searched 17 December: 24 `DataTexture`/`DataArrayTexture` in 17 files, 10 `CanvasTexture`
  in 7 files, 34 canvases made in code. A build step writes the baked ones into the asset folder from the same code, so the
  code stays the source and nothing is maintained twice.
- Tools: a check that each asset loads, fits its budget (triangles, texture memory) and has its LODs.
The four layers do not change; layer C gains texture inputs, layer A gains texture upload and compression support, and the
asset system sits beside layer D.

## 3. The order of work (each stage ends with no visible change on his card)
0. Baseline: for each of the 8 circuits and the garage, fixed free-camera stills (paused, fixed seed and time) from 6 to
   10 set places, plus `__review.prof` timings and the draw and program counts. Kept as the reference images.
1. Inventory to the line: every hook site and custom material listed with what it does, its inputs, which circuits use it,
   and whether it takes shadows, lamps and fog (confirming 1c per material). This becomes the migration checklist.
2. Layer A: move every raw-GL and renderer-internal use behind the device API. Compare to baseline.
   STARTED 19 December. The checklist is `device-inventory.md` (`node tools/device-inventory.mjs`, by parser): every site
   that touches WebGL or three's renderer below drawing a scene, in src and in the page code of tools/. Names are judged by
   the declaration in force where they are used (block scopes; parameters that three's callbacks or a call in the file give
   a renderer; names bound to any part of a renderer, `r.state.buffers.depth`, an extension object); cross-checked against a
   text search on every key call. The first version FAILED review (a block-scoped `r` hid the garage's renderer, a renderer
   passed as a parameter was not followed, so it missed one of the five shadow wrappers and the reversed-depth code); the
   second passed with fixes (copies of the drawn picture through a name or a helper in another file, and tools' page code
   reaching the renderer through a name, were not followed). The tool now finds 360 rows (315 in 22 source files, 45 in
   the page code of tools).
   FOUND: the shadow map's `render` is replaced by FIVE modules, each wrapping the one before (innermost first:
   Graphics.js 281 depth the old way round, only with reversed depth; Graphics.js 160 the shadow camera and the world's
   depth slice; Game.js 343 the car's shadow proxy, at boot; ShadowFar.js 223 the far cascades, once per renderer at the
   first scenery, absent with `#noshfar`, plus each cascade light's `updateMatrices` wrapped lazily, 216; Prof.js 61 and
   CardProf.js 67 measuring, when a tool asks), and Prof and CardProf also replace `setRenderTarget` and
   `renderBufferDirect`. The stacking problem of the shader hooks again, at the renderer.

   THE DESIGN (the assistant's, revised 19 December after review): A SMALL FRAME GRAPH. One `Device` per WebGL context
   (`src/render/device/`; the game's, the garage's and the trophy room's), made by `createDevice`, the only
   `new WebGLRenderer` in the game. Nothing outside `src/render/device/` (and nothing in tools' page code) holds a raw
   context or reaches into a renderer. A frame is a list of DECLARED PASSES, each naming what it reads and writes; the
   device runs them, with timers and stats per pass. Its parts, with the inventory categories they take:
   - PASSES (DRAW, TARGET switches, STATE per pass): `{ name, scene, camera, target, viewport, depth: [min, max], clear,
     output: { toneMapping, exposure, colorSpace } }`: the world, the cockpit, the shadow cascades, each post step, the
     sky's bake, water's ripples, previews, the garage's and the trophy's draws. Depth slices (world / cockpit) are a
     pass's `depth` range, which both WebGL (`depthRange`) and WebGPU (viewport min/max depth) have; no caller sets GL
     state. Draw order (today `setOpaqueSort` by program) is a device policy, as is reversed depth.
   - RESOURCES (TARGET, LIFECYCLE): a target pool of DESCRIPTIONS (size relative to the screen or fixed, format, depth,
     samples); the device makes them, resizes them on a size or quality change, and REBUILDS them on context restore, then
     recompiles. Context loss and restore are the device's events; game code is told, never listens to WebGL itself.
   - SHADOWS (the five replacements): the shadow pass is the device's. What callers need from it is said as data, with no
     GL in it: a mesh that CASTS ONLY (the car's proxy: drawn into the shadow maps, never into the picture); a per-cascade
     CASTER FILTER (ShadowFar: which twins cast in which cascade); the shadow CAMERA as a parameter of the pass (Graphics'
     `_shadowCam`); depth the old way round inside the device's WebGL shadow pass only (a WebGPU device needs none).
     Measuring is the device's own timer spans per pass and per cascade, so the profilers replace nothing.
     IN STAGE 2 this is a FACADE: the cascades are still three's CSM addon, drawn inside `renderer.render()`, not passes
     of their own. So the WebGL device keeps ONE wrapper of three's `shadowMap.render` (and of `setRenderTarget`, to see
     each cascade begin, for the spans), and wraps each cascade light's `shadow.updateMatrices` for the caster filter,
     put on again on the new lights after every quality change (Graphics._buildLights makes and disposes them). That
     wrapping is owned once, in the device, in place of five modules each wrapping the one before. Cascades as declared
     passes, with matrices the device works out, come with stage 4, when CSM is re-implemented (see the risks).
   - READBACK and FENCE: `device.read(target, rect, into)` → a promise (the meter, review tools); `device.finish()`, a
     synchronous fence, separate, because Prof and CardProf read one pixel only to drain the queue around timed frames,
     and making that asynchronous would change `__review.prof`'s numbers; `device.capture()` copies the drawn picture in
     the same task as the frame (the review captures, the garage's portraits, the trophy's pictures; under WebGPU the
     canvas texture is gone after the frame).
   - TIMING and STATS (TIMING, info): labelled GPU spans per pass, results when ready; per-draw timing (today
     `renderBufferDirect` replaced by Prof and CardProf) as a device observer the profilers register; `device.stats()`
     with the reset rule stated once. Prof, CardProf, Baseline, the HUD and tools' page code use these.
   - CAPS (capabilities, extensions, the point-size limit): asked once.
   - COMPILE: `device.compile(passes)` and `device.releasePrograms(roots)`.
   - OUTPUT: pixel ratio, size, colour space per device; tone mapping and exposure per pass (the trophy room changes
     exposure between draws).
   - DETERMINISM is a device policy (synchronous compile and readback, the parallel-compile extension hidden), not a patch
     of three's methods and of WebGL's prototype from outside.
   - DEPTH POLICY: reversed depth is the device's, with one list of what must follow it when it changes, so none is lost
     when `setDepthMode` moves: today's `_depthModeHooks` (World.js 33 the sky's `uSkyRev`, SceneryBase.js 385 the decals,
     PostFX's `setReversed`), the `gl.polygonOffset` flip (Graphics.js 307-313), and materials that read it (the soft
     flames, softflame 326) get it as a uniform the device provides.
   - `device.probeContext()` for the first-run benchmark's throwaway context.
   ADDONS (EffectComposer, passes, Reflector, PMREMGenerator, CubeCamera) stay three's for now but are made through the
   device, so their targets and draws are in its lists; the garage moves onto the race's post path in stage 6.

   ORDER OF BUILDING, AND WHAT CHECKS EACH GROUP (`ref19` is deterministic mode at high, race loads and the garage: it does
   not change quality, open tools, draw medium or low shadows, the menu or the trophy room; so each group says what else):
   1 DEPTH AND SHADOWS, together (the unreversed shadow pass is the reversed-depth machinery, Graphics.js 262-314, and the
     shadow camera's slice is a pass's depth range, so one cannot move without the other): `ref19` on all circuits;
     captures at medium (one shadow map) and ultra; a live quality change; reversed depth on and off
     (`__review.flicker`); a context without EXT_clip_control (the unreversed path; Firefox); `#noshfar`;
     `__review.prof` and `__gpuBy` segment labels and counts the same before and after (the profilers' wrappers first
     move to a temporary adapter on the device's shadow pass).
   2 (merged into 1.)
   GROUP 1 BUILT 19 December (src/render/device/Device.js; checks in progress, results below as they come):
   `createDevice` makes the game's renderer (Graphics); `device.depth` has the reversed-depth state, the clip control, the
   polygon-offset flip, `range(near, far)` near-to-far for the world and cockpit slices, `follow` (the post chain, the
   sky, the decals) and `setMode` (the review tools); `device.shadows` owns three's shadow pass once, with `setup`,
   `onRequest`, `drawNext`, `castsOnly` (the car's proxy), `drawWith` (the cockpit-first frame), `addRule` (ShadowFar's
   twins and depth cull) and `watch` (Prof's segments); CardProf asks `device.shadows.drawing`. Prof and CardProf keep
   their old wrapping only for a build without a device (they are pasted into the published build to measure it the same
   way); that branch goes once the published build has a device. Still outside, for later groups: the garage's and the
   trophy room's shadow settings (6), Previews' warm-up toggling the shadow map's autoUpdate (5).
   CHECKS: `ref19` (high), all 8 circuits and the garage: PASS (identical/within: solstice 17/7, cinder 10/14, deeps 18/6,
   dreadnought 10/14, frostbite 10/14, rapids 14/10, starfall 21/3, wake 11/13, garage 2/10; worst 1, counts unchanged).
   tools/check.mjs quick: all clear; det-test solstice high: two loads the same. Medium, ultra, a live quality change,
   `#noclip`, `#noshfar` against `flip.html` (the build before this group): PASS on all circuits but two single places,
   explained (tools/baseline/README.md, "Group 1"). The profilers' segments and every pass's draw calls, the depth A/B and
   `__gpuBy`'s draws: the same. Code review: PASS, its four nits fixed (`g1b`, re-checked against `ref19`: PASS). THE FRAME
   COST, taken with his machine idle: the same (24 places, wall +0.001 ms, script -0.003 ms on average). GROUP 1 DONE.
   GROUP 3 BUILT 19 December: `device.stats` (the frame's counts, `calls`, `triangles`, `points`, `lines`, `frame`,
   `programs`, `textures`, `geometries`, `read()`; ONE reset rule: `frameBegins()`, called by Graphics.render before its first
   render) and `device.caps` (`maxAnisotropy`; `parallelCompile`, asked when first wanted). Moved to them: Graphics, the
   `__debugInfo` and the box log in Game.js, Remote's state, Warm's program pinning and its quiet-compile test, Previews'
   new-program log, Baseline's race captures (which no longer switch three's auto-reset back on after each capture: that
   left the counts as the last render call's for the rest of the session), Prof, and the page code of 13 tools. Left for
   their groups: the garage's capture (6), the timer extension in Prof and CardProf (4), the benchmark's throwaway context
   (7), Determinism's extension hiding (a device policy, with 4). Prof, base-card, shader-usage and shader-usage-card keep
   three's counts only for a build from before the device. CHECKS: `ref19` on all 8 circuits and the garage, draw counts
   included: PASS (identical/within: solstice 4/20, cinder 12/12, deeps 13/11, dreadnought 9/15, frostbite 7/17, rapids
   13/11, starfall 21/3, wake 2/22, garage 3/9; counts unchanged); check.mjs quick: all clear.
   Review: PASS WITH FIXES, made: the counts are THE PICTURE'S (Graphics.render's), not the whole frame's: water's ripples and
   the sky's re-bake, drawn in World.update before it, are not in them (as before), so GROUP 5 MUST FIRST GIVE THOSE PASSES
   COUNTS OF THEIR OWN (Baseline compares by counts, and would not see a change there); Prof's `upd` segment now holds what
   the update drew (it was 0 minus the last frame: the reset came before the segment was closed); `noClipControl` without a
   canvas throws; `stats.programs` is three's own list, to be read only.
   GROUP 4 BUILT 19 December: `device.read` (a promise; the copy taken at once; deterministic mode: done at once, which
   replaces Graphics' patch of three's readRenderTargetPixelsAsync), `device.finish()` (the wait, a one-pixel read as
   before), `device.picture` / `device.capture(ctx, ...)`, `device.timers` (asked when first wanted), `device.observeDraws`
   (one wrapper of three's renderBufferDirect, there only while something observes; one observer makes nothing per draw)
   and `device.programOf`. Moved to them: the light meter and `distances` (now a promise; its one caller, `flicker`, waits
   for it) in PostFX, Remote's `time`, its five picture copies and the prop sheet (its read issued, everything it changed put
   back, then waited for, so no game frame is drawn with the sheet's scene), Baseline's race capture, Prof's timers, waits
   and draw census, CardProf's per-draw timings, wait and picture copy, and two tools (motion-audit, sky-cost). Left for
   their groups: the garage's and trophy room's picture copies and CarLight's `addGlow` (6), the benchmark (7), the reads
   that cloud-cover and prop-sheet do after drawing (5). Prof and CardProf keep the same made from the context only for a
   build from before the device. CHECKS so far: headless, the prop sheet and `distances` give the same bytes as the group 3
   build; `time`, `flicker`, `prof`, `drawsBy`, `__gpuBy`, the meter run; check.mjs quick: all clear. ON HIS CARD: `ref19`
   all 8 circuits and the garage, counts included: PASS (solstice 16/8, cinder 12/12, deeps 12/12, dreadnought 10/14,
   frostbite 7/17, rapids 15/9, starfall 20/4, wake 11/13, garage 0/12). THE METER in normal mode (tools/meter-card.mjs,
   480 frames of the game's own loop at 40 %, group 3's build against this one): reads asked/answered and the wait for each
   the same on all five circuits that meter (frostbite 72/72 6.4 ms against 71/71 7.0 ms, cinder 74 6.7 / 74 6.5, rapids 73
   6.5 / 73 6.7, wake 74 6.1 / 75 5.8, deeps 71 7.1 / 71 7.1; one read of 44 ms at Frostbite, the mean unchanged); the light
   it settles on the same. THE PROFILERS: the old Prof (pasted) and the new timing the same build in one page, alternating
   three times each: within 0.1 ms of each other, both ways (e.g. deeps 1.978 / 2.002, rapids 1.770 / 1.799, wake 1.427 /
   1.411 on this build), so the frame-cost table stays valid.
   Review: PASS WITH FIXES, made: `device.finish()` did not wait while a read was on its way (three leaves a pixel buffer
   bound; the meter always has one on its way while the profiler runs on the five circuits that meter by day), so the
   profiler's wall time there never included the card: fixed (the buffer unbound first), re-timed, and the frame-cost
   table's figures for those five replaced (tools/baseline/README.md, "The profiler's wait"); a draw observer that fails no
   longer stops the draw; the draw call is put back only if it is still the device's; one timing at a time is enforced;
   `__gpuBy` says so where there is no GPU timer (Firefox) instead of failing on every draw.
   GROUP 5 is built in three parts: 5a PASSES, 5b THE TARGET POOL AND CONTEXT LOSS, 5c COMPILING.
   5a BUILT 19 December: `device.draw(pass)` / `device.draws(list, n)` (a pass is a description made once by its owner:
   name, scene, camera, target and face, clear or draw over, opaque order, depth slice, clear colour, keep the target);
   counts BY PASS NAME for the game's frame (`stats.passes`, from `stats.frameBegins()` at the top of Game._frame; the
   picture's counts are now `stats.pictureBegins()`), stored with every capture and compared (`passesRef`). Drawn as passes:
   Graphics' world and cockpit, every pass of the post chain (post-blur, post-bloom-down/up, post-composite, meter,
   distances), water's two (water-ripple, water-stamps), the sky's bake (sky-bake, both the face steps and the strips),
   Previews' warm-up draw (whose switching of the shadow map's auto-update did nothing on a device that draws its maps
   only when asked, and is gone), and the review prop sheet (review-sheet: its clear colour is now put back after; it used to
   stay changed for the rest of the session). Left: Warm's and Previews' compiles (5c), the targets (5b), the garage and
   trophy room (6), the tools' own drawing in cloud-cover and prop-sheet (5b).
   5a CHECKS on his card: `ref19` all 8 circuits and the garage, the picture's counts unchanged: PASS (solstice 17/7, cinder
   10/14, deeps 12/12, dreadnought 12/12, frostbite 10/14, rapids 13/11, starfall 20/4, wake 10/14, garage 4/8); that set,
   `g5ah`, holds the first counts of every pass and is THE REFERENCE FOR THEM (`passesRef=g5ah`) from now on. A live quality
   change ultra → medium → high against flip.html: PASS on all 8, programs after each change the same as flip's.
   Review: PASS WITH FIXES (its own A/B against group 4: identical), made: a set with pass counts compared with a reference
   without them is now an error (it compared nothing there and passed) unless `passesRef: false`; the counts' reuse and
   their adding up when a tool draws a picture outside the game's frame are documented; Previews' warm draw says it never
   draws the shadow maps (`noShadowMaps`) instead of relying on the device drawing them only when asked.
   5b BUILT 19 December: targets from DESCRIPTIONS in words (`device.target(w, h, { color, depth, samples, filter,
   mipmaps })`, `device.cubeTarget`, `device.like` for a target made as another is) for PostFX's scene, blur, history, bloom,
   meter and distance targets, water's two, the sky's three cubes, Previews' warm-up target, the review prop sheet and the
   tools' (cloud-cover, prop-sheet); three's environment-map maker and cube cameras made by the device (`pmrem`, one kept;
   `cubeCamera`); THE CONTEXT: the device hears the canvas, asks the browser to give a lost context back, and tells
   `onLost` / `onRestored` (Game's fault and its sky re-bake, Deeps' mains geometry); nothing else listens to the canvas;
   three remakes every target and texture as it is next used (all were made through three). The device does NOT yet keep
   the descriptions or rebuild targets itself on restore (the aim at line 210); a target made outside three would stay
   broken after a loss. The sky's cubes keep a depth buffer, as three's default gave them before (review fix). `Device.of(renderer)` and
   `device.targetHeight()`, `caps.maxPointSize` for the smoke's draw callback (a renderer with no device yet, the garage's
   or trophy room's, answers for itself until group 6); per-pass tone mapping and exposure; `device.pixelRatio`. CHECKS
   (headless): check.mjs quick clear; tools/context-loss.mjs on Deeps: lost, the fault said, restored, the picture moving,
   the race running; tools/course-test.mjs (the menu's previews and warm-up) all ok; cloud-cover the same figures as the old
   tool on the old build; prop-sheet makes its sheet. ON HIS CARD: `ref19` (pictures and the picture's counts) and `g5ah` (every pass's
   counts) on all 8 circuits and the garage: PASS (solstice 17/7, cinder 13/11, deeps 12/12, dreadnought 12/12, frostbite
   5/19, rapids 13/11, starfall 22/2, wake 10/14, garage 0/12; passes 24/24 unchanged everywhere); a live quality change
   against flip.html: PASS on all 8, programs after each change the same.
   5c BUILT 19 December: `device.compile(object, camera, scene, target)` (keyed on the target given, the one bound before
   put back), `device.compileAsync` (deterministic mode: made at once; replaces Graphics' patch of three's compileAsync),
   `device.ready(material)`, `device.upload(texture)`, `device.releasePrograms` (moved from Graphics). Moved to them: Warm's
   shader keepers, its world warm-up (compiles, texture uploads, Cinder's prewarm, readiness), `_precompile` (the scene and
   the cockpit), Previews' compile and link waits, the quality change's release, Graphics' program sort (`programOf`),
   TrackMesh's `warmRoad` (which nothing calls: for the shortcut audit). CHECKS (headless): check.mjs quick clear;
   det-test deeps: two loads the same; course-test (previews) ok; cupwarm-test and warm-steady below.
   ON HIS CARD (19 December, g5c2 = 5c plus the review's fixes): `ref19` + `g5ah` at high on all 8 circuits and the garage:
   PASS, counts and all 24 passes unchanged (Solstice's one 1-pixel spot passed on a rerun alone); the live change
   ultra→medium→high against `f19c`: PASS on all 8; medium (`f19m`) and ultra (`f19u`): PASS on all 8 when run alone (rapids
   and wake failed only with 20 tabs on the card at once, and pass alone). THE REVIEW'S SKY FIX MATTERED: g5c without the
   cube depth buffer failed Wake at ultra in the same spot every time (8 pixels, up to 129 levels); g5b and g5c2 pass it.
   Review (5b and 5c): PASS WITH FIXES, both fixed (the sky's cubes keep their depth buffer; the restore claim corrected
   above). Warm-up on his card (warm-runner.html): shaders still compile during a race on 6 of 8 circuits, IDENTICAL on
   flip.html (before the rebuild), so not from it: the meter's material made on first use, and shadow-depth programs that
   three's compile never makes (docs/shared/shortcut-audit.md item 14: fixed by `Warm._warmShadows`; gwarm5 compiled 0 in race
   on all 8 circuits and both cups; gwarm9, committed, also 0, and leaves no shadow state for the next frames).
   GROUP 6 BUILT 19 December, not yet checked on his card: the garage (GarageStage.js) and the trophy room (Trophy.js) each make
   their own device on their own context with `createDevice({ reverse: false, clearColor, toneMapping, exposure, ... })`
   (creation defaults, new): the normal depth buffer, as before. New in the device: a pass's `viewport` and `scissor`
   ([x, y, w, h] in drawing-buffer pixels, put back after), `device.clear(rect)`, `device.size(w, h, pr)`, `device.dispose()`
   (a deliberate loss: not heard, not asked back; the garage's forceContextLoss on closing goes through it). Moved: the
   garage's renderer settings and soft shadows (`shadows.setup`), its environment-map maker (`device.pmrem()`), the bay's
   picture without bloom (pass 'garage'), the cards' portraits (pass 'portrait' in the lower left, `capture`), the warm-up's
   compile, the size; the trophy room's renderer settings, its studio bake, every slot's draw (pass 'trophy', the exposure
   of what it shows given per pass), the board's clear and size, `_blit`'s copy. CarLight: `CarReflections(device)`,
   `renderGlow(device, scene, camera, obj, rect, exposure)` (a pass 'glow' into the rect given, no longer relying on the
   caller's scissor), `addGlow(ctx, device, ...)`. Each stage calls `stats.pictureBegins()` at the start of its picture (the
   bay's frame, a portrait, a trophy picture, the board's frame). Baseline.captureGarage reads `device.stats` and copies with
   `device.capture` (the same reset-then-frame as before). Smoke's draw callback (SceneryBase) now always asks the device.
   LEFT ON THREE, for stage 4/6: the garage's EffectComposer bloom (RenderPass, UnrealBloomPass, OutputPass: moving it onto the
   race's post path would change the picture) and the Reflector floor (an addon drawing inside render(), its target resized in
   `_size`). CHECKS (cloud): build and `node --check` only; device-inventory: GarageStage 6 rows, all addons; Trophy and
   CarLight none. TO CHECK ON HIS CARD: `ref19` garage with passesRef=false (pictures and counts), the trophy room, the cards'
   portraits, the menu car.
   GROUP 7 BUILT 19 December, not yet checked on his card: `probeContext(opts)` in src/render/device/Probe.js (raw WebGL2,
   no three): the throwaway context (no antialias, depth or stencil; high-performance), `program(vs, fs)`, `target(size)`
   (texStorage2D and a framebuffer), `draw(prog, uniforms, n)`, `finish()` (the 1-px readPixels fence), `gpuName` and
   `software` (WEBGL_debug_renderer_info), `close()` (WEBGL_lose_context). core/Benchmark.js makes every WebGL call through
   it, with the same shaders, warm-up, best-of-3 wall-clock timing (performance.now, not device.timers), 400 ms early exit,
   handheld rule and tiers (under 6 ms high, under 20 medium); `close()` in a `finally`, so the context is lost before
   Graphics makes the game's own. Deterministic mode still never runs it (Settings marks the machine benchmarked). The
   unused `benchmarkGPU` imports in Loading, Flow, Wakes, Previews, FreeCamera and Warm removed. CHECKS ON HIS CARD (old
   build and this one, one tab): with the site's storage cleared, first boot: the tier chosen and `__game.benchmark`
   (`ms`, `gpu`, `tier`) recorded; then 5 loads alternating old and new, each with storage cleared, `{ms, gpu, tier}`
   recorded for each: the same gpu and tier, ms within the spread of the old build's.
   3 STATS and CAPS: first prove the device's counts equal those stored with `ref19` (Baseline compares by them).
   4 READBACKS, FENCE, TIMERS: the meter's asynchronous timing in normal mode (lamps by day), which det mode hides; old and
     new Prof timed on one build, so the frame-cost table stays valid.
   5 TARGETS and PASSES: FIRST counts of their own for the passes drawn before the picture (water's ripples, the sky's
     re-bake: not in `device.stats`, which are the picture's), stored with a reference; then Select Course previews, the warm-up of other circuits, the sky's re-bake and water's targets on a
     quality change; a context loss and restore (tools/context-loss.mjs).
   6 THE GARAGE and TROPHY ROOM: captures of the trophy room, the cards' portraits and the menu car added to Baseline
     BEFORE this group (none exist now), then compared.
   7 BENCHMARK: det mode skips it, so the first-boot tier is checked with storage cleared, before and after.
   Every group also re-runs tools/device-inventory.mjs (its rows gone) and times the circuits against
   tools/baseline/README.md. A check is then added to tools/check.mjs that fails on any of these outside
   `src/render/device/`, in src and in tools' page code.
3. Layer B: the library, starting with what is duplicated (hash, noise, fog, time), with each formula kept exactly so the
   picture does not change.
4. Layer C, one feature family at a time, in this order (the material system keeps a list of every material it has made, so
   that a quality change releases every compiled variant of the old tier, those of objects out of the scene included:
   `releasePrograms` in Graphics.js can reach only what is in the scene; shader-inventory-notes.md): shadows (removing 1b), grain and surface detail, glow, vertex
   motion, decals, fog and blends; then the custom materials, simplest first (particles, plumes, flames), then water, lava,
   ground, sky, post. Each family: convert, compare stills on all circuits, compare timings, then remove the old path.
5. Scene code cleared of GLSL and hooks; a check in `tools/` that fails on any `onBeforeCompile`, `ShaderMaterial` or
   `getContext` outside layers A to C.
6. Garage onto the shared post path.
7. The asset system and the build's asset folder (2b), proven with one imported model, texture set and sound on a
   circuit before anything depends on it.
"No visible change" means a pixel comparison of the baseline stills (differences listed and looked at, not waved through),
and no rise in draws or frame time. Anything that changes the look on purpose (custom surfaces gaining shadows and lamps) is
a separate step, shown to him as before and after, and done only with his yes.

### Status
- Stage 0 DONE, reviewed (taken again 19 December after the review): set `ref19` in his Chrome, with the build that took it kept as
  `agents/builds/det-ref-847c7cf3.html`; how and what in `tools/baseline/README.md`. Determinism proven on his card with a
  second load of every circuit and the garage (all pass: within 1 level, counts unchanged), and headless on every circuit.
- Stage 1: the inventory is `shader-inventory.md`, made by `tools/shader-inventory.mjs` (by parser, complete by
  construction: every write of shader text is in a row), with the hand readings in `tools/baseline/shader-notes.json`
  (purpose, shadows, lamps, fog: every row read). Which circuits, tiers and skies use each row was measured on his card
  (`tools/shader-usage-card.mjs`, 73 runs, cross-checked headless with V8 coverage); what needs words is in
  `shader-inventory-notes.md`. `tools/program-share.mjs` showed no compiled program shared by materials with different
  hooks, on any circuit, tier or scene. REVIEWED by a separate agent in four rounds (18 and 19 December): round 1 failed
  stage 1 and passed stage 0 with fixes; every finding was fixed and the last round passed both stages.

### DETERMINISM: three's UUIDs (19 December)
three draws 4 numbers from Math.random for the uuid of every Object3D, geometry, material, texture and render target it makes
(`MathUtils.generateUUID`). In `det=` mode Math.random is the race's one seeded stream, so a renderer change that made render
objects in another number or order (a refactor, an effect made at load instead of lazily) shifted the whole race's random
numbers and broke picture comparisons with the game unchanged; it happened twice. Now `tools/build.mjs` rewrites only that
function in three's module (an esbuild onLoad plugin, `UUID_FROM`, matched exactly: the build FAILS if the text is not there
once, or if no three module was patched) to call `(globalThis.__uuidRandom || Math.random)()`, and `core/Determinism.js` sets
`__uuidRandom` to a stream of its own (`streamFor('three-uuid')`) when det is on; otherwise it is Math.random as before.
References taken before this (`ref19`) do not match builds after it: NEW REFERENCES ARE NEEDED, the `ref20` family.

### Checking a stage
1. PICTURES. Build (`node tools/build.mjs`), put the build in `agents/builds/` on his PC, open it in his Chrome at
   `http://localhost/kales0.github.io/rush/agents/builds/<build>.html#track=<id>&q=high&autostart=race&nodr&det=1`.
   `det=1` makes the game deterministic (core/Determinism.js: seeded random, a virtual clock, frames run only by the harness,
   render size fixed at 1280x720, settings at their defaults and not saved, workers off, shaders compiled at once). Then in
   one evaluation, with no page timers in the harness itself: in det mode the page's `setTimeout`, `setInterval`,
   `requestAnimationFrame` and `requestIdleCallback` are queued and run only when frames are run, so a harness that waits
   with them waits for ever (on 18 December a `setTimeout(r, 50)` in such a wait stalled one capture until frames were run
   for another, and the two ran at once; a second capture is now refused). Real-time waits use `__det.real.setTimeout`.
   `const u = await __review.up(); await __review.base.capture('<set>', 10)` (24 pictures, about 3 minutes; a set already stored
   is refused unless `{ replace: true }`); the evaluation
   outlives the browser tool's 45 s, so keep the result on `window` and read it after. Then
   `await __review.base.compare('ref', '<set>', { track: '<id>' })`: PASS is `pass: true` (no place with a pixel over 1 level
   of 255, draw calls and programs unchanged, no errors). `identical` and `within` together are the places that pass; any
   place OVER is looked at with `show: true` (reference, new, difference x8) and explained before going on.
2. GARAGE. From a fresh load into the menu, no autostart (`#q=high&nodr&det=1`), `await __review.up()`, then
   `await __review.base.captureGarage('<set>')`: each car from 3 fixed angles of the turntable, with the garage renderer's own
   draw counts; compare with `track: 'garage'`. Opened after a race it is not comparable.
3. COST. Normal mode, not det (the virtual clock makes timing meaningless): `__review.prof(300)` at the review drone at 5,
   40 and 75 % of the lap on each circuit, against the table in `tools/baseline/README.md`. Two loads differ by ±0.3 ms; any
   rise beyond that, or any rise in draws, is a regression to be fixed, not reported.
4. THE NOISE FLOOR, measured on his card: two loads of the same build give every picture within 1 level in at most a few
   pixels. Hence tolerance 1. A change in the floor (a driver update) is measured again with two loads of the reference build
   before anything is judged against it.
5. HEADLESS, in the cloud: `node tools/det-test.mjs <track> <places> <q> <settle>` (defaults solstice 2 low 20) loads one
   build twice in software rendering and compares the pictures' hashes: proves a change deterministic before it goes to his
   card. Software rendering costs about 250 ms a frame whatever the size, so it settles 20 frames a place, not 240; pictures
   taken after different settles are never compared. Measured 19 December: every circuit, two loads each, identical.

## 4. Risks and unknowns
- CSM's cascade selection and fade are re-implemented in stage 4: easy to get subtly different; compared at cascade edges.
- Hooks were often written against three r170's exact chunk text; the builder must reproduce what each did, not what its
  comment says. Stage 1 reads each one.
- Program count and compile hitches: assembled materials must cache by feature set; watched in stage 0 numbers.
- Firefox: every stage checked there too (`firefox.md`).
- Size: not yet measured; stage 1's checklist gives it. Many sessions of work, done in the order above so the game is whole
  and unchanged in look after every stage.
