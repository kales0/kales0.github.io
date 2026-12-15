# Menus, HUD, options, sound and music

## Now

Known current on 14 December (the rest is below, undistilled):
- Sound: car loops exist only during a race (`Audio.world(on)`); nothing but music can sound on the menu. He has not heard the title burst since.
- Options: "Lower quality to maintain performance", dynamic resolution, super sampling (when dynamic is on), render scale 50-200 % (when off); blur, bloom and shake are on/off; bloom and blur greyed on Low; no speed units; sliders drag; an info box shows what the chosen quality does.
- HUD: no feed, score, combo, player list or boost reminder; BOOST is written in the meter; location popups show the name only. The hidden code stays.
- A cut-off session writes a "black box" line shown as a toast on the next start (for the Firefox crash).

Not yet distilled. The notes below were sorted here by a script from the dated log, oldest first; a later note overrides an earlier one. When this subject is next worked on, write what is true now in this section and delete the notes it replaces.

## Notes from the old log

### 2026-12-07-and-before · 4d-5 — after `1796610676-da50`

- **The Stalwart** is approached at an angle (straight at her, out left, long banked right-hander on to her bow); she sounds her horn (`Audio.horn`, a boom with `horn: 1`) and fires `Sparks` fireworks from 520 m out. Lap 10.33 km, rev 5, flex C 298 / D 225.


### 2026-12-07-and-before · 4d-6 — after `1796613661-73c0`

- The HUD clock stops at the finish (`race.finishTime`). The Stalwart's horn is louder and ducks the engine (`Audio._duckT`).


### 2026-12-07-and-before · The Outlands Cup is gone

- Wakes: all four wheels trail a thin line when the car is slow (a parked car's wake is from the current), laid down at once when a car is placed (grid, respawn). Audio has a water layer (`waterGain`) driven by `player.wet`; the wind is quieter while it plays. Before this there was no water sound at all: it was the wind.


### 2026-12-08 · 4e · Audit, 8 December 2026 (read `AUDIT.md`)

- The other worlds are warmed in the menu after boot (`Game._warmWorld`, `_bgWarmStep`, `_bgWarmAbort`), not behind the first loading screen. First load no longer grows with the number of circuits.


### 2026-12-08 · 4f · Menus, 8 December 2026

- **Choosing a cup** (`Game.prepareCup`, called from the cup grid): if any of its circuits has not been warmed, or the circuit behind the menu is not one of its own, the normal loading screen goes up over the menu, those circuits are warmed at full speed (nothing is drawn meanwhile), the cup's first circuit is put behind the menu with a FAST preview, and only then does the cup's screen open. Nothing to do: it opens at once. While a cup's screen or the course select is open the background warm of other worlds is held (`_cupFocus`, `bw.hold`); it resumes on leaving.

- **Course select** is a grid of pictures in rows by cup (`.coursepick`, `.ctile`), with the chosen circuit's card and the options under it. Click or arrow keys choose; confirm on a picture goes to Start. The chosen circuit comes up behind the menu. Circuits in no cup get a "More circuits" row. The grid scrolls when there are more rows than fit.


### 2026-12-09 · 4k · Nothing in a build holds a frame: the shared clock, more jobs, faster look-ups (9 December 2026)

The menu prepares the other circuits a slice of a frame at a time (4i). This round is about the slices: making every one short.


### 2026-12-09 · 4q · Obsidian Deeps, the owner's second drive (9 December 2026, later still)

- NOT known: none of this round has been seen moving. The cloth's motion, the explosions' weight and sound, the Blowhole's timing, and how the braided streets drive at speed (the test driver takes twice as long through them as over the roofs, which may be too punishing) are for a person to judge. No rival took the Rooftops in the four test races.


### 2026-12-10 · 4u · The last third reshaped; eruptions; a lake that moves; geode masonry; high flag lines (10 December 2026)

**What he said** (in the order it came, while 4t's build was being played): of the Blowhole, "there needs to be explosions fire, a multi-step explosion, sound, more impressive, way more". "the last 1/3 of the map is kinda boring, pretty much anything after the [ring] jump .. could we shorten that by reshaping the map, and add some impressive stuff? I also didn't see the Wyrm anywhere .. the part where we do a jump and there is 3 possible landings .. it is too short a jump not enough air time and I just barely get to see the ground before hitting it .. then driving parts after landing are a bit too big with no interesting driving .. can be a bit smaller". "all of the buildings .. look more like something from a maritime village than a volcano planet .. I want us to have these people using geodes as a construction material .. some geode colors brought in would be good to match with the other map. I'd also like more flag lines criss crossing using the verticality of the map". Of the Cauldron: "it slows down the action too much, could we have a lot more boost pads on the routes after the jump .. and more big explosions". "the explosions thematically should resemble the volcano erupting material, rocks, etc". Of 4t's waves and splashes: "look terrible .. stretching inverse cones .. 'waves' as geometric clipping through the ground and the lava lake surface looked generally still, can you model the lava lake to have more movement to it, more liquidly .. a geometric cone is not acceptable". Then photographs of real lava fountains, and: "design like 2 or 3 dif erupting effects so it is less repetitive in game, vary their rotation and size and height". And: "do a code cleanup and optimization pass once ALL other tasks are done".

**Eruptions** (shows/deeps.js: `erupt`, `erupting`, `wave`, `bigSplash`): nothing is a mesh. Four kinds, chosen at random, each with its own size and height (± a third), turn and lean: 0 fountain, 1 fissure (a wall along a line 15–40 m long), 2 burst (one detonation on long tails, with rock), 3 geyser (thin, half as high again, in pulses). A fountain is a dense curtain of small fragments (white-yellow up the middle, orange round it, red sparks through it), each on a ballistic throw (`G_MAG`) to near `top`; a flash (never within 40 + 30·size metres of the camera) and rings of light on the lake; rocks from the vents' pool (`lob`). The particle pool is 10 240 (Shows.js; was 6 144). Thrown by: the lake at random ahead of the car (not within 90 samples of the Bazaar, whose streets `roadNear` does not know the width of); the Wyrm; fall feet (rings only); **the Cauldron** (`st.cau`: nine in 3.5 s all round the crossing when a camera comes within 300 m, every third with the big sound); **the Blowhole**, which is now a sequence keyed to the car: three cracks coming up to it (left, right, both, and their columns stand), THE BLAST at the lip (`big: 1`: the broadside sound, shake, flash, rumble) with a wall of fire across the lip, five more running ahead under the flight, a gate of two at the landing, forty rocks, embers raining after.

- The sound of a `boom` with `big` is Game.js's broadside path; without it, `audio.boom`.

- NOT known: none of it seen in motion; the eruptions were judged on two strips of stills (Wyrm's Reach, Cauldron) and the lake on stills; the Blowhole's new sequence on one strip; no sound was heard. The geode crowns' place on each roof is from the props' drawn sizes, not checked building by building. Market frame cost not re-measured.


### 2026-12-10 · 4w · The start line rebuilt; the Cinderback's roar (10 December 2026)

**The roar** (audio `roar()`): built as a throat is, not as tones. A voice of five oscillators that scoops up from 36 Hz and falls to 25; the whole of it chopped 20 to 34 times a second (vocal fry: what makes a roar a growl); four moving formants and the chest under them; driven through a waveshaper until it tears; breath through the same rattle; a thump as it starts; two echoes off the canyon. 3.5 s. NOT HEARD by me: there is no sound here. It will need his ears.


### 2026-12-11 · 4z · A second round from his playing it (11 December 2026)

5. **"lava explosions around the level don't seem to be doing explosiony sounds .. or fire sounds, kinda a mix of both"**. Every `erupt()` sends a boom with `erupt` (its size); Game.js plays audio `eruption()` by size and distance: a thump, a rush of noise swept up and then down, cracks of spatter. No more than seven a second. Not heard by me.

- CHECKED on the build published: float check clean (19 387 things; the moving sign is listed for a person to judge); full audit only the market's entries (run on the scenery as published, before the optimising of the show, which moves nothing); sim-test 11/11; race-test, nobody lost in any race; `check quick` all 8 circuits; the other seven circuits' fingerprints unchanged, deeps saved; plan2: the lap and all five routes close with nothing left over. Stills of each thing, from the seat and from a standing camera. NOT checked: nothing seen in motion or heard (the falls going down, the eruptions' sound, the roar); the frame cost was not measured before or after the optimising, which is argued from what it removes, not from a number.


### 2026-12-11 · 4aa · The lava's sounds (11 December 2026)

The owner: "you sure lava explosions are making sounds? not sure I hear them .. each lava explosion needs it's own sound, and a sound when the projectile lands back into the lava and splashes .. the initial launch sound is explosiony .. I need better sounds than what is there but I heard only 1 when many explosions were happening on screen".

**What was wrong, measured** (two tools written for it, below). The sounds were being asked for (five eruptions a second after the Coils) but: the Blowhole's and the other bursts went through `audio.boom()`, the guns' one-at-a-time voice (0.12 s lockout); the rest were limited to five a second; and what did play was level with the engine and music when nearest (most of it under 100 Hz, which small speakers do not carry) and 16 dB under them from 300 m.

- `Audio.js`: `lavaBus` (drive → tanh soft clip → gain → effects bus): everything the lava does goes through it, so a crowd is no louder than one. `eruption(vol, pan, size)`: crack (noise falling through 2300→420 Hz), whump (sine 150→36) with a triangle over it, the fire rushing up then down, rumble, three spatter cracks; a three-voice short form when far, small or crowded; pitch random and lower with size, duller with distance. `lavaSplash()`: plop (sine + triangle), slosh, a bubble chirp, sizzle; two-voice short form. No time lockout: `_lavaRoom` counts voices (96 for eruptions, 40 for splashes, apart), and each new one is turned down by how many are sounding (`1/(1 + crowd/14)`, `/10` for splashes).

**Tools.** `tools/lava-sound-test.mjs <track> <from sample> <secs>`: how many eruptions and splashes the game asked for on a stretch and how many were played. `tools/lava-level.mjs [track]`: one eruption / splash at several volumes, RMS and peak, in the mix and alone; `tools/lava-level.mjs <track> <from> <secs>`: a stretch second by second. Levels are taken on the audio thread (a worklet).

- CHECKED: `check quick` all 8 circuits clear; fingerprints of the other seven the same (audio is not in them).

- NOT CHECKED: nobody has HEARD any of it. The numbers say it is there and how loud; whether it sounds like lava is for the owner's ears. Sim and race tests not re-run (nothing they measure was touched).


### 2026-12-11 · 4ab · The lava's sounds again: nothing with a pitch (10 December 2026)

The owner, of 4aa: "it just sounds like drums and not believable .. it should be fwoosh sounds with a fire sound and an explosion on impact, deep boom realistic sounds, can you not try harder? also why am I hearing them happening at spawn / starting spot I am nowhere near the lava". And: "maybe a limit for amount of explosions playing at once but it needs to be based on distance .. since I am moving fast, I worry a limit would make all approaching things happening silent".

2. **Why at the start.** Sounds carried 1200 m (one 300 m off at half volume), and the six vents behind the stands (80 m from the grid) go off every second. `Game.js`: a burst is heard to `√size · 175 m` going up, `· 150` coming down (330 at most), falling as the square inside that: full within 25 m, half at 70, nothing beyond. From the grid the vents are now 0.15 to 0.25 of full.

3. **The limit, by distance** (`Audio._lavaPlay`). Twelve of each kind. When all are taken a new one is weighed against the faintest sounding (volume × how much of it is left): louder, which is nearer, and the faintest is faded out in 0.05 s and gives up its place; fainter, and it is the one left out. Nothing arriving is shut out by what is behind. (4aa's turning-down by crowd is gone but for the far ones: a near one is itself whatever else is going on.)

**Tools.** `tools/lava-takes.mjs [dir]`: makes the takes in node and prints length, level every 0.2 s and the share of energy in four bands; with a directory, writes each as a WAV to listen to. `tools/lava-heard.mjs <track> <from> <secs>`: every lava sound asked for, with metres away, volume and size. `lava-sound-test` now lists the volume of each one not played.

- NOT CHECKED: nobody has HEARD it. I cannot listen; the numbers say where the weight of each sound is and how loud, not whether it is believable. That is for the owner's ears, and the WAVs from `lava-takes` are the quickest way to judge a change.


### 2026-12-11 · 4ac · No vents on the ground; no sound cut short (11 December 2026)

2. **"I don't want sounds to abruptly cut off"** (of 4ab's limit, which faded the faintest out to make room). `_lavaPlay` stops nothing now: every sound plays to its end. Twelve of each kind are let in freely; past twelve a new one is played, beside the others, only if it is louder (nearer) than the faintest sounding; forty at most.


### 2026-12-11 · 4ad · A long round from his playing it (11 December 2026)

17. **The start's vents and cut-off sounds**: see 4ac.

**Tools.** `tools/lava-heard.mjs`, `lava-takes.mjs`, `lava-level.mjs`, `lava-sound-test.mjs` (4aa to 4ac).


### 2026-12-11 · 4ae · The same day, from the build of 4ad (11 December 2026)

14. **Lava audio** ("could be reduced slightly"): the lava bus is two decibels down (0.78).


### 2026-12-11 · 4ag · "game broke when I hit this jump": a still picture with the race going on behind it (11 December 2026)

**NOT FOUND.** It could not be made to happen here, and this section does not claim to have fixed the cause. What was tried, all without anything throwing or the picture stopping: the car driving itself through the Coils at low, high and ultra (`tools/drive-watch.mjs`, new); the Coils' shows and every sound they fire run 30 times over with the real audio (`tools/show-stress.mjs`, new: 39 510 steps, 763 sounds); driving by the keys, badly, with boost, drift and resets, four runs through the Long Wall at low (`tools/hand-drive.mjs`, new; four more at high ran out of time before the Coils, the software renderer being what it is); the automatic step down a tier forced three times mid-race (ultra to low); the graphics context taken away and given back mid-race (`tools/context-loss.mjs`, new).

- Inside it the world's update, each event the scenery fires (`_boom`; the list is emptied before they are played), and the sound's update each fail on their own.

- `tools/fault-test.mjs`: makes the sound throw every frame, then an event, then the world, and looks whether the picture goes on and what the box says.


### 2026-12-11 · 4ah · The freeze, found: the Blowhole's `jet` was used before it was made (11 December 2026)

- **Where it was, and why it was looked for in the wrong place.** The HUD's district name stays up until the next named one, so "SPITFIRE COILS" is on the screen all the way to the Blowhole a kilometre and a half later. 4ag's tries all stopped at sample 1300 or before; the Blowhole's lip is at 1491.


### 2026-12-11 · 4aj · A review of every circuit, begun (11 December 2026)

He asked for six things (code and performance; props in the wrong place; notes on flow; every prop judged and the worst rebuilt; the menus on a phone and a tablet; positions checked again afterwards, moving things especially). **`REVIEW.md` is the record: what was looked at, found, fixed and left, in order.** This section is only what changed in the code and how to go on.

- **Menus**: one block at the end of `ui/styles.css` (phones and small tablets). `#ui:has(#touch.on)` moves the speed and the buttons when the touch controls are up.


### 2026-12-13 · 4be. Reviewing on the owner's GPU (13 December)

- `src/game/Remote.js` (new, imported by main.js): the game answers a few named messages from the page that holds its
  frame (never code): `stat`, `go` (restart with hash options), `at` (car to s), `cam`, `drone`, `hud`, `time`
  (milliseconds a frame). Published as `1797150936-94cb`.


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

- Remote.js: `at` forces the driver's seat and returns `state`; `up()` returns after 6 s when a build throws while loading.


### 2026-12-14 · 4bn. 14 December, later still: the sound burst, the two-step load, names only, the menu's world, spikes off the road. Published `1797229929-cac5` (the last of seven small publishes over `1797227815-63a4`). (Lean: the coordinator alone, few tests.)

- **TWO-STEP LOAD** (ui/index.html). "load the fonts before showing the game loader, I hate seeing fonts pop in during
  loading.. do not show any loading ui for the fonts": the interface (`#ui`) is hidden (`html.fw`) until the six faces of
  Barlow Condensed and Unbounded are in, or 10 s have passed, or they cannot be had; the game loads behind it meanwhile.
  FIRST TRY FAILED AND HE SAW IT ("I said no ui before fonts why did I see the empty loading bar with no fonts"): it hid `#ui`
  with `visibility: hidden`, and a screen sets its own `visibility: visible` (`.screen.show`), which shows through a hidden
  parent. It is `opacity: 0 !important` on `#ui` now. NOT SEEN on a cold load by the coordinator: his eye is the test.

- **NAMES ONLY** (ui/UI.js). "I need level descriptions cut, names only, and loading tips removed, and if prix have
  descriptions.. cut them too.. we are aiming for say less, intuitive ui, obvious things are cluttering the screen": the
  circuit's blurb is gone from the course card and the loading screen; the loading tips are gone (the `TIPS` list deleted);
  cups had no description (a name and "N races"). THE RULE: say less; nothing on screen that states the obvious.
  Also the DISTRICT announcements in a race show the district's name only now (its blurb was shown under it: Game.js).

- **SELECT COURSE OPENS ON WHAT THE MENU IS SHOWING** (Game.js `boot`). "when I click select course it takes extra long
  to load level previews … ensure it is not doing something dumb like loading level 1 prix 1 every time THEN the selected
  level"; then "or we jsut have select course default to what thye menu is showing". It was a RANDOM circuit behind the
  menu, and Select Course then built the REMEMBERED one on top of it. Now the random circuit behind the menu is written
  down as the chosen course at boot (`settings.set('track', first)`), so Select Course opens on it with nothing to load.
  (For an hour it booted on the remembered course instead: replaced by this at his word. The menu's world is random again.)
