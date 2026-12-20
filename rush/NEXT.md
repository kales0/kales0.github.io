# Solstice Rush: START HERE (18 December 2026)

The entry point for a new chat. Then `docs/README.md` (what to read for which job, and how the documentation is kept).
A helper (subagent) reads `docs/helper-brief.md` and its task instead.

## 1. State
- PUBLISHED: `1797491547-ce1d` (artifact slug `bf3fb6de-87ea-483c-9ff7-207155909de4`, title "Solstice Rush"). His folder's
  `index.html` is that build. He deploys it to kaitlyncallow.com/rush/ before testing: never question which build he is on.
- His folder is the source of truth for a new chat: `C:\xampp\htdocs\kales0.github.io\rush` on "kaitlyn-pc". Stage `src/`,
  `tools/`, `package.json`, `package-lock.json`, `.prettierrc.json`, `npm install`, `node tools/build.mjs`.
- Old copies anywhere (`rush-dec9.html`, `agents/avalanche-before-round13.js`, old trees) are reference only: "just be very
  careful you don't get confused and think the old sourse is our current code".
- No `.gitignore` in `rush/`. Nothing can be deleted on his PC.
- STAGE 2 STUTTER FIX, 19 December: FINISHED AND IN HIS FOLDER (src/game/Warm.js and src/world/ShadowFar.js committed from
  the build checked as `agents/builds/gwarm9.html`; the source equals it). Not republished.
  - WHAT IT IS: `Warm._warmShadows` compiles every shadow-depth program at load, so none compiles mid-race (before: Frostbite
    1, Solstice 1, a car body). It leaves no shadow state for later frames (ShadowFar's refresh counter, the maps it made, the
    far-cascade skip) and sets its hook on the prototype that holds it, so no caster gains or loses a property (V8 keeps
    them in the fast form). Independent reviews: gwarm7 PASS WITH FIXES (applied in gwarm8), gwarm9 PASS.
  - CHECKED ON HIS CARD, gwarm9: 0 programs compiled mid-race on all 8 circuits and in both cups; context loss PASS on all 8
    and the garage; pictures against gwarm8's own (high, medium, ultra, quality change; all 8 circuits and the garage, 33
    sets): draw, triangle and program counts UNCHANGED on every frame, pixels within 1 level except one frame each on Wake
    medium and ultra (the spray sparkle, up to 111/129), Deeps medium (6), Rapids high (4), Frostbite high (2). gwarm9 moves
    no pixel by design (only where the hook is held). The same Wake and Deeps spots came out within 1 level when gwarm8 was
    rerun alone (w8m2), so they are flaky; the Rapids and Frostbite frames were not looked at or rerun.
    gwarm8 against the ref20 family: draws and triangles IDENTICAL on every frame; programs +6 to +9 and geometries +88 to
    +333 (the warm pass builds more; same in gwarm5); pictures within 1 level except Cinder (below) and the flaky spots
    above. gwarm8: 0 mid-race compiles on all 8 circuits, context loss PASS on all 8 and the garage.
    WAKE ULTRA reference: r20u frame 3 was a bad capture; r20u2 is the Wake ultra reference from now on.
  - CINDER, OPEN (CAUSE NOT FOUND): with the warm pass, frame 17 of the det-mode capture draws a faint glow on one branch tip
    of a distant dead tree (275-340 pixels up to 6-7 levels, every quality; frame 2, 11 pixels up to 2); g67u (without the
    pass) matches the reference. Ruled out on the card: leftover shadow state (gwarm8 = gwarm5, 0 pixels apart), random
    numbers (the pass draws none), the virtual clock (the det state at frames 2 and 17 is identical in both builds, and
    gwarm10, which kept the pass off the clock, still differs: Cinder high 7 levels on 2 frames; that change was dropped,
    not in the source). Only seen in det captures; it looked the same at 4x zoom.
  - NOT DONE: the in-page `__review.prof` check (agents/prof-ownprop.js; LIVE probe should read "fast at start") and the
    benchmark A/B (g5c2u against gwarm9, one page, alternated): both need the card with nothing else drawing. `tools/check.mjs`
    quick on his PC (with `tools/baseline/device-allow.json`). Then stage 2's final check rule, and after the next publish
    the fallbacks' removal. Known gap kept on purpose: `_stepDown` skips the shadow pass, so a step to another shadow type
    compiles its depth programs once, mid-race.
  - ASSISTANT'S SUGGESTIONS (not agreed): rerun Rapids high and Frostbite high alone; for Cinder, compare the tree material's
    uniforms between g67u and gwarm9 at frame 17, or re-take the Cinder references with the warm pass.
- RENDER REBUILD (item 000b) UNDER WAY, 18 December: stages 0 and 1 of `docs/shared/render-architecture-plan.md` (see its
  Status). No change to normal play: everything added is behind `det=` (deterministic mode) or in tools. His PC has
  `agents/builds/det.html` (the published game plus det mode) for the reference pictures, set `ref` in his Chrome.
- NOTHING ELSE RUNNING (17 December). Every helper's work of 16-17 December is merged; reports in `issues/reports/` (n1-n5
  lighting, l1 land, a1-a9 animals, b1-b5 his answers). Working copies and bases under /home/claude are scratch.
- LEFT OVER FROM THAT WORK (the assistant's to do, not new asks):
  - Cinder: the crystals' light on the cave ROAD is built but not called (`_caveRoadLight`): it lifted the road to one even
    grey; redo as pools of each crystal's colour with dark between (`circuits/cinder.md`).
  - Frostbite: a pale veil shows over a wyrm in an occasional frame (a8, b2 strips); not traced.
  - CHASE CAMERA (17 December, matched to Mario Kart): Starfall and Wake not yet probed for the camera being blocked
    (`docs/shared/cars-and-driving.md`, Cameras). He has not judged it yet: "who knows if I even like it".
  - THE JUMP HEADS (`x_head`): he will review them case by case ("I rather just review these case by case"). Find which
    circuits place one, a still of each, show him circuit by circuit.
- HIS, LATER (not to start until he raises it):
  - A WIDER DISCUSSION on exciting moments: "I do want to have a wider discussion on more exciting moments on maps later";
    "I wanted exciting unique experiences at each jump, not 1 statue per map". Jumps today: Cinder (Eruption, Lava Hop, Leap
    of Faith), the Deeps (The Blowhole, The Cauldron, The Great Wheel, The Updraft, High Road Leap), Dreadnought (Catapult,
    Bow Gun, Escape Velocity), Frostbite (Crevasse Leap), Rapids (The Weir, The Leap), Solstice (1), Starfall (1), Wake (The
    Tusks, The Crevasse, Breach I/II), plus any on routes.
  - MAPS AS DATA (his task, not started): "maps must be actually stored as some sort of data structure, aspects of them
    could be dynamic like a example could be grass systems.. but we need to be able to track a lot more of this data in a
    way that allows finer adjustments, these massive dynamic rule files sound unmaintainable". Today every circuit is placed
    by rule at each load (scenery files, `Extras.js`); moving a prop means a new condition in a rule (SLIDE_CLEAR,
    AWNING_BAYS by build name, about 110 `occ.free` checks); rules share random streams, so one change upstream shifts
    everything after it (Rapids' vines); things can silently never be placed (the jump heads on Cinder and Solstice). Also
    his: "wait so when we move a prop slightly, is it adding tons of conditions to existing rules?  that sounds insane".
    First step: a design for the stored map (what is stored, how it is edited and reviewed, how it loads in the single-file
    build within the frame budget) for him to approve, then one circuit at a time. The structure must be sensible enough for
    a map editor one day ("in the future I can imagine wanting map editor tools"); the EDITOR is NOT on the list: "don't
    need map editor in the work list right now, we got a lot of other things to do, just need a sensible data structure
    when we do that part".
- STOPPED BY HIM, not to be restarted unless he asks: g1 Cinder's skull and braziers, g2 Frostbite's bonfire, g3 Starfall's
  lattice, g4 the dotted line.
- YouTube is logged in on his Chrome: reference footage may come from there.

## 2. How he wants the work done
`docs/02-owner-rules.md` is the full text; read it whole. The points that bite most often: short replies, bottom line first,
never mention the time of day; check in proportion to the change and check in often so he can commit; trace a fault to its
cause and measure; Firefox first when debugging a fault ("when we are debugging a issue firefox must immediately be
considered"), Chrome too for everything; do what was asked and no more; no behaviour by section kind or circuit name in
shared code; every prop from the circuit's story; animals move as animals; helpers used freely but briefed tightly
(`docs/05-working-method.md`, "Helpers").

## 3. Open work, his asks, in his order (nothing here is started without him unless he said to)
0000. MODERN TECHNOLOGY EVALUATION (his ask, 17 December: "always be thinking of modern technologies and how they could add
   to our game, that we are considering if any of the following should be utilized", with a list of about 110: ray and path
   tracing, GI, Lumen, Nanite, virtual shadow maps, upscalers, ECS, job systems, streaming, culling, physics, AI, audio,
   APIs and tooling; kept whole in `docs/shared/technology.md`). Each item: does it fit this game in a browser, what it
   would add, what it costs, ranked; WebGPU is decided for now: NOT YET ("we'll not do the webgpu rewrite just yet ... it will be a lot of tokens I'll decide when it is time"); the
   rest is weighed for WebGL2. Goes to him before anything is adopted. Standing from now: every design or rebuild checks that list.
000b. [THE CURRENT TASK: his words, 17 December, "ok I would like to make this reorganize our webgl2 code better the real
   task with the eye on that we may transition to webgpu someday"] SHADER AND MATERIAL ARCHITECTURE (his objection, 17 December: "\"These patch three.js's own shaders by text replacement,
   85 times in all\"  that sounds absurd I would never have approved coding in that fashion"; and "knowing we may want to do
   webgpu someday could our webgl2 be better organized?"). Measured: GLSL in 45 files; 64 `onBeforeCompile` hooks in 24 files
   doing 85 text replacements in three's shaders; 67 shader materials built separately in 29 files; raw WebGL calls in 4
   files. (Corrected 19 December by parser: 46 functions write shader text, 165 replaces in 28 files; 74 materials with
   shaders of their own.) To build: (1) ONE shader library (lighting, surface grain, fog, glow, decals written once, composed); (2) ONE
   material system (scenery asks for what a surface is, one builder makes it; the text patches become our own material
   definitions); (3) ONE render interface (targets, readbacks, passes, timing: the only code that touches WebGL); (4) scenery
   describes, the renderer draws (with maps as data). A later move to WebGPU then rewrites (1) to (3) only. Planned with the
   audit (item 000); every circuit compared on his card before and after; no change to how anything looks.
   THE PLAN (researched in the code, 17 December): `docs/shared/render-architecture-plan.md` (what is there, with the searches
   that found it; the four layers; the order of work; how each stage is checked).
   PROGRESS (19 December): stage 0 done and taken again after the review (set `ref19` of all 8 circuits and the garage
   from 3 angles, on his card, with the build kept as `agents/builds/det-ref-847c7cf3.html`; a second load of each passes;
   `tools/baseline/README.md`). Stage 1: the first version FAILED review on 18 December (missed hooks handed to `_grain`, a
   subclassed material, the Reflector floor, two run-once writers; no purpose or lamp column; the count wrong). Rebuilt:
   `docs/shared/shader-inventory.md` lists 46 writers (165 replaces on shader text in 28 files, complete by construction),
   53 installs and 74 materials, every row read by hand for purpose, inputs, shadows, lamps and fog; which circuits, tiers
   and skies use each was measured on his card (73 runs); `docs/shared/shader-inventory-notes.md` says why 5 rows are used
   nowhere and 6 at some tiers only. Found on the way (for the audit, item 000): a change of quality leaves the old shader
   programs alive (Solstice 119 → 286 → 405 → 579 as each tier was visited): a bounded cache of three's, not a leak; FIXED
   19 December (Graphics.js `releasePrograms` during a quality change; now about 200 to 270, no piling up; same pictures as
   without it); the rest is for stage 4. REVIEWED: four rounds by a separate agent; the last passed stages 0 and 1.
   STAGE 2 STARTED (19 December): `docs/shared/device-inventory.md` (tools/device-inventory.mjs) lists the sites that
   reach WebGL or three's renderer internals (360 rows, 315 in 22 source files and 45 in tools' page code); found:
   five modules each replace the shadow map's `render`. The device design is in the plan (stage 2), a small frame graph.
   REVIEWED: two rounds; the second passed both with fixes, which are made.
   GROUP 1 (depth and shadows) DONE: src/render/device/Device.js; pictures pass at every tier, after a live quality change,
   with `#noclip` and `#noshfar`; reviewed (PASS); frame cost the same (tools/baseline/README.md, "Group 1").
   GROUP 3 (stats and caps) DONE: `device.stats`, `device.caps`; `ref19` with its draw counts passes everywhere; reviewed.
   GROUP 4 (readbacks, the fence, timers, draw observers) DONE; its review found the profiler's wait never worked on the five
   circuits that meter by day: fixed, and their frame-cost figures replaced (tools/baseline/README.md).
   GROUP 5 split: 5a PASSES (`device.draw`, counts by pass name, the ones before the picture too) BUILT, checks running;
   then 5b the target pool and context loss, 5c compiling.
   NEXT: 5a's checks and review, then 5b, on his card.
000. CODEBASE AUDIT FOR SHORTCUTS (his ask, 17 December: "yes a fucking audit will be needed if this is the slop situation";
   "from day 1 I said proper game engine like a professional company would do"). Go through all of `src/` and `tools/` and
   list every place that falls short of what a professional engine would do, with what the proper version is, its cost, and
   which circuits it touches. At least: flags, overrides and per-circuit or per-section exceptions covering for shared code
   (the `lamps` flag, `night` as a lamp switch, anything keyed to a circuit or section name in shared code); geometry built
   in world space (item 0); values hand-tuned per place where they should be computed (light, exposure, fills); things that
   look like light and cast none; dead or commented-out code and tried-and-reverted paths left in; rule files that move or
   delete scenery at load instead of maps as data; duplicated builders; missing guards in `tools/`. The list goes to him,
   ranked, before fixing; then each is fixed properly and every circuit compared on his card. Items 0 and 00 are the first
   two cases found.
00. HEADLAMPS BY LIGHT ALONE, EVERY CIRCUIT (his ask, 17 December): "why do we even HAVE a always on flag, the code should
   just see it is dark cause night and go on, if I drive into a bright mall on a night map THEY GO OFF". The assistant's
   mistake, owned: on 17 December it added `lamps: true` to sky `armada` (Dreadnought) because the light meter misread
   space, instead of fixing the meter. To do: (a) take out every rule that forces lamps on: `lamps` (Sky.js `armada`,
   `World.night`), and `night` as a lamp switch (Game.js: `on = night || dark`, rivals' beams, `meterOn` off at night, the
   car models' `setNight`); (b) make the meter judge darkness where the lamp shines (the road and what is just ahead of the
   car, not bands across the whole picture, which catch stars, lit stands and sunlit hulls), so it is right in space, at
   night, in tunnels and in a bright place on a night map; (c) keep the hold times so lamps do not flicker at edges of shade;
   (c2) LIGHT THAT CHANGES MID RACE: "it needs to work with lighting changing mid race, what if I blow up a mountain and
   bright lava flows and suddenly a spot is well lit". The reading is of the light as it is now, every few frames, from what
   is actually drawn (lava, fire, explosions, lamps: anything that glows counts as light), never a value fixed per circuit,
   section or time of day; tested with a light that appears mid race (an eruption or blast on a circuit that has one);
   (d) every circuit driven on his card, lamps watched in sun, shade, tunnels, at night and in lit places at night.
   THE METHOD (his direction, 17 December: "do one of those professional soltuions and don't assume I need some shit solution
   my goals for this game are boundless, we will be pushing graphics far beyond what we have now using every trick ever done
   for a multi million $ game ... need code to support it, but we also expect excellent performance"; "we will do it next
   time"). Measure the LIGHT ARRIVING, not how bright the picture looks (picture brightness mixes light with colour: black
   asphalt in sun reads dark, a glowing sign reads bright and lights nothing). One small shader pass evaluates the same
   lighting the materials use at about a dozen points on the road ahead of the car: the sun with its real cascaded-shadow
   test, every light source in the scene with its falloff, and the sky's light; read back a frame or two later with no stall
   (the pixel-pack buffer and fence the meter already uses); hysteresis and hold times on the result. About one draw. No flags,
   the same code on every circuit, and it answers within frames to light that appears mid race. Its requirement, LIGHT IS
   LIGHT ("anything casting light is light"): whatever glows (lava, fire, explosions, signs, lamps) is a real light source in
   the engine, not only painted bright; the task includes finding what glows without casting light and making it cast it,
   which also lights the world round it. Build it as the foundation the later graphics work stands on (live probes, more
   lights), not as a one-off for the lamps.
0. GEOMETRY BUILT IN WORLD COORDINATES: AUDIT AND FIX (his ask, 17 December): "put it in our work list to sort out this
   mess and audit for other cases, and improve that code.. this is supposed to be a professional game this sounds shotty".
   Found on Dreadnought: the Borehole's outer loft was built at world positions 2.5 km out, and its rock grain broke into
   blotches (fixed there: built round its own middle). To do: (a) list every mesh, on every circuit, whose vertices sit far
   from its own origin (a probe on his card: geometry bounding-box centre against the origin, and its distance from the world
   centre), (b) fix each so the geometry is local and the mesh's transform places it, (c) fix it at the source: `_loft` and
   the other builders in `world/SceneryBase.js` (and the track's own builders) to return geometry round its own middle with the
   offset as the mesh's position, so no caller can make the mistake again, (d) a check in `tools/` that fails on a mesh built
   far from its origin. Every circuit compared before and after on his card (no regressions). Notes:
   `docs/circuits/dreadnought.md` (Old Pockmark's bore).
1. DEEPS LEFTOVERS: all BUILT (section 4).
2. SOLSTICE NIGHT RE-REVIEW, district by district, old and new stills, he picks the level: "a general ambient brightness is
   lazy and terrible game design". With it: "could that tunnel just feel darker" (the Barrel); "why does the road here have
   squiggles?" (Lantern Parade: BUILT, section 4); crowd in the start stands too dark; Lantern Bay's lost
   small lights; mushroom blocking a hover stand; the high planes (lead in `circuits/solstice.md`).
3. LOST LIGHT, every circuit: "I suspect these rings are much dimmer then they used to be ..we need to check for other rings and
   spots we likely dimmed too much"; arches, hoops, pads and runways are back to full strength; kerb lines, lamps, signs, bloom
   and contrast have not been compared with the old build on any circuit.
4. WAKE: serpent, whale and moon BUILT (section 4); detail back in the clear tunnel ice is the assistant's own debt, not his ask.
5. FROSTBITE: all BUILT (section 4).
6. EVERY OPEN AREA, every circuit: no road forced down the middle. Questions for him per place in section 5.
7. "Below-bar leftovers": the Deeps' halls and towers BUILT 15 December; Cinder's skull and braziers, Frostbite's bonfire and
   Starfall's lattice: their helpers were stopped by him on 16 December (unbuilt).
8. Land "weirdly geometric with very visible triangles", every circuit: steps one and two done (smooth shading; crests drawn
   finer, grain and colour per pixel, grass); bare soil made brown after his "not reading as soil". Left: the smooth-to-
   faceted angle per circuit (`docs/circuits/rapids.md`).
9. ANIMALS: "honestly like 90% of the animals fail that ruel today you have basically not even tried to do them properly".
   16-17 December every circuit's animals were redone from footage stepped frame by frame (a1-a9, b2, b3, b5); none judged
   by him yet. The inventory and what is left are in `docs/shared/animals.md`.
10. Smaller things of his still open: "the dotted line on roads further away looks larger / thicken for some reason"; "stuff in
    the distance is flickering bad in current builds and did less so in much older builds" (cures in, three never seen on his
    card, he has not said it is gone); "anything below high is a blurry mess" (two causes cured, Medium and Low never compared
    beyond that); "do a code cleanup and optimization pass once ALL other tasks are done" (10 December).
11. His invitation, not a task: "feel free to improve these holograms ... maybe those arrows could be crisper or look better
    somehow, I have no idea .. I am open to ideas" (four ideas offered, none shown).

## 4. Built 16 December, waiting on his eyes (helpers' stills on his card; not Firefox, not seen in motion by him)
- No stars through a planet's or moon's dark side (Solstice's ringed planet; `shared/sky-clouds-weather.md`); Maelor without a
  dark line round its limb; Starfall's star dust and Dreadnought's sparks kept off the planet, over a road crossing it kept.
- Deeps: steam mains, canvas awnings, no poles in the road (`circuits/deeps.md` 5-7).
- Wake: the serpent one curve with a travelling wave; the whale swims; clouds in front of the moon (`circuits/wake.md` 2-4).
- Frostbite: mammoths walk on four legs; skaters of every kind; the chute's gallery roofs REMOVED (his ask) and the avalanche
  as it was; the floodlight gantries, platforms and fence back along the whole chute (b1); chalets at both chairlift ends
  (`circuits/frostbite.md` 1-4); an ice cave under the lake (5).
- Starfall: the astronauts and spacers are six of the crowd's kinds (`issues/reports/f3-spacers.md`).
- LIGHT FROM SOURCES (his words of 16 December): Solstice at night (n1: stands lit by their lamps, the Barrel darker, Lantern Bay
  lit channels and buoys, a proper airliner), the Deeps (n2), Starfall and Dreadnought (n3), the tunnels of Wake and Frostbite and the ice cave (n4; Rapids has none), Cinder (n5) merged and published; every value
  changed, old and new, in `issues/reports/n2-deeps.md` and `n3-space.md`. The car's reflections: back as they were (b4). The general fill (Graphics' HemisphereLight) is per world now, `look.fill` (World._fill), 0.25 by
  default; the night worlds take less: Solstice 0.12 (raised from 0.08 on 17 December at his word, he compares it himself), the Deeps 0.08, Starfall and Dreadnought 0.06 (his: "make a subjective
  decision"; he keeps the shadow tint and bloom as they are). LIGHT SOURCES WERE NOT TO BE DIMMED in this task (his words; not a standing rule, lights may be adjusted later): n2 had cut the
  lava's light on the Deeps' rock (180 m, 0.6 to 110 m, 0.36) and n3 Dreadnought's exposure (1.08 to 1.0); both are back. His
  words: "lava is a light source, we got into this situation cause you lowered all the light sources and raised ambient light".
- 16-17 December, from his answers: Frostbite's floodlights back along the chute (b1); the wyrm's wing has an elbow (b2);
  Cinder's crystals light the rock and crabs, the crabs carry fire (b3); the car reflects as before on every circuit (b4);
  a moon glows through thin cloud on every world (seen on his card on each; no haze over a crescent's dark side), Frostbite's moon
  moved out of the sun's glare so it shows in a race, moons by day veiled by the sky (Rapids), no cut in the clouds round a moon (they form less there), the ringed planet 60 % as big, and the Cinderback stands on its rock (b5); every circuit's animals redone from
  footage (a1-a9); the land drawn finer with grass grain and brown soil (l1).
- Found, not his ask: after a forced context loss on the Deeps the picture stays dark (speed lines only) on his card, in the
  build before today's too (d6-mains report).

## 4b. Built 15 December, waiting on his eyes (seen on his card in Chrome as stills only: not in Firefox, not in motion)
- Day headlamps switch on measured brightness of the picture, nothing by section or circuit (`docs/shared/cars-and-driving.md`).
  The Deeps reads dark nearly everywhere, so its lamps are on almost all lap.
- Avalanche: the ring was two shells round the camera, now gone; snow thickens by distance, the chute darkens under the roof,
  the lamp's beam shows in the snow (`docs/circuits/frostbite.md`).
- Wake: the Stalwart's bow rebuilt smooth with real thickness (`docs/circuits/wake.md`).
- Deeps: the volcano solid (it was seen through because its rock faced inward); the Firefall one body of lava over a rounded
  lip; the rugs woven cloth lit by the street; the cliff halls and towers in the town's basalt (`docs/circuits/deeps.md`).
- Open ground on every circuit: a road over 48 m across is plain asphalt at true size, lanes fading on the way in (cures the
  market's stretched floor and Solstice's Lantern Parade squiggles; `docs/shared/road-pads-pipes.md`).
- Cinder's temple fire burns in its top bowl (it burned inside the roof). Shared code no longer tests a circuit's name
  anywhere: gun launches, pipe fill and pipe glass are declared in each circuit's own file. The code's comments made true.
- THE GARAGE, REBUILT (his ask of 15 December; seen ONLY in cloud stills, software rendering, so far). A hangar bay of its own with the race not drawn behind it; car on a lit pedestal; the chosen car's home world
  through the viewport, the station swinging between worlds; car cards framed by brackets, round paint chips
  (`docs/shared/ui-hud-audio.md`, GARAGE). To see on his card, Chrome AND Firefox: all four cars and the swing, drag, keys and
  pad, the three tiers, bloom strength on his card (software shows none of the card's own look), frame rate at 2560 × 1440
  and 200 % render scale. He is on a second PC (kaitlyn-laptop, same folder path, the folder a git checkout with Windows line
  endings): localhost works there now (it served another server's 404 until XAMPP was started). ONE TAB at a time there (battery).
- Exhaust: the flame's base fixed on the pipe's mouth (it drifted off it as the flame stretched); garage and menu flames steady;
  every car's flame shorter (about 1.4 m) and hot from the mouth (`docs/shared/rendering-and-shaders.md`). Seen on his card.
- Also never seen on his card: corner shading kept 9 to 18 m from the camera; point effects scaled with render scale; cockpit
  shaders built at load; the headlamp light ahead of the nose.

## 5. Waiting on him
- Firefox crash in the free camera: the "Last session was cut off" line on the menu after the next crash, and about:crashes.
- Whether the snow reads right at 200 %. Whether the title sound burst is gone in Firefox. The two-step font load on a cold
  load. Whether the lava's sounds are believable. The HUD in a race since the trim.
- His verdict on work remade after he last spoke: Cinder's pyramids, crater, eruptions and rock (13 December); Starfall's
  freighter stills (13 December); the Deeps' falls, market fronts and cliff town (helpers' rounds 12 to 17).
- QUESTIONS to put to him: guide studs in open areas he has not named (Cinder's cave, Starfall's Freight Deck, Dreadnought's Gun
  Deck, Solstice's Lantern Parade, Rapids' Floating Market); should the ferry parked on Starfall's road (`x_shuttle`, the white
  ferry he replaced) be his freighter; does "we overuse circles to jump through" reach Starfall's and Dreadnought's rings; do
  Dreadnought's guns boom now; Solstice's story still says golden hour while it plays at nightfall (and its menu picture);
  are the W-lists in the round 17 review his tasks or the reviewers'; should the game carry its fonts inside the file instead
  of loading them from Google Fonts; the turning car on a single race's results (offered, unanswered).
- A promise of the assistant's not yet kept: tell him which shared changes of 14 December reach every circuit and were not
  looked at elsewhere (glow's polygon offset, land shading and its guard, no per-level pixel cap, bright pads on pipe glass,
  hoops lit on three faces, arches at full strength).

## 6. Working method
`docs/05-working-method.md`: build, check, look on his card, publish, commit, helpers. Check-in = bring `docs/` and this file up
to date, publish, then commit `index.html`, changed `src/` files and changed docs to his folder.

- ON HIS CARD A LOAD TAKES 1-3 MINUTES when the Chrome window is not in front (frames are throttled; Rapids at High took 190 s
  on 16 December, 22 s in the cloud). Not a hang: poll `window.__game.world.scenery.at` to see it moving. tools/errs.mjs (the
  quick check) now loads the dist of the folder it is run from; before 16 December every helper's quick check tested the
  coordinator's dist.
