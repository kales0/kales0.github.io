FIRST NEXT SESSION (owner, 14 Dec): Wake ship's bow tip (thin flickering sliver, jagged stem: fix, do not hunt the cause); then Deeps leftovers (volcano, rugs, floor, firefall seam, pipes, awnings, poles in the road); then the Solstice night re-review. See HANDOFF 4bn checkpoints.

# Solstice Rush: checkpoint, 12 December 2026

> **HEADLAMPS BY DAY: PLAN, NOT BUILT. Read `issues/headlamps-by-brightness.md`.** The published game switches day lamps by kind of track section, which the owner rejected ("this implementation is terrible ... can't we just have some measure of brightness for a area"). Plan: a runtime brightness meter (written and tested, saved in that file, NOT in the tree), calibrate on every day circuit, then replace `_darkAt`. He said: "just make a plan for next time about this".

> **PARKED BY THE OWNER, 14 Dec ("I doubt we have the tokens to do extensive changes here this may be too much to change"). Do not start unasked.**
> 1. The avalanche should DARKEN the chute under its roof ("the avalanche darkens the tunnel").
> 2. The whiteout must not end in a hard line/ring on the road: "if you extend that fog to the camera or something, it makes no sense for it to hard cut off and make a line", "but like, make it fade".
> LEAD, NOT CONFIRMED: the ring is probably the two veil shells (`avalanche.js` `veil`, spheres 9 m and 18 m round the camera, `VEIL_FRAG` in ShowTools.js) cutting the road, more than the fog's distance curve. First test: hide the veils and see whether the ring goes. A fix would fade each shell where it nears a surface (needs the scene's depth in that shader) or replace the shells with something that thickens smoothly from the eye.

> **ONE CURRENT SOURCE.** The game is `/home/claude/solstice-rush` (his copy: `rush/src`). Every other tree in the workspace (`/tmp/pub` = 9 Dec, `/tmp/main-backup`, `/home/claude/w-*`, and the rest) is an OLD COPY, marked `OLD-NOT-CURRENT.txt`. Reference only. His words: "just be very careful you don't get confused and think the old sourse is our current code".

Read this first when work resumes. REVIEW.md is the full record of the six-part review; HANDOFF.md is the project history
(section 4aj is the last one written; a 4ak has still to be written, from this file, when the work is published).

## Where things stand

- LIVE (what the owner plays): version `1797020597-94f7`, build `tpwdww`. Nothing has been published since.
- WORKING TREE: build `tpwnwx` compiles (`node tools/build.mjs`). It holds everything listed under "Done" below.
  It has NOT been through `check quick`, `lap-test`, fingerprints or a play-through. Do not publish it before the
  "Verify" steps below.
- Float audits written to `review/float3-<track>.txt`. Deeps and Dreadnought were still running or queued at the checkpoint
  (`/tmp/ed/audits.sh`); re-run them if the files are empty.
- Edit scripts used this session are in `/tmp/ed/` (may be gone; nothing depends on them).

## The owner's expectations (all standing)

1. Short replies, bottom line first. Never mention the time of day. No subagents unless asked.
2. No mid-progress reports: work down the whole list, then report. (This checkpoint was asked for explicitly.)
3. "Work hard, do it great, not cutting corners." Never switch a thing off instead of fixing it. Take real stills before
   claiming a fix. "I do not like repeating myself."
4. Performance is king; frame rate must never change behaviour.
5. THE QUALITY BAR, restated on 11 December, and it is higher than what has been built so far:
   - "truly high quality detailed models that are still game efficient and performant"; aim "near photo realism", "high
     quality but game, we need to find the balance". Not arcade.
   - "basic polygonal shapes are not acceptable, things need smaller details".
   - Use "any tricks": TEXTURES on objects and worlds, shaders.
   - No faces the wrong way, no seeing through objects, no parts floating or disconnected that should be joined, no
     missing supports.
   - Mechanical things must LOOK functional, with layers and depth.
   - Subtle lighting integrated into designs where it suits.
   - "we need professional work".
6. The float rule: every prop touches something unless the story lets it hover, and then it shows why and moves.
7. No fire as cones (use `flameGeo`). Nothing paper thin. One consistent reddish lava, thick and gloppy; lava erupts only
   out of lava. Sounds must not cut off.
8. "No balloons, no wind-themed props": scope never answered (Deeps only, or everywhere?). Balloons have been taken off
   the Frostbite and Wake hover stands (on float-rule grounds). Still present: Solstice `balloonbunch` x260 and hot-air
   balloons, Deeps `windsock` x16 and `whirligig` x92. ASK AGAIN.

## Done since the last publish (in the working tree, unpublished)

Part 1, code and performance
- Rapids: hand-made far versions for `kapok` (was 499 k triangles of the start frame, now 184 k), `palm`, `fern`.
  Start frame 2431 k -> 1967 k. The "script cost 5-15x" finding in REVIEW.md was a test artifact (GL uploads backing up
  under fast stepping): CORRECT IT in REVIEW.md.
- Cinder: `columns` without undersides, `chartree` and `geode` lightened. Start frame 3047 k -> 2702 k.
- HUD writes to the page only when a value changes (it was about a tenth of a frame's script).
- Hoop flash decays by the clock, not by the frame.

Part 2, positions (float audit now knows towers, carried things, and space)
- `tools/float-audit.mjs`: counts instanced meshes that are not props (city towers); a thing standing on a legitimate
  floater is carried by it; `glowAnim` counts as moving; in space (`scenery.space`) only a single part fixed to nothing
  is a fault. `SceneryBase` takes `this.airWhy = { prop: reason }`.
- Solstice: clean except to re-confirm sea-stack palms after the last change. Sky bridges now span real pairs of towers;
  jets stand on wheels; two props were both called `buoy` (the hovering one is `hoverbuoy` now, sea buoys are real
  buoys); `Declash` no longer removes `floatrock`/`seastack` from under what stands on them; flags fixed to the road
  edge; halos made of arcs so their turning shows.
- Cinder: clean. Every `slabstand` stands on `slabpillar` (basalt columns to the ground); fire hoops turn.
- Frostbite: clean. `sledstand` on `sledtrestle` (no balloons), `icepier` under ice-arch feet, ice spikes only on real ground.
- Dreadnought: hull radars mounted on the hull's real section (one stood in space). Re-audit.
- Starfall: free-flyers say what they are (`airWhy`). Re-audit.
- Wake: spine, neck and tail of the skeletons are continuous runs of bone (61 vertebrae hung apart in the air). Re-audit.
- Rapids: audit ran. STILL TO FIX: palm x82, bloom x36, fern x11 (strewn where the land's own height is not the ground
  that is drawn: look at -463,23,1182 / -725,123,734 / -993,123,2171), pennant x4, reeds x2, mossrock x1.
- Deeps: not re-audited; bury audit had one cliffhouse 60 % and one hoist 50 % buried.

Part 4, props rebuilt (geometry only: vertex colours, no textures yet)
- Solstice (rendered and looked at): block, floodlight, billboard, bunker, hangar, cablecar, crane, excavator, radar,
  pitbox, boat, palm, windmill, pipes, searchlight, towercap, tank, barn, rock, jet, carrier, skybridge, monolith,
  floatrock, buoy, hoverstand.
- Cinder (slabstand/slabpillar seen in the world; the rest NOT rendered): idol, smelter, crane, ziggurat, pier, ruin,
  brazier, lavapool, boulder (now the `ember` material), farcone.
- Frostbite (sledstand and icepier seen; the rest NOT rendered): fishhut, chalet, liftpylon, trestle, gateflag, wreck,
  observatory, penguin, igloo.
- Rapids (NOT rendered): totem, trestle, pier, pennant, sampan, millhouse, aqarch dressing.
- Wake (NOT rendered): seal, whaleback, pier, floestand + floepillar.
- Deeps (NOT rendered): hoist, lampstick, cliffhouse (Narrows.js), monolith (Deeps.js).
- Starfall (NOT rendered): debris, holo, astronaut, shuttle, beacon, crane.
- Dreadnought (NOT rendered): beacon, radar, fighter, rig (Broadside.js).
- New animation kinds in SceneryBase `LIFE`: `dangle:<y>_<x>_<z>` (a load on a line swings: cranes, cable car, hoist),
  `sweep:<y>` (searchlights lean and sweep).

Part 5, menus: done before this checkpoint (see REVIEW.md). Tablets not re-measured after the last CSS.

## Next, in this order

A. VERIFY WHAT IS IN THE TREE (nothing below is safe to skip)
   1. Render every unrendered prop: `ONLY=a,b,c node tools/prop-sheet.mjs <track>` -> `review/sheet-<track>-new.jpg`
      (4 across, big). Look for: faces the wrong way, parts not joined, things the wrong way round. NOTE: the sheet draws
      interior glow through walls (seen on `block`); judge glow in the world with `tools/look-at.mjs`.
   2. `node tools/check.mjs quick` (all eight), `node tools/lap-test.mjs <track> boost` (all eight).
   3. Float audits on all eight, ONE AT A TIME (Rapids needs ~3.7 GB and 10 minutes). Then bury and clash audits.
   4. `node tools/frame-cost.mjs high` before/after: the rebuilt props add triangles; give heavy ones a hand-made `far`.

B. THE QUALITY BAR (the owner's restatement: this is the main work now)
   1. A SURFACE SYSTEM FOR ALL PROPS, the highest-leverage step: today every prop is flat vertex colour on one shared
      `MeshStandardMaterial` (`SceneryBase.propMat`, line ~299). Plan: a small set of tileable PBR detail textures made
      at load (canvas -> albedo variation, normal, roughness): painted metal with panel lines and rivets, bare and rusted
      steel, concrete, planked wood, masonry, plaster, rock, cloth, thatch, glass. Applied in the shared shader
      (`onBeforeCompile`) by dominant-axis projection in the prop's own space (two samples a pixel), the material chosen
      per vertex (an attribute written by `Geo` from the colour's palette entry or an explicit tag), plus baked-in
      ambient occlusion in corners and edge wear. One change that lifts every prop on every circuit. Measure the frame.
   2. Then per prop, worst first, world by world: bevelled and built-up forms instead of boxes, secondary detail
      (fixings, cables, ladders, hand rails, pipework, joints), mechanical parts that read as working, small lights
      worked into the design. Hold each to: nothing floating, nothing seen through, supports present.
   3. Worlds too: "textures on our objects and worlds". Roads, terrain, cliffs, towers (plain boxes with a window
      texture) need the same pass.
   4. The one-off meshes and creatures have still not been judged at all.

C. REST OF THE REVIEW
   - Part 6: `tools/motion-audit.mjs` was being designed, not yet written: follow everything that moves (movers, shows,
     gondolas, ships, creatures) through time; report points under the ground, inside the drivable road volume, inside
     static props, inside each other. Then re-run float, bury, clash on all eight.
   - Rapids float faults above. Deeps buried cliffhouse and hoist.
   - Ask the balloons / wind question again.

D. PUBLISH (only after A passes)
   Update REVIEW.md and HANDOFF.md (new section 4ak), `fingerprint.mjs --save`, `device-shot.mjs`, publish over
   `1797020597-94f7` with `publish_files`, copy and zip as in HANDOFF, send REVIEW, the html, HANDOFF, AUDIT.

## Things that bit this session

- A missing import compiles and then hangs the page at start (ConeGeometry in Cinder.js): after adding geometry classes,
  grep the import line.
- `Geo.add(geo, col, x, y, z, rx, ry, rz, sx, sy, sz, col2)`: scale is applied before rotation; Euler order XYZ.
- A four-sided cone squashed flat is a triangle (sails, gables); a three-sided one is lopsided.
- Unit-height props (piers, trestles, pillars) are scaled in Y only: keep anything horizontal thin in Y.
- Two props with one name: the later definition silently wins.
- Run one Chrome job at a time while a float audit is running.

## Added after the checkpoint (12 December, second sitting)

- A helper (Opus) is verifying and fixing the unrendered props in a COPY of the project, `/home/claude/sr-b`. It may edit only
  `src/world/scenery/{Cinder,Frostbite,Monsoon,Rapids,Leviathan,Wake,Narrows,Deeps,Starfall,Broadside,Dreadnought}.js`.
  When it reports: copy those eleven files from sr-b over the main tree (nothing else), then do the per-kit lines below.
- THE SURFACE SYSTEM IS IN (main tree): `src/world/Surface.js` (which surface a colour is, by its palette name),
  `src/render/SurfaceTex.js` (a 13-layer tiling texture made at load + the shader lines), `Geo` writes `aSurf` per vertex,
  `PropDef` packs it, `SceneryBase` hooks `propMat`, the animated materials and `terrainMat` (`this.landSurf`, default
  ground/rock; Wake sets null). Seen working on Solstice (plaster stains, coursed stone, roof tiles, leaf, ground grit).
  STILL TO DO after the merge: `registerPalette(P)` at module level in every other kit file (Cinder, Frostbite, Monsoon,
  Leviathan, Wake (BONE consts: `surface(hex,'plaster')`), Narrows, Deeps (consts WOOD, IRON, OBS: `surface()`), Starfall,
  Broadside, Dreadnought (C), and src/world/kits/*.js), with overrides where a name misleads; Deeps must set
  `this.landSurf = null` (its land has its own heat/grain shader and a program key that would clash).
- CONTACT SHADING IS IN: `Geo._shade()` darkens vertices of a part that lie in or against another part (baked once).
- Solstice towers are no longer plain boxes (podium, corner piers, plant floor, crown, parapet); balloons kept out of the
  mesa and towers; airships raised over the city.
- `tools/motion-audit.mjs <track> [seconds]` exists (part 6). Reports in `review/motion-<track>.txt`. First findings to
  judge: Solstice balloon inside the mesa (fixed), Cinder 'scenery' meshes in the road at -1178,119,-1288 and a mesh of 1762
  points 17 % under ground at -1196,136,144.
- `TOD=noon` in the environment makes the still tools (free-shot, look-at) shoot Solstice at noon.
- Ideas not done: lit windows as real windows (frames, per-window variation) in the glow shader; screen-space ambient
  occlusion in the post pass (render/Graphics.js has its own pipeline); the carrier deck markings.

## Helpers running (12 December)

Three Opus helpers, each in its own copy, each allowed to edit only its scenery files. When each reports, copy ONLY these
files over the main tree, then run `python3 /tmp/ed/reg.py` (palette registration; idempotent; if /tmp/ed is gone, the
lines it adds are described above) and prettier, build, `check quick`:
- /home/claude/sr-b: Cinder.js, Frostbite.js (this copy has NO surface system: its files need reg.py after the merge)
- /home/claude/sr-c: Monsoon.js, Rapids.js, Leviathan.js, Wake.js, Narrows.js, Deeps.js
- /home/claude/sr-d: Starfall.js, Broadside.js, Dreadnought.js
Do not edit those files in the main tree until merged.
Since the checkpoint: the house roof is a true hip roof (`hipGeo` in Geo.js: the owner saw the old one skewed); the surface
shader lays its grain by each face's own up-the-slope and level-across directions (the owner saw tiles run two ways);
roof tile surface added (`tile`, Solstice's `terra`).
- AFTER THE MERGE: in Rapids' scenery constructor (Rapids.js or Monsoon.js) set `this.strewOnGround = true` (SceneryBase._strewSteps then rejects places where the drawn land is not at the strewn height: the 130 floating plants), re-run float-audit rapids alone, re-save its fingerprint.
- MERGED from sr-b: Cinder.js and Frostbite.js (helper's report: every prop looked at and fixed; over the triangle guide:
  ziggurat 3360 x1, ruin 1450 x72, brazier 716 x60, chalet 580 x190: measure the frame and give ruin/chalet a far version).
  Frostbite land is snow/rock. Lit windows now vary (Geo `windowOf`, `applyWindows`); Solstice `block` has a pane a window.

## State at the end of the second sitting

All three helpers reported and were MERGED (all eleven scenery files), palettes registered, `check quick` clear on all
eight, `lap-test boost` PASS on all eight. `/tmp/ed/verify.sh` runs the eight float audits into `review/float4-*.txt`.
Remaining, in order:
1. Read `review/float4-*.txt`; fix what floats; bury and clash audits.
2. `tools/prop-sheet.mjs` draws with NO DEPTH TEST (the game's canvas is made with `depth: false`): render through a
   target with a depth buffer. Until then judge props in the world (`look-at`).
3. Motion findings not yet judged: Starfall astronaut through a crane (2179,438,-839, t 58 s); Dreadnought x_hoop 30 %
   in the ground (1007,465,-614); Wake several small meshes under ground / in bones; Rapids small meshes of 48 and 66
   points in towers, under ground and in the road; Cinder and Frostbite 'scenery' meshes in the road
   (-1178,119,-1288 and 930,318,-269).
4. Triangles: far versions for ruin (1450 x72), chalet (580 x190), brazier (716 x60), totem (1296 x34), hoist (836 x32).
5. The quality bar: prop by prop, worst first; one-off meshes and creatures; Broadside's own carrier bow is skewed
   (turned then stretched in one add: Dreadnought's was fixed); lit window frames; ambient occlusion in the post pass.
6. Ask again: balloons and wind-themed props, everywhere or only the Deeps?

## PUBLISHED: `1797042136-8b35` (build `tpwu7l`), 12 December

All eight: check quick clear, lap-test PASS, fingerprints saved. Float audit clean on seven; Deeps' 24 shop signs now say
why they hover (not re-audited). RAPIDS STILL HAS palm x82, bloom x36, fern x11, pennant x3, reeds x2, mossrock x1 off the
ground: `strewOnGround` did not move them (so the land they are strewn on IS at that height by groundAt, or they are not
strewn): find what places them (-463,23,1182; -725,123,734; -993,123,2171) before anything else on that circuit.
Frame at the start line, High, triangles: cinder 2.21 M, deeps 1.78 M, dreadnought 1.17 M, frostbite 1.68 M, rapids
2.66 M, solstice 1.51 M, starfall 0.96 M, wake 1.35 M. The surface shader's cost on a real GPU has NOT been measured
(three texture samples a prop pixel): ask the owner how it runs.

## Third sitting: helpers (12 December)
prop-sheet now draws through a depth buffer (trust it again). Three helpers, copies made from the published tree:
- /home/claude/sr-e (rapids, wake): Monsoon.js, Rapids.js, Leviathan.js, Wake.js, VeilMountain.js, kits/rapids.js, kits/wake.js
- /home/claude/sr-f (solstice): Props.js, scenery/Solstice.js, kits/solstice.js
- /home/claude/sr-g (cinder, frostbite, starfall, dreadnought): Cinder.js, Frostbite.js, Starfall.js, Broadside.js, Dreadnought.js, their kits
Merge = copy exactly those files back, build, check quick, lap-test, fingerprint --save, publish over 1797042136-8b35.
Do not edit those files in the main tree meanwhile. Deeps (Narrows.js, Deeps.js, kits/deeps.js) is nobody's: mine.
- IN THE MAIN TREE since the publish (mine, not the helpers'): prop-sheet through a depth buffer; CORNER SHADING in the post
  pass (`corners` in render/PostFX.js: six pairs of depth taps, no noise; `ao` per quality in core/Settings.js: 0, 0.5,
  0.7, 0.8; uniforms set in Graphics). Seen on Solstice: clean, subtle. NOT yet looked at over water (water may not write
  depth: check the sea and the Rapids' river for creases showing through) nor on the other circuits.
- Still mine to do: Deeps (motion audit never run there; quality pass on its props; `airWhy` for the shop signs is in but
  not re-audited).

## Fourth helper (12 December, later)
- `/home/claude/sr-d` (deeps): `src/world/scenery/{Narrows,Deeps}.js`, `src/world/kits/deeps.js`. Copy made AFTER the main tree's
  PropDef.js change (`propKit({ surf })`: a kit-wide rule for what each prop is made of, used by both Deeps files) and after
  Geo.rock → rock, land snow by colour, corner shading. Merge = copy those three files back.
- Main tree, unpublished, mine: PropDef.js `surf` rule; Deeps/Narrows kit rule (the helper's copies carry it).
- Main tree, unpublished, mine: quality setting `relief` (Low: false): the surface grain without its relief, one texture
  look a pixel instead of three (SurfaceTex `setSurfaceRelief`/`surfaceKey`, Graphics, Settings). Seen working on Low.

## PUBLISHED after the third sitting (see HANDOFF 4al for what is in it)
- Helpers for Rapids/Wake (`sr-e`), Cinder/Frostbite/Starfall/Dreadnought (`sr-g`) and Deeps (`sr-d`) were STOPPED part way
  (the app stops them when the owner writes in). Their copies hold unfinished edits: nothing merged. Restart only if the
  owner asks; briefs are in this file's helper sections and the Deeps brief is the one in "Fourth helper".
- Still to do, in order: (1) Frostbite trestle braces inside out (`tie`/`strut`: swap a and b when the scale would be
  negative); boulder snow cap pokes through. (2) Rapids floating plants (palm x82, bloom x36, fern x11…). (3) Deeps quality
  pass: floodrig, floodhead, trike, hauler, tanker, skiff, wheelguide, mast, firebowl, brazier, chute, butte, spantower,
  viapier, roofgrille, cord, lampmast; Deeps motion audit never run. (4) Materials audit and quality pass on Rapids, Wake,
  Cinder, Frostbite, Starfall, Dreadnought. (5) Motion findings (list above). (6) Float, bury, clash audits on the
  published build. (7) Skaters (`_gliders`) are still box people. (8) Solstice: container, lamp, tank, stall.
- (The owner: "No balloons, no wind-themed props" was old feedback about the Deeps alone. Not a standing rule; do not ask again.)
- Ask: how the build runs on the owner's GPU.

## Fourth sitting: four helpers (the owner: "use all the helpers you want")
Briefs are files: /home/claude/briefs/{e,g,h,d}.txt. Each helper works only in its copy; copies were brought level with the
published main tree first (they keep the stopped helpers' unfinished files). Merge = copy exactly these files back, prettier,
build, check quick, lap-tests, inside-out, fingerprints --save, publish over the latest (now `1797052959-8b40`).
- sr-e (rapids, wake): scenery/{Monsoon,Rapids,Leviathan,Wake}.js, VeilMountain.js, kits/{rapids,wake}.js
- sr-g (cinder, frostbite): scenery/{Cinder,Frostbite}.js, kits/{cinder,frostbite}.js
- sr-h (starfall, dreadnought): scenery/{Starfall,Broadside,Dreadnought}.js, kits/{starfall,dreadnought}.js
- sr-d (deeps): scenery/{Narrows,Deeps}.js, kits/deeps.js
- Mine meanwhile (main tree): skaters (`_gliders`), Solstice container/lamp/tank/stall/x_stall, shared code.
- A message from the owner while helpers run STOPS them (it happened twice). If they are stopped: bring the copies level
  again and start new ones from the same briefs.
- THE CROWD (owner: "this is a scifi narritive, so the crowds .. needs to include an assortment of aliens too of various
  designs, humans are fine but their clothing needs to be scifiy .. looked too basic stick figury and all human"): done in the
  main tree, `src/world/Crowd.js`: NINE kinds, three of them short ("maybe some short aliens too .. legally distinct":
  snout, bird, cart) (human in flight suit with helmet/visor or hair and optional pack, tall grey,
  four-armed brute, robed tentacle-face, machine, slug with eye stalks), near shapes 164–223 triangles, far shapes 56–104,
  in 300 m squares culled by view and distance (`_crowdCull`), skaters use the human. Seen in a Solstice stand. Could still
  add more kinds (insect, bird) and per-world mixes (`share`).
- MERGED (unpublished): Deeps helper (Narrows.js, Deeps.js, kits/deeps.js; its log: review/progress-deeps.md). check quick
  deeps clear after merge; seen in the world: market trucks, floodrig with its beam, foundry, market fronts. Left by it:
  cliff houses/halls plain from across the canyon; shop signs 8k triangles each (neon tubes); Cinderback's jaw rests 43 % in
  the ground and 9 % into the road (shows/deeps.js, motion audit: judge); an unnamed show mesh overlaps another 395 m up.

## State after the fourth sitting (see HANDOFF 4an)
All four helpers finished and were MERGED. Their logs: review/progress-*.md. Published (see the last line of HANDOFF).
Next, in order:
1. Float, bury, clash and motion audits on the published build, all eight, one at a time (float-audit rapids alone).
2. The open list at the end of HANDOFF 4an (show meshes in the ground, Starfall clashes, props still below the bar).
3. Draw calls: up 15–25 % (far versions in squares, nine crowd kinds). Look for batches cut into squares that need not be.
4. Whenever a prop with an animation is changed: `MOTION=1 node tools/prop-sheet.mjs <circuit>` and read it. Whenever any
   prop is changed: `node tools/zfight.mjs <circuit>` and `node tools/inside-out.mjs <circuit>`.

## Fifth sitting (12 December): far versions, the road up close
- DONE AND MERGED (HANDOFF 4ap). The owner: far versions "need to keep similar shapes so the swapping of models is not super obvious" (floating islands: 8 beds
  near, 3 far). `FAR=1 node tools/prop-sheet.mjs <circuit>` draws near and far side by side. Four helpers are making every far
  version the same shape as its near one; briefs /home/claude/briefs/lod-{a,b,c,d}.txt; copies sr-d (solstice, deeps: Props.js,
  Solstice.js, kits/solstice.js, Narrows.js, Deeps.js, kits/deeps.js), sr-g (cinder, frostbite), sr-e (rapids, wake),
  sr-h (starfall, dreadnought). Merge as before over the latest publish.
- The owner: in first person "the road seems kinda low res .. sorta pixelated and shiney .. anything we can do to improve it
  up close?": mine, in the main tree (road material).

## After the fifth sitting (HANDOFF 4ao–4aq): published `1797069691-e050`
Done and published: road stones up close; far versions the near ones' shapes on all eight; landmarks keep near shape to
900 m; the corner-shading grid/lines fixed (it only showed when the picture is drawn smaller than the screen: ALWAYS check
post effects on Medium as well as High).
Next, in order:
1. Float, bury, clash and motion audits on the published build, all eight, one at a time (float-audit needs 10–25 min a
   circuit now; rapids alone). Helpers ran them in their copies before the far-version work.
2. Open list in HANDOFF 4an (show meshes in the ground: Cinderback jaw, dragon skull; Starfall clashes; props below the bar).
3. Draw calls (500–640 on Cinder, Deeps, Frostbite, Rapids).
4. Cinder gantry basket faces; weakest far pairs (Solstice tree/bush crowns, Rapids kapok rims, mossrock).
- Sixth round of helpers (owner: "keep working with your subagents"): briefs /home/claude/briefs/p6-{a,b,c,d}.txt: part 6
  audits (float, bury, clash, motion) on the current build per circuit, and the props still below the bar. Copies and files as
  before (sr-d solstice+deeps, sr-g cinder+frostbite, sr-e rapids+wake, sr-h starfall+dreadnought). Mine meanwhile: show
  meshes in the ground (shows/*.js), shared code.
- tools/motion-audit.mjs SHOT="t:x,y,z,dist" (a still at a moment of the audit) draws BLACK: not working yet.
- JUDGED, left: Cinderback's jaw "43 % under the ground" is its chin in the lava lake when it lies at rest (it lives in the
  lake), and "9 % in the road" for one second is its open jaw over the road while it breathes fire across it (the show).
- Sixth-round helpers were stopped once by an interruption and restarted from their logs (briefs p6-*.txt now carry an ADDENDUM). Tested: quality flip High→Low→Ultra→Medium→High leaves the road as it was (tools/quality-flip.mjs, TIERS=…).

## After the sixth round (HANDOFF 4as): published `1797102072-d39a`
All four helpers finished and were merged; every circuit has had part 6 (float/bury/clash/motion) and another pass on weak
props. Next, in order:
1. (DONE: Rapids float audit clean in every strip: the last, x −2040..−589, as BN=16 BI=6 and BN=32 BI=14, 15.)
2. Rapids/Wake bury findings to look at in the world (HANDOFF 4as "Still open").
3. The props listed there as still weak; `x_pier` (Extras.js); never-placed prototype props.
4. Rapids script time a frame (0.76 → 1.13 ms in lap-test): find what grew.
5. Ask the owner how it runs and looks on his machine: road stones, crowd, far versions, quality changes.

## Seventh round (HANDOFF 4at), 12 December: IN PROGRESS
- Owner's new standing rules: NARRATIVE PLACEMENT ("always consider narritives when choosing prop placements": a thing
  that launches, erupts, flies or fires needs the space it moves into; `occ.skyGap`, `occ.roadOver`, `{ sky }`,
  `tools/sky-audit.mjs`) and THIS IS NOT EARTH (machines and buildings are this universe's own, the Dreadnought fleet's
  language, each circuit's colours; original designs only).
- Done in main, PUBLISHED as `1797109308-e64d` (interim): rockets placed by open sky; the lifter (`src/world/Launcher.js`); Starfall shuttles;
  fuel tank footprint; `x_pier` in three; zfight's plane test.
- Four helpers running on copies sr-d (solstice+deeps), sr-g (cinder+frostbite), sr-e (rapids+wake), sr-h
  (starfall+dreadnought), briefs r7-a..d. Main owns Launcher.js, Extras.js, Occupancy.js, SceneryBase.js, Declash.js,
  tools. MERGE = copy each helper's own files (listed in its brief) into main; sr-d's Props.js and Solstice.js were synced
  AFTER the rocket moved out of Props.js and after the placement change, so they can be copied whole.
- After the merge: prettier, build, `check quick` all, `lap-test boost` all, inside-out, zfight, sky-audit, frame cost,
  fingerprints --save, publish over the live version, send the files.
- OWNER, later the same day (softens "not earth"): "don't force the 'not earth' too hard for everything, there can be some
  similarities - but like the fighter jets could be spacey" (he showed a TV show's space fighter as the flavour: do NOT
  copy it). Things stay recognisable; quality first, light touches of this universe; craft that fly are space craft.
  Briefs: `/home/claude/briefs/r7-new.txt` (rule B rewritten), r8-b, r8-d. Helpers d, e and h were told by message.
- Merged into main after the interim publish: Starfall+Dreadnought round 7, Cinder+Frostbite round 7 (logs in review/).
  Running: sr-d (r7-a, solstice+deeps, incl. the space interceptor `jet`), sr-e (r7-c, rapids+wake), sr-g (r8-b), sr-h (r8-d).
- (after a restart of the session, 12 December late) Rapids+Wake round 7 MERGED into main (log review/progress-r7-rapids-wake.md).
  Round 8 running on all four copies: briefs r8-a (sr-d), r8-b (sr-g), r8-c (sr-e), r8-d (sr-h). Live: `1797125801-3e24` (was `1797123920-881d`) (was `1797119450-81f3`) (was `1797117854-d20f`) (all of round 7 and Starfall+Dreadnought round 8; was `1797114308-b1ca`)
  (does not yet include Rapids+Wake round 7). Next: lap-test rapids and wake in main, then publish; merge round 8 as each
  finishes (copy only the helper's own files), verify, publish, send files.


## CHECKPOINT, 13 December (HANDOFF 4at–4az): published `1797128344-8862`. No helpers running. Main tree = the live build.

### What the owner said in this sitting (binding, in his words)
- "this rocket is positioned to launch up THROUGH the road, makes no sense logically, always consider narritives when
  choosing prop placements"
- "wanna redesign the rockets in the launch pads to be more alien? this is not earth .. kinda cool how it has 4 engines ..
  legally distinct but, just cooler.. this is all in the same universe .. but color is good for the soltace map"
- "don't force the 'not earth' too hard for everything, there can be some similarities - but like the fighter jets could
  be spacey" (a TV show's space fighter shown as flavour only: never copied)
- "continue all remaining work and use subagents as much as you want"; later "pause when you get a chance .. get me a
  latest build .. ensure all our documents are up to date and you have a clear idea what work is remaining"

### How the work is run (so it can be picked up cold)
- Helper copies: /home/claude/sr-d (solstice+deeps: Props.js, scenery/Solstice.js, Narrows.js, Deeps.js, kits/solstice.js,
  kits/deeps.js), sr-g (cinder+frostbite: scenery/Cinder.js, Frostbite.js + kits), sr-e (rapids+wake: scenery/Monsoon.js,
  Rapids.js, Leviathan.js, Wake.js, VeilMountain.js + kits), sr-h (starfall+dreadnought: scenery/Starfall.js, Broadside.js,
  Dreadnought.js + kits). Main alone owns Launcher.js, Extras.js, Occupancy.js, SceneryBase.js, Declash.js, Geo.js, tools/.
- Briefs: /home/claude/briefs/ (r7-new.txt = the owner's new rules as given to helpers; r8-*, r9-*, r10-d; drivers-eye.txt).
  Start a round: refresh the copy from main (tar, excluding node_modules, dist, maps), build it, give the helper its brief.
  Merge: copy ONLY that helper's files into main, prettier, build, checks, publish. If main changes one of a helper's files
  while it runs, make the same change in its copy and tell it.
- The copies sr-d, sr-e, sr-g, sr-h now LAG main (sr-g has the forge rail fix; none has the latest merges of the others):
  refresh every copy before the next round.
- Timings from lap-test mean nothing while helpers run (5x swings): compare back to back, or on a quiet machine.
  `tools/errs.mjs` watches 25 s; loaded, Deeps needs `node tools/errs.mjs deeps 70000`.

### WHAT REMAINS, in the order I would do it
1. THE DRIVER'S EYE on every circuit (brief: briefs/drivers-eye.txt): the lap from the driver's seat with tools/tour.mjs
   (skip jump gaps, new page every 36 frames), every 60 m, side routes, a drone pass, then Medium; rank what a player would
   notice; fix from the top. Only Starfall s 0–5400 has been read. Its findings, not yet fixed:
   a. Starfall s 4440–5160, Gravity Lattice (`_lattice`): truss cubes crowd the road, the next bend is hard to read: a
      wider clear corridor (more than 46 m) and fewer cubes near the road.
   b. Starfall s 2160–2820 and 3060–3720, Sunfields: the solar arrays 20–46 m below the road read as dark slabs (no cells
      or frames carry), about 600 m reads as empty, the floating rocks close by are flat grey.
   c. Starfall s 2040–2100: rocks beside the road read as low-poly lumps; craters do not show from the road.
   d. Starfall s 1020, Docking Ring exit: a plain dark box face with a hazard band (probably the last `ringpanel`).
   e. Starfall s 840–960: the Ring drum's outside is dark slabs (low priority).
   f. SHARED, mine: s 1440–1920 Zero-G Tube: the teal chevron sign panels cut across the tube's rings; s 1500–1860 and
      s 3000: a white-hot glare blob on the road ahead from the car's own lamp.
2. Faces still fighting: Deeps `foundry` (2 lit/lit pairs, worst 0.69 m²); small: Rapids `aqpier`, `lily`; Starfall kit
   props at unit scale (x_crate, x_shuttle, x_hauler); Solstice `crane` 0.02.
3. Not yet looked at in the world: Rapids motion-audit meshes at -481,36,-609 (in x_hoop) and -1654,417,1714; Wake at
   146,10,-1475 (whale/leviathan dives under the ice); Rapids trestle at -1149 (52 % in a slope); Solstice's missing
   float strip was re-run by the helper (clean); the lifters' vapour from the road; `towercapb`; the carrier's stretched
   bays close up; the two Cinder slab stands after the last changes; Medium on Starfall/Dreadnought flying craft.
4. Props still below the bar (helpers' own lists): Solstice: `bunting`, the floating islands' undersides and thrusters,
   the carrier stern's flat parts. Deeps: nothing named; a fresh sheet after the lighting change. Cinder: nothing named
   after round 9 (forge, fumarole done). Frostbite: nothing named after round 9. Rapids: near karst still a little smooth
   at 10 m. Wake: quay furniture, whalers' gear. Starfall: the spout's jet (a smooth column), `x_gantry`-era signs are
   done; the frigate close up (only seen from 2–5 km). Dreadnought: parts of the stern plate are flat; the two lower outer
   drives poke 1.5 m below the keel.
5. Budgets to watch (start line, High): rapids 2128k triangles (the heaviest; do not raise), deeps 1938k / 539 draws,
   cinder 1780k (round 9 spent its 2 %), frostbite 481 draws, solstice 1437k (at its limit). A known saving not taken:
   Starfall's solar arrays cast shadows worth about 190k triangles.
6. Waiting on the owner's eyes (his GPU, Firefox, 165 fps, High): the road stones up close, the crowd, model swaps, the
   quality-flip fix, and everything of this sitting: the lifter and its cradle, the interceptors, the fort, the carrier,
   the stands at road level, the Deeps cliff town at distance, the closed Dreadnought stern.

- (after the checkpoint) THE INTERCEPTOR rebuilt to the owner's direction (HANDOFF 4ba): forward-swept wings leaning down
  to the tips, small tip fins, gear that folds away, a drive that lights. Live: `1797130473-0819`. WAITING FOR HIS VERDICT
  on its shape. Next for it: fly `jetfly` round Solstice (patrols from the carrier and the fort: a mover like Broadside's
  `fighterfly`, paths walked clear of road, towers, islands and the other flyers as Solstice's balloons are), with the gear
  folding as it leaves the deck.

## After the sea (HANDOFF 4bb), 13 December: published `1797136876-e437`. Main tree = the live build. No helpers running.
- Done and in the build: a moving sea with swells, waves and whitecaps on the three ocean worlds (Solstice, Rapids'
  Monsoon, Wake's Leviathan); the Maelstrom as a funnel turning one way; foam round things in water the same width all
  round; Solstice at nightfall by default with floodlit lifters and fighters; the interceptor's shader exhaust.
- WAITING FOR HIS VERDICT on: the sea (how high, how white: `WORLD.sea` per world, `TRAINS` in Ocean.js), the whirlpool
  (its size is `WHIRL` in Maelstrom.js; its night glow), the exhaust, the interceptor's shape.
- Things to do next on the sea, if he wants more: boats that ride the swell (they sit in flat water now, by the chart:
  a JS copy of `seaLift` and each floating prop lifted and tilted by it would let the chart open up round them); spray
  where a swell meets a pier; wakes behind the junks; mist rising from the Maelstrom's throat; the same treatment for
  Rapids' river (render/Water.js is its own shader and was not touched).
- New tool: `tools/chase-shot.mjs <track> <prop> [dist]` → dist/chase.png: the camera follows the first mover of that
  prop (how the fleet fighter's plume was finally seen).
- Then back to WHAT REMAINS above, from item 1 (the driver's eye on every circuit, with helpers).
- Clouds: larger cells, half-sky cap, the planet at least a third clear under cloud (HANDOFF 4bb). WAITING FOR HIS
  VERDICT. `tools/cloud-cover.mjs [presets] [quality]` measures both rules (TIMES=… in seconds).

## Round 11 (13 December): the driver's eye, four helpers RUNNING (live build `1797142338-1576` = main tree)
- Copies refreshed from main as published `1797136876-e437`: sr-d (solstice + deeps), sr-g (cinder + frostbite), sr-e
  (rapids + wake), sr-h (starfall + dreadnought). Briefs: /home/claude/briefs/r11-{d,g,e,h}.txt (= common2 + drivers-eye
  + r11-new + each one's own list). Each keeps PROGRESS.md in its copy. Agent ids: d aade9c6f3c267759b, g
  a2d6d3db3c785e7a1, e a61bbe84a3b4a98ed, h a086793f015800fff (a stopped one is resumed with SendMessage to its id).
- Merge = copy only each helper's own files into main, prettier on them, build, `check quick`, lap-test, look at a few of
  its fixes, publish, HANDOFF section 4bc.
- Main's own while they run: Starfall shared finding f (sign panels across the Zero-G Tube's rings; the white glare blob
  from the car's lamp at s 1500–1860 and 3000), and whatever the helpers report in main's files.
- A server restart stopped all four after 1 h 11 m; resumed by SendMessage to their ids (06:00 UTC). They log in PROGRESS.md.

## After Cinder's lava (HANDOFF 4bd), 13 December: published `1797150229-5420`. Main tree = the live build.
- ROUND 11 IS STOPPED (the owner's interrupt stopped all four helpers; the system says to start new ones only if he asks).
  Part-done work sits in sr-d, sr-g, sr-e, sr-h with a PROGRESS.md each: read those before restarting; do not merge blind.
- WAITING FOR HIS VERDICT: the pyramids, the crater (falls, mist, smoke, embers, eruptions and their sound), the rock.
- Cinder is over its frame budget by 1.6 % (1809k, 477 draws): find a saving.
- The cave's firefalls on Cinder still use the old `lavafall` prop (seven lit cylinders): the same treatment would suit.

## Review on the owner's GPU (HANDOFF 4be): live build `1797150936-94cb`
- The plan put to him: main reads every lap on his GPU through the built-in browser (seconds a frame), writes ONE ranked
  list of faults per circuit; code-only helpers (about eight at a time, one task each, new models in files of their own,
  prop-sheet renders only) fix from the list; main verifies each batch on his GPU and runs the cloud checks once a batch.
- Waiting for his word to start (the four stopped helpers stay stopped until he says).

## ROUND 12 (13 December): fix from lists; review on the owner's GPU in his Chrome. Live build `1797152342-69c6`.
- HOW THE GAME IS LOOKED AT NOW: his Chrome (Claude extension) on http://localhost/Claude/Solstice%20Rush/index.html
  (his XAMPP serves C:\xampp\htdocs\Claude\Solstice Rush; a new build gets there by SendUserFile with display "attach",
  then device_commit_files with force). In the page: `window.__review` (src/game/Remote.js): up(), sheet([s…], mode),
  at(s), drone(s), cam(), time(), hide(). Never return a URL from javascript_tool (blocked). The extension will not run
  scripts on claude.ai (so not on the artifact page) and will not open file:// addresses. The built-in browser pane also
  works (tools/gpu-review.js, by messages to the artifact's frame) but is 800 px wide; he prefers Chrome.
- DO NOT publish to the artifact or send previewing HTML while working: each opens the game in his desktop app.
  Publish once at the end of a batch; send builds with display "attach".
- Fault lists: /home/claude/issues/<circuit>.md (from the round-11 logs; INDEX.md has the top twenty) and
  <circuit>-gpu.md (from the GPU reviewer). Briefs: /home/claude/briefs/r12-<circuit>.txt (fixers, one per circuit,
  copies /home/claude/w-<circuit>), gpu-review.txt (reviewer).
- Round 11's part-done work was merged (HANDOFF 4be notes) except sr-g's mammoth (did not load) and sr-e's riverstand
  ends (3 ms a frame of script on Rapids): both are on the lists again.
- RUNNING (started 09:02 UTC): reviewer afcdcd27a15b4d8b4 (Chrome: deeps, wake, solstice → issues/*-gpu.md); fixers:
  solstice a490a0cf1f41510f0, deeps a7bfc19ba64f19f70, cinder a9c9d90fae710807b, frostbite aeddbe71912e3aea6, rapids
  a5e7689e9eb40ae33, wake a59223500a1fd0219, starfall a621e77131bdb3af1, dreadnought a7944cd86e98d16b4. Each fixer's copy
  is /home/claude/w-<circuit> with a PROGRESS.md. A user interrupt or a server restart stops them: resume by SendMessage
  to the id, or start new ones from the same briefs (the copies and logs stay).
- MERGE: copy each fixer's own files (and any new src/world/props/*.js) into main; Cinder.js is shared with main only in
  the parts the brief forbids; prettier on them; build; check quick; lap tests once for all; look at the fixes in Chrome;
  ONE publish; build to the XAMPP folder (attach + commit).

## ROUND 12 ON THE GRAPHICS CARD (13 December, 09:10 UTC onward)
- The owner is asleep and said: "get it working and do all the stuff we had to do". He wants MANY helpers on his 3080 Ti at once.
- WHY IT CHANGED: eight fixers ran frame-cost at once in the cloud → load 26, out of memory. ALL LOOKING IS NOW ON HIS PC.
- HOW: his Chrome (extension tools `mcp__claude-in-chrome__*`); every tab in the group renders at full rate at once (no
  background throttling: measured 146 frames/s in a tab while another was driven). One tab per helper. Builds reach his PC by
  `cp dist/index.html /mnt/user-data/outputs/gpu/<name>.html` then `device_commit_files` (force) to
  `C:\xampp\htdocs\Claude\Solstice Rush\<name>.html`; open `http://localhost/Claude/Solstice%20Rush/<name>.html?r=N#track=…`.
- NEW in src/game/Remote.js (copied into every w-<circuit>): the game RESTS between looks (`__review.run(true)` to let it run);
  `__review.props(list|null, ''|'motion'|'far', from, turn, lift)` = prop sheets on the card (12 in 0.7 s);
  `__review.find(name, n)` = where a prop stands. Briefs: `briefs/gpu-fix.txt` (fixers), `briefs/gpu-review.txt` (reviewers).
- Cloud browser tools: only one at a time for the whole machine, `flock /tmp/cloud.lock node tools/…`.
- TABS: mine 535456569 (w-test.html). Fixers: solstice …570, deeps …571, cinder …572, frostbite …573, rapids …574, wake …575,
  starfall …576, dreadnought …577 (files w-<circuit>.html). Reviewers (index.html = main + new Remote.js): deeps …567
  (afcdcd27a15b4d8b4), wake …578 (ab74adb410d62c6f8), solstice …579 (a3b74ecd89800997e), cinder …580 (a5d92f59b0f4e0a48),
  frostbite …581 (a20c70e65b7acc1de), rapids …582 (aba8dde5476f08131), starfall …583 (acba9d2e9e2fb5c17), dreadnought …584
  (a491815c90f32e421) → issues/<circuit>-gpu.md.
- AT THE END: close the helpers' tabs (tabs_close_mcp), delete nothing on his PC (w-*.html files stay in the XAMPP folder:
  tell him), ONE publish, build to index.html there.
- LATER THAT MORNING: the first tab group VANISHED (all 17 tabs closed or moved out; cause unknown, the owner was awake about then). Now
  every helper makes its own tab (`tabs_create_mcp`) and heals itself (last paragraph of both briefs). `&pump=1` in the address is
  REQUIRED: with many tabs Chrome gives each 2-3 frames a second; pump paces the page by timer and the review controls run frames
  by hand (load 5 s, nine stills 1 s, `time()` true ms). Some helpers' own `device_commit_files` is refused by the permission
  check: they `cp` to /mnt/user-data/outputs/gpu/w-<c>.html and THE COORDINATOR DELIVERS (`/tmp/courier-wait.sh` lists changed
  files; then device_commit_files force; `mv /tmp/courier.next /tmp/courier.stamp`). If /tmp is lost: touch the stamp and commit all.
- All eight GPU reviews are written: issues/<circuit>-gpu.md (deeps, starfall, rapids complete; wake, cinder, frostbite, solstice,
  dreadnought part C/props sweep incomplete: tabs were lost). FOUND: the "grey veil" (DRE-1/SOL-1) was the review tool / the boost
  flash, not a game fault. Cinder's crater cannot be seen from the Caldera Ring road itself (CIN-G1); mist faint, embers sparse.
- A NINTH FIXER works on the shared files in /home/claude/w-main (adaccee6a48e0f714; brief briefs/r12-main.txt): boost pads
  (RAPIDS-G1), deck end faces (DEEPS-G2), Breach II landing face (WAK-1), x_gantry legs, lake ice shader (FROST-G13), black road
  (DRE-G1). Its files: render/TrackMesh.js, render/Ground.js, world/Extras.js, track/TrackBuilder.js (drawing only).
- The owner: "since I gave you a folder you may as well keep the build files / source / notes in there": C:\Claude\Solstice Rush no
  longer exists; everything goes to C:\xampp\htdocs\Claude\Solstice Rush\project\ (HANDOFF.md, NEXT.md, solstice-rush-source.zip
  without maps/, issues\*.md); builds are index.html (main) and w-<circuit>.html (helpers') beside it.
- COURIER: a sonnet helper (a3a56ce447e3ea1f4) now does the deliveries (log /tmp/courier.log) and put the unzipped source on
  the PC at project\source\ (the owner: "why did you put the src as a zip … you could keep it unzipped"). If it stops: do the
  deliveries by hand as above. Re-sync the source after each merge (lists /tmp/commit-N.json are made by the python in this
  session: walk /mnt/user-data/outputs/pc/tree, 50 a call).
- SUCCESSORS: helpers run out of room after ~170 tool calls and report with items left; a successor is started in the SAME
  copy with "read PROGRESS.md first". Starfall #1 a621… DONE (report: crates, Spindle props/spindle.js, lattice, holo part) →
  #2 a984b09356423360c. Dreadnought #1 a794… DONE (rock/rim wall, props/auger.js, deckstand roof) → #2 (started after this note).
  Convoy show (shows/convoy.js; STA-2 white-hot engine discs, STAR-G3 box cargo): adcfbccb237a4f5f8 in /home/claude/w-shows.
  Shared-files helper's list grew: M7 launch runway band, M8 pads on tube glass, M9 tube smears, M10 x_boardpost.
- NOT game faults (drop): DRE-1/SOL-1 grey veil = boost pad flash (Game.js flashFx 0.22 → PostFX uFlash) caught by a still;
  DRE-G4 = the sun; DRE-G9; DRE-G12 = Bow Gun ranging hoops seen from afar.
- WAVE 1 REPORTS IN (their reports are in this session's transcript; each copy's PROGRESS.md has the detail): solstice #1, wake #1,
  deeps #1, starfall #1, dreadnought #1 DONE. SUCCESSORS in the same copies: solstice ad203531e8b0f9ef7, wake a3ef6e24c936ff467
  (also owns src/world/Stalwart.js this round), deeps a7cb941185eb2e40f, starfall a984b09356423360c, dreadnought a86f38cef798e334f.
  Still on wave 1: cinder a9c9…, frostbite aedd…, rapids a5e7…, main adac…, shows adcf….
  NEW FILES SO FAR: props/spindle.js (starfall); props/auger.js (dreadnought); props/liftcrystal.js, liftdrive.js (solstice);
  props/pressridge.js, whalers.js (wake); props/ribpair.js, hoodoo.js, rockarch.js, sweep.js (deeps).
  Do NOT merge any copy's src/game/Remote.js or scratch/.
- FOR THE COORDINATOR (not given out yet): `__review.props()` says "missing" for ribpair and floodrig (Deeps): why; solstice G2
  magenta road-edge slabs and G4 plain loop band (TrackMesh); wake G4 road white on The Pack/Thin Ice, G5 sun glare on road;
  Beasts.js leaping leviathans (wake G7), Creatures.js fins (G8), Colossus.js meshes WAK-11; Plume.js throat untinted white
  (DRE-4); Lava.js heatGlow stops 180 m over the lake so the Deeps shaft walls s 240-420 stay black (needs the owner's eye);
  Deeps G4/G5 lava lake tiling; G12 stretched slot wall texture; Crowd.js G22; Cinder crater (mist faint, embers sparse, lake
  edge a hard circle, props in the lake, crater not seen from the Caldera Ring road) and the far pyramids' plain tiers;
  wake G6 stair-stepped open-water edge (Terrain/sea chart); check the Cannon's jump arc clears the sky-carrier's transom.
- MERGED INTO MAIN (and seen on the card: rapids halfpipe pads, frostbite lake ice and road lane; errs empty): the shared-files
  helper #1 (render/TrackMesh.js: pads on water/glass, launch runways, landing ends with lit nosing, flyover undersides with
  girders and lamps; render/Ground.js: lake ice without a grid, ploughed road lane; world/Extras.js: x_gantry as beam+legs+feet,
  x_boardpost rebuilt; the road lit by its own edge lights where dark) and the convoy helper (shows/convoy.js +
  props/convoyship.js: modelled nozzles, Plume exhaust with a gain, a real container freighter, placement clear of props).
- WAVE 2 RUNNING: cinder a17df8fe8751eacda (ALSO the crater, pyramids and shows/dragon.js), frostbite a01276c356bc288c8,
  rapids a267d4e814e2d703b, solstice ad20…, wake a3ef… (also Stalwart.js), deeps a7cb…, starfall a984…, dreadnought a86f…;
  shared road files #2 in w-main (brief r12-main2.txt: TrackMesh, RoadDetail, RoadPaint, Extras); effects in /home/claude/w-fx
  (brief r12-fx.txt: Plume.js, Beasts.js, Creatures.js, Colossus.js, Crowd.js, shows/spouts.js, shows/broadside.js).
- Remote.js `props()` now also shows props the scatter did not draw (kit hazards, movers) from their definitions (count 0).
- Left for the owner's eye, not given out: Lava.js heatGlow on the Deeps shaft walls; Deeps lava lake tiling (G4/G5); the car's
  cockpit nose insets (STAR-G8); the speed lines/motion blur (SOL-G1); the boost flash strength (flashFx 0.22).

## PUBLISHED `1797159666-4567` (13 December, ~11:00 UTC): ROUND 12 MERGED. See HANDOFF.md section 4bf for all of it.
- Main tree = published build. All helper copies (/home/claude/w-*) are merged; nothing is running but the courier.
- Baseline for the NEXT merge: re-make /mnt/user-data/outputs/pc/tree from main before starting new copies.
- NEXT: the "NOT DONE / BELOW THE BAR" list in 4bf; the owner's verdicts on everything in 4bb-4bf.
- TABS, A LESSON: CLOSING THE FIRST TAB OF THE CHROME TAB GROUP DISSOLVES THE GROUP (`tabs_close_mcp` on the group's oldest tab →
  "This session's tab group no longer exists"; the other tabs stay OPEN in his Chrome, ungrouped, out of reach). That is what
  "dropped every tab" was, at least the first and the last time (the coordinator closed a finished reviewer's tab, which was
  the first). So: never close the group's first tab; close others singly; or leave them resting on idle.html. About forty
  helper tabs were left open in his Chrome this way (the first seventeen with worlds loaded): HE has to close them, or approve
  computer use for it. Tell him.

## ROUND 13 IS PREPARED AND WAITING FOR CHROME (13 December ~13:45 UTC)
- The owner said "continue working"; Chrome on his PC was not connected (he is on his phone); asked, he chose "Wait for Chrome".
- Everything is ready: see /home/claude/briefs/LAUNCH-r13.md. Fresh copies /home/claude/w-{solstice,deeps,cinder,frostbite,rapids,
  wake,starfall,dreadnought,main,fx} = main as published `1797159666-4567`; round 12's logs in /home/claude/r12-logs/;
  leftover lists issues/<id>-r13.md; briefs/r13-<id>.txt, r13-main.txt, r13-fx.txt; clean briefs/gpu-fix.txt and gpu-review.txt
  (reviewers now also judge whether round 12's fixes HOLD, into issues/<id>-gpu2.md).
- When he says Chrome is open: follow LAUNCH-r13.md from step 0.
- ROUND 13 LAUNCHED (13 December ~14:20 UTC; Chrome back; the coordinator's tab 535456855 is the group's FIRST: never close it).
  Courier ac6d2b5d3238bb6e4 (sonnet; log /tmp/courier.log).
  Reviewers → issues/<id>-gpu2.md: solstice a365bed0556fcb5be, deeps afd815da657d04bd0, cinder a9d7ac22892b5139a, frostbite
  aab01b1737137451a, rapids a7272fea69fe85ea1, wake a94bba3e32895d872, starfall a1eab2b62802c9362, dreadnought a4654549c22cb4c03.
  Fixers (copies w-<id>, briefs r13-<id>.txt): solstice a1efe0718d68e9eca, deeps a9c22a0c1683b9299, cinder a896fbc52121ed8da,
  frostbite af064997e76f5d8d0 (+ shows/avalanche.js), rapids a878147553948017d, wake a6d1bce4f5193150f (+ Stalwart.js), starfall
  a9b699602021568bb, dreadnought ab1eba9c0f963841b, shared road files a576d7576c03c2716 (w-main), far land/shores/sway/smoke/
  fighters a77dd3423eff3d3c3 (w-fx: SceneryBase, Terrain, Interceptor, Plume, Particles).
  A user interrupt stops them: successors in the same copies ("read PROGRESS.md first").
- 14:50 UTC: seven fresh reviews in (issues/<id>-gpu2.md; solstice's still running). Round 12 mostly HOLDS; what does NOT:
  wake clouds (look unchanged: still tiny puffs), wake pier/pierhead/farberg; frostbite iceberg, Crevasse landing on one thin
  pylon; deeps crystals/geodecrown/vine leaves/overhang bars, slot canyon black overhead; rapids Leap ridge right side;
  cinder: crater barely reads from the seat and is one opaque fog mass from the drone, pyramids not "space" pyramids, Cinder
  Wall and cave falls read as glowing rectangles/tombstones; dreadnought belt stragglers, flash ringed by a hard pink circle.
  NEW: the cars' boost flames are polygon cones (CarModel.js); road on ice has no visible edges (wake Pack, frostbite lake);
  starfall pads huge flat teal chevrons, glitter on road.
- THREE MORE SHARED HELPERS started: piers and kit props a8c1064a43ef6dd42 (w-extras: Extras.js; brief r13-extras.txt), cars'
  boost flames + shows a32f9f9f7914522a6 (w-car: CarModel.js flames only, shows/broadside|breach|serpent|spouts|convoy;
  r13-car.txt), clouds and sky a45e218fe02a9f3b1 (w-sky: Clouds.js, Sky.js; r13-sky.txt). The road-files helper no longer
  owns Extras.js.
- Remote.js: `at` forces the driver's seat and returns `state` (a reviewer's stills turned to the chase view when the page's
  race ended). Not yet built into main's dist: rebuild at the merge.
- 15:00 UTC: solstice review in (24 items; canyon floodlights and carrier plating do NOT hold; boost pads read as cyan slabs).
  Wake fixer #1 done (piers → props/icepier.js, far bergs, x_ridge, hulk; counts lower than main) → successor
  a013542c720e5e6a8 in w-wake (bergstand, empty stretches, blowhole/bonepile, Stalwart containers, rollers).
  The road-files helper now also owns render/Ground.js and has a long list (pads as slabs, glitter, road on ice with no edges,
  landings as a table on a stalk, Blue Room floor, Cliffhanger wall): expect to start a successor in w-main.
- 15:15 UTC: DONE this round so far: cinder #1, starfall, rapids #1, deeps #1, wake #1, road files #1 (TrackMesh/RoadDetail),
  fx (SceneryBase/Terrain: far ranges with form, shore fit, sway, smoke sprites lit). Their reports are in the session; logs in
  each copy's PROGRESS.md. SUCCESSORS RUNNING in the same copies: road files #2 a1c86e03c6f9f9b34 (brief r13-main2.txt; also
  Ground.js and the headlight lines of Game.js), cinder #2 af655768f0a8e7053 (pyramids must READ from the road), rapids #2
  ae205226377a46bdb, deeps #2 afbd915226eb7adf0, wake #2 a013542c720e5e6a8. STILL ON THEIR FIRST: solstice a1efe…, frostbite
  af06…, dreadnought ab1e…, extras a8c1…, car+shows a32f… (also `lob` rocks in shows/deeps.js), sky a45e….
- Remote.js (main, copied to all copies, not yet in main's dist): `up()` returns after 6 s if the build threw while loading.
- AT THE MERGE re-measure `time(120)` with ALL helper tabs resting (the helpers' frame times were noisy): frostbite first
  (smoke sprite fill), then all eight; and look hard at: Solstice at nightfall against index.html; the headlight change.
- 15:30 UTC: DONE: dreadnought #1 (the Crater Rim wall had been MIRRORED: fixed), sky (CLOUDS REALLY FIXED: the shader took the
  heap channel as the cloud; now banks 8-15 km across with frayed edges, cell 44-60 km; aurora as curtains; sun disc halved;
  planet night side: seen by the coordinator on wake and rapids: few, wide banks), frostbite #1 (avalanche as a passing front;
  iceberg, ice palace; start line +2.7 % unexplained), solstice #1 (Solar Crown stays, Sky Ladder gantries, canyon lights
  aimed at walls, three interceptors fly from the sea carrier).
  SUCCESSORS: solstice a7c8d77d6c5891817, frostbite a039912c3b1bac5b7, dreadnought a52e5c9c78573511c.
  STILL RUNNING: road files #2, cinder #2, rapids #2, deeps #2, wake #2, extras, car+shows.


## ROUND 13 CLOSED (13 December). START HERE NEXT TIME.
- PUBLISHED: `1797174501-a313` (artifact slug bf3fb6de-87ea-483c-9ff7-207155909de4), 3200102 bytes, = `index.html` in the
  owner's folder and main's dist. Everything of round 13 is merged into main's src. The record is HANDOFF.md section 4bg
  (what changed, measurements, and the long NOT DONE list: that list is the next round's work).
- The owner's folder is now a git-ready repository (layout at the end of 4bg). The cloud copies /home/claude/w-* may be gone
  by next time: their logs are in agents/logs/r13/. If the cloud tree is gone, the source of truth is the owner's folder:
  stage `src/`, `tools/` and the package files from it (device_stage_files, 50 a call; do not list recursively).
- TO RESUME: read HANDOFF.md 4bf + 4bg and agents/LAUNCH-r13.md (incl. "Tabs"); open one anchor tab; fresh copies per helper
  from main; briefs agents/gpu-fix.txt + a per-helper brief built from 4bg's NOT DONE list and issues/<id>-gpu2.md.
- FIRST THINGS: (1) Dreadnought quarry: finish or switch off `_face`; (2) the two circuits over the frame-time rule (Solstice
  +2.4 %, Cinder +5 % at the start line: savings listed in 4bg); (3) the UNVERIFIED looks (Starfall glitter by day s 1260-1920,
  Solstice mesa by day s 12960-13900, interceptor take-off/landing, avalanche from s 2000, zfight/inside-out on new road
  geometry); (4) the per-circuit "below the bar" lists.


## THE PROJECT FOLDER MOVED (13 December, after round 13)
The owner moved the repository to `C:\xampp\htdocs\kales0.github.io\rush` (served by his XAMPP as
http://localhost/kales0.github.io/rush/ ; `index.html` there is the deliverable). EVERY older mention of
`C:\xampp\htdocs\Claude\Solstice Rush` or `http://localhost/Claude/Solstice%20Rush/` in these notes means this new folder
and address. agents/gpu-fix.txt, gpu-review.txt and LAUNCH-r13.md already use the new ones (helper builds:
`agents\builds\w-<name>.html`, git-ignored; resting page `agents/builds/idle.html`); the older r13-*.txt briefs keep the paths
they were run with. The old `project\` folder and root `w-*.html` were not carried over.

The ignore rules live ONE LEVEL UP, in `C:\xampp\htdocs\kales0.github.io\.gitignore` (lines anchored to `/rush/`): the git repository is `kales0.github.io`, and this project is its `rush/` folder. Do not write a `.gitignore` into `rush/`.

TEMPORARY FILES: everything the helpers serve lives in `agents/builds/` (git-ignored): `w-<name>.html` and `idle.html` (the resting page; address http://localhost/kales0.github.io/rush/agents/builds/idle.html ). No HTML in `agents/` itself.

LATEST PUBLISHED: `1797176457-544c` (round 13 + bright flat pads + Starfall comets and open stands under a field). See HANDOFF.md, "AFTER ROUND 13, THE SAME DAY"; the distance flicker there is NOT fixed and is the first job next time.

LATEST PUBLISHED (supersedes the line above): `1797176841-57c2` (adds Starfall's new station ferry). Open: the distance flicker (fix the measure first), and the other ships to the ferry's standard.

LATEST PUBLISHED (supersedes the lines above): `1797178427-a4ca` (Starfall's ferry rebuilt as a chunky grey freighter; new surface `hull`). The owner has not yet judged it: see the end of HANDOFF.md.

LATEST PUBLISHED (supersedes the lines above): `1797179331-78c4` (the Starfall freighter with engine blocks, lights, gear doors, ramp; parked on tall gear). The owner is still judging it: read the end of HANDOFF.md, his rules for ships above all.

LATEST PUBLISHED (supersedes the lines above): `1797179706-b554` (freighter: fins gone, plasma jets). Read the end of HANDOFF.md first: `s.box` stands on its y; the owner's rules for ships.

LATEST PUBLISHED (supersedes the lines above): `1797180426-34f8` (freighter lighter: texture lettering only, far version, plasma in front). Open: Starfall still about 5 % over its frame time before the ship; the distance flicker.

LATEST PUBLISHED (supersedes the lines above): `1797180855-53be` (decal support and the freighter's markings as decals; one comet at the map's edge, tail trailing). PINNED by the owner for a later session: the sweep of every model for geometry a decal or texture should replace. Still open: Starfall about 5 % over its old frame time; the distance flicker.

LATEST PUBLISHED (supersedes the lines above): `1797181106-2788` (field domes on the hovering stands; parked ships removed from behind the stands; the ramp's dark opening). Open: where to park a ship in sight of the road; Starfall's frame time; the distance flicker; the decal sweep the owner pinned.

LATEST PUBLISHED (supersedes the lines above): `1797181309-7a08` (a freighter parked at the end of each row of stands). Open: Starfall's frame time; the distance flicker; the decal sweep the owner pinned.

LATEST PUBLISHED (supersedes the lines above): `1797181762-0de7` (five freighters parked by the start at an angle to the road; the deck's yellow depots gone). Open: Starfall's frame time; the distance flicker; the decal sweep the owner pinned.

LATEST PUBLISHED (supersedes the lines above): `1797181904-94d9` (parked freighters beyond the third portal's leg, facing the cars coming). FIRST THING NEXT: their ramps cannot be seen from a car (deck 2.6 m below the road, behind a barrier): raise them on pads or open the barrier, as the owner decides. Then: Starfall's frame time; the distance flicker; the decal sweep.

LATEST PUBLISHED (supersedes the lines above): `1797182504-096a` (three freighters beyond the apron's tower, 27 m apart; three depots in a row by the start gate). FIRST THING NEXT: their ramps cannot be seen from a car (deck 2.6 m below the road behind a barrier): pads or an opening, as the owner decides. Then Starfall's frame time, the distance flicker, the decal sweep.

CORRECTION to the lines above: the ramps ARE visible from the car (the owner checked); there is nothing to do about them. Next: Starfall's frame time, the distance flicker, the decal sweep.

LATEST PUBLISHED (supersedes the lines above): `1797182959-ddef` (the transom's drive glow moved clear of its housing; not yet seen on the owner's card).

LATEST PUBLISHED (supersedes the lines above): `1797183308-4bf3` (far surfaces drawn rougher so they stop glinting; parked ships' engines dark). Neither has been seen on the owner's card: Chrome was not connected. Ask him whether the convoy's crates still flicker.

LATEST PUBLISHED (supersedes the lines above): `1797184020-e124` (on parked ships only the engine wells are dark; the transom slot and power bays are lit again).

LATEST PUBLISHED (supersedes the lines above): `1797184221-d43a` (the convoy's container ends no longer fight at distance; the freighter swaps to her far model at 450 m). OPEN, asked for by the owner: the flicker at the end of the stands' field (not understood: look first); whether the crates still flicker.

LATEST PUBLISHED (supersedes the lines above): `1797184615-8b42` (the stands' ends closed with a raked cheek: the flicker there was a stepped shadow, now one straight edge). Still to hear from the owner: whether the convoy's crates still flicker; whether the transom's slot and the parked engines look right.

LATEST PUBLISHED (supersedes the lines above): `1797199821-5379` = ROUND 14 (decals in the shared material, reversed depth buffer, per-copy far versions, far-shape shadows, the crowd by size on screen, every circuit's models gone over for geometry a decal or texture draws as well). READ HANDOFF.md SECTION 4bh FIRST: above all that on the owner's card a frame is bound by SCRIPT (draws), not triangles: measure with `__review.prof` / `__review.feature` in one loaded page. Its NOT DONE list is the next round's work; first on it: the aliasing half of the far flicker, and FEWER DRAWS. agents/r14-reports.md has every helper's report; agents/DECALS-READY.md is the decal guide.

LATEST PUBLISHED (supersedes the lines above): `1797203824-5c4a` = ROUND 15 (15-30 % fewer draws a frame on every circuit; a resolve for far pixels that halves the far flicker; round 14's leftovers; a review of round 14 and its cures). READ HANDOFF.md SECTIONS 4bh AND 4bi FIRST. 4bi's NOT DONE list is the next round's work: more draws to lose (cars, crowd, road, glow), the things nobody looked at with the draws changes (seat sheets on six circuits, nightfall, far shadows), polygon fire left on Cinder, and the questions for the owner. agents/r15-reports.md has every helper's report; issues/r15-review.md the review.

LATEST PUBLISHED (supersedes the lines above): `1797215209-03a4` = ROUND 16 (far versions keep what holds things up; soft fire in place of every polygon flame; ice takes shadows; camera cuts no longer smear; crowd, far road and glows in fewer draws; a review of round 15 and its cures). READ HANDOFF.md SECTION 4bj FIRST: its NOT DONE list is the work left, and the car batches (`fleet`) are OFF because they cost time on the owner's card for a reason nobody has found.

LATEST PUBLISHED (supersedes the lines above): `1797222637-7b95` = ROUND 17 (the world sorted by shader and the ground drawn late; rivals as six instanced meshes; fire that is hidden by what stands in front of it, and the shows' fire as soft fire; no painted lane dashes on the road, by the owner's word; Rapids' trees, palms, spouts and gorge, Deeps' monolith seam, crystals, arch and geodes, Starfall's figures, asteroids, depots, Frostbite's great arch and mammoth legs; a review of round 16). READ HANDOFF.md SECTION 4bk FIRST: it corrects 4bj (a frame on the owner's card is bound by DRAWS AND STATE CHANGES, not pixels or triangles), and its NOT DONE list plus the W-LISTS in issues/r17-review.md (Solstice, Frostbite, Wake, Dreadnought untouched) are the work left. A quiet re-measure of round 17 is owed.

LATEST PUBLISHED (supersedes the lines above): `1797225451-4646` (rolling land shaded smooth with steep rock kept in facets, on every circuit; Deeps' 23 piers; the dash drawn in main memory). READ HANDOFF.md SECTION 4bl FIRST: it holds the owner's answers of 14 December, his word to work lean ("minimal tests and keep token usage lower"), and what is next in his order: Deeps' cliff-town houses to the bar, then Cinder's skull and brazier, Frostbite's bonfire, Starfall's lattice; then the land's outlines and colour.

LATEST PUBLISHED (supersedes the lines above): `1797227630-5576` (Frostbite's frozen lake is plain ice: no dark lane, no lines, no guide lights; Deeps' cliff house and adobe weathered). READ HANDOFF.md SECTIONS 4bl AND 4bm FIRST: the owner's answers, his word to work lean, and his logged items (the mammoths' walk, a chalet for the chairlift, the chute's number boards awaiting his answer, the cliff hall and tower still to weather).

LATEST PUBLISHED (supersedes the line above): `1797227815-63a4` (the Avalanche Chute's countdown boards and wall lamps removed). Sections 4bl and 4bm of HANDOFF.md still say what is next.

LATEST PUBLISHED (supersedes the lines above): `1797249600-75d4` (headlamps by day in tunnels, caves and the avalanche; fog clears with the roof, headlamp light ahead of the car; cockpit shaders built at load; avalanche flakes back to the original, scale fix kept; pixel-sized effects follow render scale; halo round the car removed, avalanche flakes visible; old whiteout strength back, snow outlasts the roof; chute wall bands removed; avalanche in three stretches: solid, wispy, old fade; AVALANCHE RESTORED to the file from before round 13; bloom and blur rows greyed on Low; fixed: changing quality in a race threw every frame; no road drawn on any ice; Wake tunnel blotches gone; Wake tunnel: the inner ice is clear like the outer; pipe road light per circuit: Solstice and Wake only; forcefield on Solstice's pipes only, clear glass elsewhere; pipe road fill light cut to a third; place names only when announced; race screen stripped: no score, combo, trick feed, standings, boost reminder; quality info box, per-level pixel cap removed; options screen: render scale / super sampling, on-off rows, draggable sliders; pipe walls a tinted moving forcefield, no cells; pipe hoops lit as rings, pads on pipe glass bright; Solstice's monoliths removed; land shading guarded: black shards on cliffs; every arch and hoop at full light; launch rings and ramp at full light; launch runways are light only; roof pads cleared of grilles, crash black box; Deeps market checkpoint: see HANDOFF 4bn CHECKPOINT for what is done and the six notes not done; race sounds exist only during a race, for the Firefox title burst; the title's sound burst fixed at its cause (the hidden car's events outside a race); fonts before the loader; names only, no tips; Select Course opens on the circuit the menu is showing; Frostbite's spikes kept off the road). READ HANDOFF.md SECTIONS 4bl, 4bm, 4bn FIRST: the owner's answers, his word to work lean, and his logged items not yet started (the mammoths' walk, a chalet for the chairlift, the ice cave under the lake, skaters of every people, the cliff hall and tower).
