# Solstice Rush: START HERE (17 December 2026)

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
- NOTHING RUNNING (17 December). Every helper's work of 16-17 December is merged; reports in `issues/reports/` (n1-n5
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
   would add, what it costs, ranked; WebGPU first, since it is the door to most of the list. Goes to him before anything is
   adopted. Standing from now: every design or rebuild checks that list.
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
