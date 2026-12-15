# Starfall (night circuit)

## Now

This section is the truth for this circuit. Rewrite it in place whenever the circuit is worked on (rule in `docs/README.md`).
It was written on 14 December from that day's work and the owner's list; the notes below it have NOT yet been distilled into it.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Starfall Station"; names and details have moved since, so confirm with the owner before leaning on it, then rewrite this paragraph.
- World: High Orbit.
- Look: no ground, station hardware, violet and teal.
- Signature: a ring city above a storm giant, gravity flips.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### Open, asked for by the owner
- Nothing recorded on 14 December.

### Changed on 14 December
- Nothing specific to this circuit.

Never change unasked: the freighter's design. His notes on that ship are about that ship only.

## Notes from the old log that mention this circuit, oldest first

Sorted here by a script from the dated log. A later note overrides an earlier one. Fold each into "Now" and delete it from here when this circuit is next worked on.

### 2026-12-09 · 4p · Obsidian Deeps after the owner drove it (9 December 2026, later)

| Circuit | Kinds | What |
|---|---|---|
| dreadnought | 7 | spacerock ×246, frigate ×11, launch ×4, engine ×3, radar ×3, x_head ×3, bridge ×1 |
| frostbite | 8 | garland ×14, icespike ×10, icespike2 ×10, garland_w ×9, icespike3 ×5, icespike4 ×4, icearch ×2, sledstand ×1 |
| rapids | 6 | palm ×82, bloom ×36, fern ×11, pennant ×4, reeds ×2, mossrock ×1 |
| solstice | 16 | skylantern ×341, towercap ×135, lamp ×90, buoy ×48, floatrock ×47, bunting ×24, skybridge ×23, jet ×13, billboard ×12, airship ×4, palm ×4, monolith ×4, mushroom ×3, (a mesh with no name) (a mesh) ×3, hoverstand ×2, flag ×1 |
| starfall | 23 | beacon ×455, asteroid ×400, debris ×235, astronaut ×132, girder ×122, solar ×77, tank ×75, sat ×46, girder_b ×41, keel ×41, girder_a ×37, holo ×33, module ×32, dome ×31, dish ×23, crane ×20, freighter ×11, spoke ×6, saucer ×4, x_head ×3, capital ×2, hub ×1, moonlet ×1 |
| wake | 1 | vertebra ×61 |
| cinder | ? | its run's output was lost; run it again |


### 2026-12-11 · 4ai · The driving tests drive the whole game; the shop in the road; the Cinderback's eyes (11 December 2026)

- FOR A PERSON TO JUDGE (lap-test says where a car was lost; these are races among seven rivals with a driver that does not look where the others are, on circuits not touched today, and none of them is a fault of the game): Cinder, after The Cutback (sample 3654, 87 s) and after Leap of Faith (sample 1648, 37 s); Dreadnought, the second lap at sample 3310 (185 s), twice; Starfall, weaving, sample 4471 (222 s). The node race-test loses the car once in four on Dreadnought too, and never on Cinder driving the middle.


### 2026-12-11 · 4aj · A review of every circuit, begun (11 December 2026)

- NOT CHECKED / NOT DONE: see REVIEW.md, each part's own list. The largest: the check of moving things (part 6) is not written; Rapids', Starfall's and Wake's float checks did not run; the one-off meshes and creatures were not judged; nothing was seen on a real phone, tablet or graphics card.


### 2026-12-12 · 4as. Part 6 on every circuit: positions, motion, and the props that were still weak (12 December)

- **Starfall / Dreadnought**: everything placed loose in Starfall claims its room (no dome in a module, no satellite in an
  array); bay deck and ribs, x_crate/x_hauler, Broadside beacon, bridge; rocks keep clear of beacons and rigs.


### 2026-12-12 · 4at. Narrative placement, the lifter, the pier in three (12 December, seventh round)

- **Where things that rise may stand.** `Occupancy.skyGap(x, z, max)` (metres in plan to the nearest road at ANY height),
  `Occupancy.roadOver(x, z, r, y)` (any road within r higher than y), `_strewSteps(…, { sky: r })`. The fort's rockets are
  no longer strewn: before anything else is put down, every flat place in the fort is scored by its open sky and the three
  most open are taken (none nearer than 60 m in plan to any road; now 82, 75 and 69 m), 170 m apart. Starfall's parked
  shuttles keep out from under the road (two parked where there were four: the other places are under it).
  `tools/sky-audit.mjs <circuit>` lists every kind of prop with road straight over it; with `"name:radius,…"` each instance.
  The fort's fuel `tank`s were given their real footprint (12.5 m, it was 8: a floodlight and a container stood in one).


### 2026-12-12 · 4au. Round 7 merged on six circuits; the owner softens "not earth" (12 December)

- **Starfall / Dreadnought** (log: review/progress-r7-starfall-dreadnought.md): drives (seven gimballed chambers in a finned
  shroud), turret, casemate, x_turret, bridge under armour plates, crane clamped to the truss it builds, cratered rocks
  (`craterRock`, shared; `deeprock` for the far belt), the shuttle is a station ferry (+ `shuttlefly`), the fighter a
  fleet craft, hardsuit astronaut. Placement: a drive plume ran 8 m under the road (drive lowered); beacons, rigs, dishes,
  satellites and modules keep their lines clear of road; fighters out of the crowd stands; a glowAnim stopped the glow
  moving with its body on x_head, x_hauler, x_drone (removed).


### 2026-12-12 · 4av. Rapids and Wake round 7, Starfall and Dreadnought round 8 (12 December, late)

- **Starfall / Dreadnought** (review/progress-r8-starfall-dreadnought.md): the freighter convoy flew through the ferries'
  pattern (raised); parked shuttles out of the bay wall; fighters spaced on the deck. The `fighter` is an original space
  interceptor (+ `fighterfly`), astronauts life-sized (they were 5–9 m giants) with round limbs, pack and tether; holo,
  capital, saucer, ports, the carrier (air fields across the hangar mouths, lifts, catapult housings, arrestor emitters,
  deck-edge armour and lights); kit `x_shuttle` is the ferry at a tenth size (was an Earth orbiter).


### 2026-12-13 · 4az. CHECKPOINT: rounds 8/9 of the last three helpers merged; everything verified on a quiet machine (13 December)

- **Starfall / Dreadnought round 10** (review/progress-r10-starfall-dreadnought.md): the DRIVER'S EYE tour was only begun
  (Starfall s 0–5400 read; no fixes): its ranked findings are in the list of what remains, below and in NEXT.md.
  `tools/tour.mjs`: a frame whose s falls in a jump gap puts the car in mid-air and every later frame of that page is black
  (gaps: starfall s 2886–3037, 3337–3488, 3788–3938; dreadnought s 440–611, 3089–3360, 7898–8100): skip them, new page every 36.


### 2026-12-13 · 4bc. Round 11: the driver's eye (13 December) — IN PROGRESS

- Main's own, done while they run (`render/TrackMesh.js`, `render/Ocean.js`), published as `1797142338-1576` (all eight load
  clean; the sea's mesh went from 53k to 28k triangles, same look). The helpers' copies are of `e437`: these two files are
  main's, so nothing of theirs conflicts.
  - Starfall finding f1, "teal chevron sign panels cut across the Zero-G Tube's rings": they are BOOST PADS up the glass
    wall of the pipe (pads at a = 35.8…45.8 of a 40.8 half-width: the pipe is closed). The glass is all but unseen, so a
    pad read as a sheet of light hanging in space. A pad that lies on a pipe's glass now gets the dark plate that pads on
    water get, bent to the wall (`_buildPads` `addStrip`: `onGlass`, eleven points across).
  - Finding f2, the white-hot blob ahead at s 3000: the front face of the landing's nose, square to the driver, throwing
    the car's own lamp straight back. The face of every lip and landing now LEANS BACK under the road (3.4 m at its foot:
    `sp()`), and its half-metre pale band is a 12 cm line. Seen at s 3000/3010 at night: a dark prow with a thin line.
  - check quick clear on starfall, frostbite; rapids clear with `errs 90000` (the short watch fails on a loaded machine).


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

- STARFALL: crates; the Spindle as one tower (props/spindle.js) with running lights; Gravity Lattice as frames; holo signs with
  projectors; rounder asteroids; ring panels with windows; tanks with straps; convoy = real container freighters with modelled
  nozzles and soft exhaust (shows/convoy.js, props/convoyship.js).

- Starfall: start line +3 to 4 % triangles by the unreliable counter (frame time fine); x_crate 14 tiny fighting pairs;
  `plasma` loop hoops at s 6600-6960 plain (Starfall.js); Geo.js `_settle` can turn thin boxes inside out.


### 2026-12-13 · 4bh. ROUND 14 (13 December, evening): decals, fewer triangles, and what a frame really costs. Built on 4bg.

- STARFALL: the fleet's plasma and lamps one draw each; far versions for ringpanel, spindle, convoy ships, astronauts; windows
  of ringpanel, dome, capital as decals; solar stiffeners, sat ribs. The convoy's containers are finely corrugated now where
  they had three bold posts a side (A DIFFERENT LOOK close up: the owner may want the posts back). Keel out of the jump gaps.
  A construction arm at s 2424. The owner's freighter ('shuttle') untouched.

- THE ALIASING HALF OF THE FAR FLICKER the owner complained of: dense lit detail under a pixel (Deeps town street's lamps,
  signs and windows at 300-900 m; Starfall's station and asteroid field). To try: a far fade on glowMat for sub-pixel lights,
  a far-pixels-only resolve in PostFX; measure with `flicker`.

- FEWER DRAWS: nothing was done about the count itself. Movers are drawn near at any distance (each needs a far shape swapped
  in its scenery's tick, as Starfall's `_ferries`).

- THE OWNER'S CALL, untouched as before; new things he has not seen: every rebuilt prop named above, the camps, the arm at
  Starfall s 2424, the convoy containers' corrugation.


### 2026-12-13 · 4bi. ROUND 15 (13 December, night): FEWER DRAWS, the rest of the far flicker, round 14's leftovers and a review of it. Built on 4bh.

THE REVIEW OF ROUND 14 (issues/r15-review.md; a helper that changes no code). Found and cured: the forge's far chimneys lit;
Starfall's solar backs and the convoy containers' corrugation too faint from the road (THE GEOMETRY IS BACK: both round-14
conversions undone); the Solstice monolith's shards hanging free (now on tethers from emitters; its foot spike = three rings of
light); the balloon's basket a cube (wicker, sandbags, a pilot); a pod lantern; the pagoda's and seatwin's far versions.
NOT FAULTS: "a line across the road" = the expansion joints painted into the road texture every 6 m (RoadPaint, deliberate);
the chalet's "red far version" (the near one's red shutters are a companion prop the props sheet does not draw); the snowshed
(joins up in place); the 254-triangle `whale` (placed nowhere; rebuilt anyway); the gorge's "grey wash" = the boost-pad flash
(`at(5800)` puts the car on a pad). THE CROWD: no visible change of shape at 20 px or 8 px on four circuits.
OPEN from it: the first frame after a long camera jump is washed pale (exposure adapting): matters only if a respawn shows it.

- STARFALL: parked freighters have a far version inside their batch beyond 450 m (1,148 triangles; loses glazing panes and
  transom detail; judged magnified only); the rocks under the construction arm are gone.


### 2026-12-13 · AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)

- STARFALL STANDS (prop `gallery` in scenery/Starfall.js; world/props/standfield.js, new): were pressurised boxes with solid
  sides and roof, and a front pane made of the kit's glow, WHICH IS OPAQUE (a "faint sheen" of it is a black wall: never use
  glow geometry for anything meant to be seen through). The owner: "just add a forcefield .. they need to be able to see and
  if I can't see them they are just wasting compute". Now an open stand: tiers, back wall, five ribs with emitters, and a
  field of added light (rim, honeycomb that fades with distance, a climbing pulse), every stand in one draw.
  Start line 3.30 ms a frame (before: 3.41). check quick clear, lap-test starfall boost PASS.

- DISTANCE FLICKER (the owner: "stuff in the distance is flickering bad in current builds and did less so in much older
  builds"): NOT FIXED. Tried: a ceiling on how bright far surfaces may be drawn (the idea: sub-pixel HDR lamps under 4x MSAA).
  Measured with the new `__review.flicker(s)` (Remote.js): no difference (Starfall s 2377: 23.3 without, 23.5 with), so it was
  taken out again. `flicker` moves the drone camera along the road, so a curving road inflates it: next time measure with a
  camera that only slides sideways. Still to try, in this order: (1) draw larger than the screen where the card has room
  (High is scale 1.0; frames are 2.3-4.7 ms of 6.06), (2) stop drawing sub-pixel detail far off (a far cut-off for fine
  batches: lamps, lattice, windows), (3) roughness raised with distance on metal (glints), (4) check chromatic fringing and
  motion blur at distance.

- STARFALL'S STATION FERRY (props `shuttle`, `shuttlefly`: `ferrySec`/`ferrySkin`/`ferryB` in scenery/Starfall.js). The owner
  of the old one: "too.. simple, blocky, childish.. not sleek .. back fins would do nothing in space .. no elegant curves (I do
  like edges but they are all straight) .. engines not scifi enough, not emitting good light or trails .. round engines
  suggest chemical engines but these people are more advanced". REBUILT as one lifting body: ten chine lines, each a curve,
  through 31 stations (smooth along a strip, a hard edge across a chine: `ferrySkin` gives each strip its own normals); a
  leaf-shaped wing flowing out of the flanks; nothing standing up (no fins, radiators or nacelles); canopy band, spine,
  docking ring, light-line on the wing's edge; THE DRIVE is a slot with emitter vanes in the stern and a seam in each wing's
  trailing edge, and in flight three flat ribbons of light (Plume.js slots, added to each mover). Seen flying from two sides
  and parked on its gear. Starfall start line 3.37 ms. (What he said of that ferry is about that ferry: it is NOT a taste to apply to every other craft.)
  The other ships (Starfall's freighters and convoy, Solstice's interceptors, the Dreadnought's fleet) have NOT been reworked
  to this standard.

- THE FERRY AGAIN, the same day (the notes just above describe a thin "lifting body" dart: THAT IS GONE; the owner threw it out
  twice: first for being bare, then "you just glued shit to your design" when fittings were added to it). What he wants, in
  his words and from three reference pictures of small freighters: "chunkier, not wings .. less of a dart .. not colorful,
  don't just cover the outside in tons of loose things .. finer details in the texturing, panel lines, small vents, little
  details, subtle faded alien lettering, greys on greys on greys with some white .. shiny metallic parts .. dark greys, dark
  lines, more detailed mechanical parts near engine areas"; "angled lines and diagonal and diamond lines look more futuristic
  than just rectangles"; "the angles should follow or run along with the hull shape"; "a highlight stripe that runs along the
  back and bottom front to stern"; "alien lettering in spots suggesting it is numbering, company names, important mechanical
  info"; "no weird fins"; "think small freighter, less of a single seater fighter". He also asked to be SENT PROGRESS STILLS
  in the chat while this ship was being worked on (SendUserFile of the screenshots; they are saved under
  /tmp/claude-tool-results/…).
  WHAT IS BUILT (`ferrySec`, `ferrySkin`, `ferryB` in scenery/Starfall.js): a thick eight-sided slab hull 22 x 8.6 x 4.4 m, a
  bull nose with the flight deck's glazing let into it, the after deck a step higher; no wings, no fins, nothing standing
  off her; greys only, a white stripe down her back and her belly; courses of plate swept back like chevrons; two docking
  rings and two slatted intakes let into the deck; her engines against her flanks in a fairing (intake housing, banded drum
  with a bright band, open machinery: core, injector rings, plates, pipes, a pump; actuator rods; an eight-sided emitter);
  lettering in the fleet's figures (`write`, `note`: hull number, line's name, instruction plates).
  A NEW SURFACE `hull` (world/Surface.js index 14; render/SurfaceTex.js `MAKE.hull`): fine panel seams in courses, blocks
  cut in diamonds and by diagonals, fasteners, small vents, inspection covers, faded figures. Any ship can use it
  (`s.surf('hull')`).
  NOT DONE on her: the owner had not yet judged the last stills (freighter2-*.jpg); from far off the plating is busy; the
  parked one (prop `shuttle`) was not looked at again after the rebuild; the old comment above `FERRY_S` still describes the
  dart; the other ships are untouched.

- THE FREIGHTER, LATER STILL THE SAME DAY (each line is something the owner said after seeing a still; all are done unless
  marked). PLATING (`MAKE.hull`): "too busy .. much larger panels and spaced lines, you fit like 4x the panel density" (courses
  2 m deep now, R 4 / C 8); "panel lines thinner .. too thick, and too dark" (one texel, tone -0.3). LETTERING: "closer to the
  color of the hull, it is too dark" (LET/LET2/LET3, a shade under the plate); "more circles in the lettering, and some
  curved lines" (`write`: each figure at most two straight strokes plus a ring and/or an arc). "whats with these weird
  fins?" (the engine's square heat plates stood out past its housings: gone). "the nose has a weird extra panel stick up"
  (the stripe was planks that overshot at the nose's corner: it is a `ribbon` painted on the skin now). LIGHTS: "subtle
  lights .. tiny .. some solid some very slow blinking .. chosen intentionally" (steady tiny lamps in the prop: docking ring
  marks, stern light, hatch lamps, red/green on the engines, status lamps; blinking ones are points added to the flying
  ships, world/props/shiplights.js: beacons on back and belly, a red nose lamp, the power bays' blue). "an exposed piece ..
  emitting blue light .. a few vertical parallel tubes embedded into the engine side .. like a small access hatch" (THE
  POWER BAY in each engine block's outboard face). ENGINES: "look very unfinished .. whole rear unimpressive"; "again no
  fins, why are there fins sticking up from the engines" (the actuator rods: gone); "should not flare out, they should feel
  like an extension of the body but have stuff recessed in them" (each engine is an eight-sided BLOCK OF THE HULL, plated,
  hard against the flank on a web; a bay amidships open to the machinery between the block's four longerons; intake slats
  let into its top; its exhaust a well a metre deep: ring, two layers of vanes, spindle, field; the transom has a frame,
  the slot, a ringed port between two louvre bays, four sockets, the line's name). UNDERSIDE: "details suggesting hatches for
  landing gear, and a boarding ramp" (ramp door, gear doors, hinges, seams, lamp, note; shut when flying). PARKED: "tall
  landing gear out, boarding ramp lowered, the inside above the ramp can be a solid black opening" (six legs, feet 5 m under
  her origin; prop `shuttle` is placed at deckY + 5.5 now; ramp down with treads and a lit doorway).
  FOR THIS SHIP (not a rule for the project: the owner, later: "that was rules for this ship, stop mistaking things as a
  project rule"): no fins, no wings, nothing sticking out or flaring; detail let into the body or in the texture; greys
  with a little white; stills sent as it was worked on.
  NOT YET JUDGED BY HIM: the engine blocks and transom, the lights, the underside, the parked mock-up (stills
  freighter3-*.jpg were sent). Not looked at by the coordinator: the blinking lights in motion, the belly from below in
  flight, q=medium.

- THE "FINS" HE KEPT CIRCLING, AND WHY THEY KEPT COMING BACK: in the prop kit `s.box(w, h, d, x, y, z)` STANDS ON y (its
  foot), it is not centred on it (world/Geo.js; `beam` is the centred one). The coordinator wrote every upright part of the
  freighter as if centred, so each stood half its height too high: the engines' square heat plates, the vanes in the wells
  (three black rods above each engine), the transom's frame (two posts above the deck), the web between hull and engine (a
  dark plate beside each well). All put right or removed. CHECK THIS FIRST whenever something "sticks up".

- THE FREIGHTER'S COST (the owner: "do all the ship performance fixes, and feel bad for making 3d text, absurd"). Measured on
  his card at Starfall's start line, High: before any ship work 3.30-3.41 ms; with the finished ship 3.60 ms, 3.35 M
  triangles, 686 calls. THE LETTERING BUILT OF BOXES AND RINGS WAS 16,000 OF HER 27,000 TRIANGLES: he had asked for lettering
  in the TEXTURE. Never build lettering, markings or panel detail out of geometry: it goes in the surface texture.
  DONE: (1) no geometry lettering (`write` returns at once; her figures are in SurfaceTex `hull`, now with rings and arcs);
  the prop is 10,988 triangles. (2) a far version, prop `shuttlefar`, 696 triangles, swapped in beyond 700 m by scenery
  `tick` (`this._ferries`); at the start line 8 of the 9 flying ones are far. (3) far off, her glow mesh and the ribbon from
  her transom are not drawn (three draws a ship for five). (4) the plasma takes 10 or 16 samples a ray far off for 28.
  NOW: 3.56 ms, 3.10 M triangles, 678 calls. The triangles are back where they were; the frame time is NOT (about 5 % over
  the circuit before the ship; the measure wanders by 0.1 ms). What is left is most likely the nine ships' plasma and their
  other see-through draws: not separated out yet. NOT DONE: sharing the plasma, ribbon and lamps of all nine ships in one
  draw each (they ride on moving groups: it needs their matrices written every frame); the parked ships have no far version.

- DECALS (world/props/decals.js, new; the owner: "do make it support it, stop cutting corners"). `figureSheet()` is a sheet of
  the fleet's ten figures (made by arithmetic, no canvas); `decalGeo(list)` makes one mesh of flat patches, two triangles a
  figure, each placed exactly (`at`, `ax`, `up`); `decalMaterial()` is unlit and DARKENS what is under it by a third (or
  lightens it, `pale`), so a marking is always a shade off its plate. The freighter's markings (`ferryDecals()` at the top
  of scenery/Starfall.js; `ferrySec` was moved to module level for it): hull number on each side and on the deck, the line's
  name along each side and across the transom, instruction plates by the docking rings, intakes, transom bays and on each
  engine: 98 figures, 196 triangles, one draw; on the flying ships when near, and on each parked one.
  A PROJECT EXPECTATION, stated by the owner as general: "I expect decals and textures to be used to keep our models'
  performance good, if you have been using geometry when a decal would have looked the same if not better, you better fix
  that when we do our next passes". PINNED BY HIM for a later session: sweep every model for geometry that a decal or the
  texture would do as well (lettering, signs, panel lines, slats, small lamps, markings), and move it. His idea, not done:
  give FAR versions a few large decals (the hull number) as cheap detail; it costs one more draw a far ship.

- STARFALL, LAST THINGS OF 13 DECEMBER. (a) THE HOVERING STANDS (prop `saucer`, four of them) had no field: "random stands in
  the map in other spots that you did not match". Each is under a dome of the same field now (`standDome` in
  props/standfield.js; Starfall overrides `_stand` to collect them). (b) Z-fighting at a gallery's end: the field's end fans
  lay in the faces of the stand's stepped sides: moved out (HALF 22.62). (c) THE PARKED SHIPS ARE GONE from behind the stands:
  "pointless, no one can even see them there, and they are rotated clipping into the wall" (the loop is still there with its
  limit at 0). The parked prop `shuttle` (tall gear, ramp down) is placed NOWHERE now: the owner has to say where a driver
  should see one, or the next session picks a spot beside the road and shows him. (d) THE RAMP'S DARK OPENING was missing
  ("the ship ramp is missing the dark opening I said I wanted"): the black panel had been put above the belly's skin; it
  hangs under the stripe and plating now. NOT SEEN by the coordinator (no parked ship to look at).

- PARKED SHIPS, WHERE THEY ARE NOW (the owner: "just make some room for them next to the stands"): the last place in each row
  of galleries (u > 100: s 224, both sides) is a parking stand in place of a gallery: one freighter each side on her tall
  gear with her ramp down, lying along the road 19 m outside its edge, her decals on her. Seen from the road (dark there: she
  is on the unlit side). The ramp's dark opening was not seen from below by the coordinator.

- THE APRON BY THE START (the owner: "why have you not stuck a ship in this completely unused open spot?"; "this could fit 2, 3
  ships easy.. maybe even at angles and ramp facing toward the road"; "you can get rid of those yellow things .. why are these
  yellow things littered all over like garbage anyways? they don't seem intentionally placed or organized at all"). `park(f,
  side, a)` in the galleries' loop: three freighters on the pit-side apron (side -1, u 55 / 71 / 87) and one at the end of
  each row (u 112), each at 52 degrees to the road, nose and ramp towards it, 22 m outside its edge. THE DECK'S DEPOTS
  (`tankd`: yellow tank clusters, sixteen random tries along the bay) ARE NO LONGER PLACED; their random numbers are still
  drawn so nothing after them moved. The depots that float in space (`tank`) are untouched: he may mean those too; and what
  he said about them is fair of any scattered prop: placed by dice, not by purpose.

- THE PARKED SHIPS, CORRECTED (the owner: "I said ramp toward the road and you angled them away, I want to see the ramp while
  driving, also I suggested to the right of the wall and you put them left of it, you just aren't doing what I said"). "The
  wall" is the third portal's leg (portals at z = -8, -70, -132; the start gate at -124). Now: two freighters BEYOND it on
  the pit side (u 76 and 93: z -152 and -186) and one at each row's end (z -224), each at 54 degrees to the road with her
  nose and ramp towards the road and BACK towards the cars coming. STILL WRONG, seen in a still from the driver's height:
  the bay's deck is 2.6 m BELOW the road behind a barrier, so from a car only her upper hull shows and THE RAMP IS HIDDEN
  whichever way she faces. To show the ramp she has to stand at road level: a raised landing pad under each (new prop), or a
  gap in the barrier. Not done; the owner has been told.

- THE DISTANCE FLICKER IS (ALSO) Z-FIGHTING, AND WHY (the owner's recording of the convoy, split into its 96 frames: the END
  FACES of the freighter's containers change colour from frame to frame). THE DEPTH BUFFER CANNOT TELL NEAR-TOUCHING FACES
  APART FAR AWAY: the world camera's near plane is 0.6 m and its far 90 km (render/Graphics.js), 24 bits: about 2 cm at 450
  m, 10 cm at 1 km, 40 cm at 2 km. ANY TWO FACES CLOSER TOGETHER THAN THAT, ONE IN FRONT OF THE OTHER, FLICKER AT THAT RANGE.
  That is why "stuff in the distance flickers in current builds and did less in older ones": rounds 12 and 13 added plates,
  frames, trims and lamps standing a few centimetres proud of what they are on, everywhere. FIXED HERE: the freighter's
  containers (prop `freighter`: a dark plate stood 10 cm in front of each coloured end; it is a collar short of the end
  now); the new ship swaps to her far model at 450 m (her plating stands 4 cm proud). A props's `far` version is only drawn
  for heavy batches (Scatter), so a few big things far off are drawn with every near detail.
  NOT FIXED, AND WHERE TO LOOK: every other model with parts a few centimetres proud that is seen from far (stations,
  domes, arrays, the other ships). SUGGESTIONS, the coordinator's own, not asked for by the owner: (1) raise the world
  camera's near plane (0.6 -> 1.5 m is two and a half times the precision everywhere, at the risk of clipping things that
  pass very close to the chase camera); (2) a logarithmic or reversed depth buffer (the real cure; every custom shader and
  the post chain's use of depth would have to follow); (3) far versions that are actually drawn for big distant things.
