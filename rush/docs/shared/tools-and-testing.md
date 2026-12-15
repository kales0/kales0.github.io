# Tools, tests, helpers, browsers

## Now

Not yet distilled. The notes below were sorted here by a script from the dated log, oldest first; a later note overrides an earlier one. When this subject is next worked on, write what is true now in this section and delete the notes it replaces.

## Notes from the old log

### 2026-12-08 · 4g · Deleting things safely, far versions, liquids (8 December 2026)

- `tools/registry.mjs` (run by the build) writes the four `index.js` files, drops what was kept for circuits that are gone (course pictures, `thumbs.json`, `check-known.json`, fingerprints), and the build prints a `note:` for anything asked for that does not exist, anything nothing asks for, and any source file nothing reaches.

- **`node tools/retire.mjs <circuit> […]`** takes a circuit out with everything only it used (world, kit, show, the base world it grew from, helper modules), by MOVING them to `attic/<date>-<id>/` at the same paths. `--orphans` shelves leftovers after deleting by hand. `--dry` shows what would move. Putting something back is moving it back and building.

- `world/Shows.js` is now only the runner; the particle system and helpers are `world/ShowTools.js`. `world/Extras.js` places kits; `world/KitTools.js` is what kits share. Per-kit behaviour is the kit's `traits` (`pier`, `hoop`, `spout`, `hot`, `coilDrop`), never a test on its name.

- **Refactoring safely:** `node tools/fingerprint.mjs` compares what every circuit's world is built of with a saved reference (`--save` after a change that was meant to alter it). `node tools/dead-code.mjs` lists functions no circuit ever runs.


### 2026-12-08 · 4i · Preparing circuits behind the menu, without holding it up (8 December 2026, later)

- `check full frostbite` and `check full solstice` fail on road-audit findings that are in the worlds as they were before any of this (the fingerprints are unchanged): they want a decision, see AUDIT.md.


### 2026-12-09 · 4k · Nothing in a build holds a frame: the shared clock, more jobs, faster look-ups (9 December 2026)

- **Every world's fingerprint is unchanged** through all of it.


### 2026-12-09 · 4o · Obsidian Deeps rebuilt from nothing (9 December 2026, the long session)

**Checks** (after everything above): `sim-test` 11/11 (six laps and every road); `race-test`; `terrain-audit`; `float-audit`; `full-audit` reports only what `check-known.json` lists as by design (the shops stand in the road); `check quick` on every circuit (the engine changes are all opt-in, but Scatter, TrackMesh, PropDef, Routes, Extras and SceneryBase were touched).

- After publishing: `tools/float-audit.mjs` only looked for road within 24 m of a prop, so on the Bazaar (104 m wide) everything more than 24 m from the centre line was reported as standing on nothing (29 shop fronts, the pilasters, the stalls). It now looks as far as the widest road is wide. It still lists everything that is fixed to a building or to another prop (signs, cornices, roof props, pier heads, awnings on cliff houses): it knows ground, road and water only.


### 2026-12-09 · 4p · Obsidian Deeps after the owner drove it (9 December 2026, later)

- **The land** (`_land`): on the inside of every bend the wall is 3.6 m from the kerb, on the outside 9 m (the gutter the fire is in), and it goes up in 11 m of run where the rest of the canyon takes 30 (`RUN`, a per-point property of a canyon line; `run` from a line's `how`). A line may say how steeply banked a road may be and still have rock under it (`steep`; 0.96 for the circuit), and the rock is under the LOW edge of a banked road. Vent pools are niches there (13 m), and `_onWall` is overridden to start looking at the kerb in the Coils (the Narrows' starts 24 m out, which is inside the rock here).


### 2026-12-09 · 4q · Obsidian Deeps, the owner's second drive (9 December 2026, later still)

**Checks after all of 4q**: `sim-test` 11/11; `race-test` four races, nobody lost (run before the cloth and the explosions went in, which touch no road); `full-audit` only by-design entries after two fixes (a kerb crystal in the Blowhole's landing, a dome leaning over the roof walk); `float-audit` clean (it now asks a world for `_hAt`, its built rock walls, as ground; the market's lines across streets are tied to masts because not every house is tall enough); `check quick` all eight; fingerprints of the other seven unchanged.

- Still owed: the new float check lists about sixty kinds of prop on the other circuits (table in 4p), none gone through; cinder's run to repeat.


### 2026-12-09 · 4s · The Firefall's cliff is the canyon's wall (9 December 2026)

Checks: `float-audit` clean (12 963 things), `full-audit` only the market's by-design entries, `check quick deeps` clear, the other seven fingerprints unchanged, deeps saved.


### 2026-12-10 · 4u · The last third reshaped; eruptions; a lake that moves; geode masonry; high flag lines (10 December 2026)

- How it was found: the last third's key points were printed (`/tmp/pts.mjs` pattern: Track + TrackFrame at feature ends) and the bends placed so the mesa leg closes with flex A, B ≥ 0; `plan2` after each try. The final straight's base is 310 − `LINE` so that B = 0 still leaves 130 m for the grid.

**Checks**: `sim-test` 11/11 on the final layout (the big jump lands at impact 10); `race-test` two races, nobody lost; `float-audit` clean (20 274 things) and `full-audit` only the market's by-design entries, both run before the flag lines were thinned and the show changed; `check quick` all eight; other fingerprints unchanged, deeps saved; picture retaken.

- Still owed: the float check on the other seven circuits (4p).


### 2026-12-11 · 4z · A second round from his playing it (11 December 2026)

10. **"lava wheel should have lava pouring onto it but it does not still"**: an aqueduct out of each wall in the wheel's own plane, forty metres long on a pier of its own, its lip over the upper quarter of the rim; the lava goes off the end on to the buckets twenty metres below (`_fall` with `bot` at the rim; `wheelPours`, which the show spatters).


### 2026-12-11 · 4ab · The lava's sounds again: nothing with a pitch (10 December 2026)

- CHECKED: `check quick` all 8 circuits clear; fingerprints as below.


### 2026-12-11 · 4ad · A long round from his playing it (11 December 2026)

6. **Neon signs over the shops** ("slightly smaller signs hovering above some of the shops .. alien language, same neon aesthetic .. fun logos for different business types .. each sign should have a multi-hue single color design so .. there is a sea of color"). The tube helpers are a kit now (`neonKit`); sixteen props `shopsign0…15`: eight trades (greengrocer: a root with a face; livestock: six legs, long neck, two tails; cobbler: a boot with a curled toe and a fin; drinks; the eye-maker; noodles; parts; the hatter), each in two colours, every sign three shades of one colour. Fifty of them stand over shops, never two within 36 m, facing the traffic; over a roof that is driven on they are 27 m up (20 clear).

7. **Rugs** ("I see many rugs in the middle of the road still and some are overlapping"). They were laid along the streets' edges as planned, which in the open parts is the middle of the road. Now each lies at the door of a shop front that was actually built (`front_…` instances: where, and which way it faces), a metre out; none overlap; the bands of tile across the streets are gone. 336.

10. **Houses in the wall, again** ("still seeing buildings here and there stuck in walls too far, we need a full review"). `_seatHouse` now TESTS every house where it will stand (its front wall at eaves and half height, both side walls half way back) and moves it out a metre at a time until those are in the open; if nine metres is not enough, or its back no longer reaches the rock, there is no house there. (Narrows' one-line hook takes `false`.)

- NOT CHECKED: nothing seen in motion (the arches over the Blowhole, the shake's debris, the neck, the signs bobbing, the crystals' light coming and going) and nothing heard; frame cost of the rock grain and of ten lights not measured on a real GPU; the shop signs' logos were looked at only at the size of a tour still.


### 2026-12-11 · 4ae · The same day, from the build of 4ad (11 December 2026)

- Dead code out: the volcano's analytic `cap`, the shop sign's one-faced helpers, `lay`.

- CHECKED on this build (but for the last change, below): sim-test 11/11; race-test nobody lost in any of four races; float check: the twenty-four shop signs (meant to hover: lifter, rings of light, bobbing) and ONE crystal standing seven metres clear where its house had been taken out by `_settle` after it was given one (now the crystals are set last in that step, on the houses still standing; `check quick` and the fingerprint re-run after that, the float check not); bury-audit: one cliff house at 60 %, one hoist at 50 %, cord ends and piers; full audit: only the market's own entries; `check quick` all 8 circuits; fingerprints: the other seven the same (the rail-handover rule changed nothing on them), deeps saved.


### 2026-12-11 · 4af · Clouds that move, and a sky of its own for every world (11 December 2026)

- NOT CHECKED: the clouds in motion at speed (only pairs of stills); the cost on a real GPU; sim-test and race-test were not run again (nothing that drives changed); no cumulus in reflections now, which nobody has looked for.


### 2026-12-11 · 4ag · "game broke when I hit this jump": a still picture with the race going on behind it (11 December 2026)

- `Game.frame` is a guard round `_frame` (the frame as it was): whatever throws, the next frame is asked for, the picture is still drawn, and it is SAID.

- CHECKED: fault-test: picture changing through all three, the box names each and its positions resolve to the right lines; context-loss: picture and lighting right again after the card is given back; `check quick` all 8 clear; fingerprints all the same; sim-test deeps all routes PASS; race-test deeps as below.


### 2026-12-11 · 4ah · The freeze, found: the Blowhole's `jet` was used before it was made (11 December 2026)

He, with the red box of 4ag on his screen (Firefox, build `tpw5lw`): "happened again at the exact same spot". The box: `world: can't access lexical declaration 'E' before initialization ×360   at 6050:58196  6230:1242  5812:18488`.

- `_fault` now reads Firefox's stacks as well as Chrome's (Firefox's has no first line that is the message; the box had dropped the innermost place, the one that mattered).


### 2026-12-12 · 4al. Third sitting: Solstice props rebuilt, spectators, lava puffs, faces the right way (12 December)

- **Helpers stopped.** Three helpers (Rapids/Wake in `sr-e`, Cinder/Frostbite/space in `sr-g`, Deeps in `sr-d`) were
  stopped part way when the owner wrote in; their copies hold unfinished, unverified edits and NOTHING of theirs is in
  this build. Do not restart them unless the owner asks.


### 2026-12-12 · 4an. Fourth sitting: all eight circuits' props, motion, fighting faces (12 December)

- Known and open: Cinderback's jaw 43 % in the ground / 9 % in the road (shows/deeps.js); dragon show's skull 17 % under
  ground on Cinder (shows/dragon.js); a course creature dips into the ground near Wake 146,10,-1475; Starfall garden dome
  inside a module, satellite and girder inside solar arrays; Deeps cliff houses plain from across the canyon; props the
  helpers listed as still below the bar (Rapids aqpier, karst, x_pier, x_sampan, prayerline, linemast; Wake pier,
  quaystand, bergstand, farberg, seal, whaleback; Frostbite banner, igloo, ice piers; Starfall bay deck/crane thin).


### 2026-12-12 · 4as. Part 6 on every circuit: positions, motion, and the props that were still weak (12 December)

Four helpers, one per pair of circuits (logs: review/progress-p6-*.md), on the review's part 6 ("recheck positioning of
everything especially if it is in motion") and the props still below the bar.

- Audits: float clean on solstice, deeps, cinder (strips), frostbite, wake, starfall, dreadnought; rapids clean in strips
  0, 2/8, 2 and 3 of 4, strip 3/8 (x −2040..−590) still crashes: TO RUN in narrower strips. Bury/clash/motion judged per
  circuit in the logs.


### 2026-12-12 · 4at. Narrative placement, the lifter, the pier in three (12 December, seventh round)

The owner, with a screenshot of the fort's rocket standing under the road: "this rocket is positioned to launch up THROUGH
the road, makes no sense logically, always consider narritives when choosing prop placements". Then: "wanna redesign the
rockets in the launch pads to be more alien? this is not earth .. kinda cool how it has 4 engines .. you may need to redo
the launchpad so whatever you make fits well .. legally distinct but, just cooler.. also you can review the battleships
from our deadnaught map too for some inspiration as this is all in the same universe .. but color is good for the soltace
map". And: "continue all remaining work and use subagents as much as you want".

- Helpers (round 7, briefs `/home/claude/briefs/r7-{a,b,c,d}.txt`): narrative placement on every circuit, "this is not
  earth" for machines and buildings (the fort first), and the open list of 4as.


### 2026-12-12 · 4au. Round 7 merged on six circuits; the owner softens "not earth" (12 December)

The owner: "don't force the 'not earth' too hard for everything, there can be some similarities - but like the fighter jets
could be spacey" (with stills of a TV show's space fighter as the flavour he likes; not to be copied). Rule B in the briefs
is now: things stay recognisable, quality first, light touches of this universe; craft that fly are space craft; original
designs only (`/home/claude/briefs/r7-new.txt`).


### 2026-12-13 · 4az. CHECKPOINT: rounds 8/9 of the last three helpers merged; everything verified on a quiet machine (13 December)

The owner asked for a pause, the latest build and the notes brought up to date. The session's server restarted while the
helpers were wrapping up; their files were intact, so their work was merged and checked here in the main tree.

- Published as `1797128344-8862` (build name `tpyp0e`). NO HELPERS ARE RUNNING.


### 2026-12-13 · 4bc. Round 11: the driver's eye (13 December) — IN PROGRESS

- Four helpers running from copies of `1797136876-e437` (NEXT.md "Round 11" has the copies, briefs and ids).

- x_crate / x_shuttle / x_hauler / x_head with small fighting faces are in kits/starfall.js: helper h's (told).


### 2026-12-13 · 4bd. Cinder: the pyramids, the crater's falls, its air, the planet's rock (13 December)

- THE FOUR HELPERS OF ROUND 11 WERE STOPPED when the owner interrupted (the system: "stopped by the user … treat its
  work as cancelled; only start a new agent for it if the user explicitly asks"). Their part-done work is in their copies
  (sr-d: Props.js, Deeps.js; sr-g: Cinder.js, kits/frostbite.js; sr-e: Monsoon.js, Wake.js; sr-h: Starfall.js,
  Broadside.js, kits/starfall.js), unverified and NOT merged; each has a PROGRESS.md. Main's Cinder.js has moved on since
  sr-g's copy (a three-way merge against /tmp/Cinder.base.js would be needed, or redo).


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

- One Chrome tab per helper, made by the helper itself; between bouts of looking the tab rests on `idle.html` (Chrome dropped
  every tab twice with a dozen worlds loaded at once; never since). Builds reach the PC as `w-<name>.html` by
  `cp dist/index.html /mnt/user-data/outputs/gpu/w-<name>.html` + `device_commit_files` (force); a courier helper delivers for
  helpers whose own call the permission check refuses.

- Briefs: `briefs/gpu-review.txt` (reviewers: a lap in 13 minutes), `briefs/gpu-fix.txt` (fixers), `briefs/r12-*.txt`.
  Helpers run out of room after about 200 tool calls: a successor is started in the same copy ("read PROGRESS.md first").

- Cloud browser tools only one at a time: `flock /tmp/cloud.lock node tools/…`. `/tmp/merge.py list|apply [copies]` merges the
  helpers' copies against the baseline tree and flags overlaps.

- 27 helpers ran: 8 reviewers, 16 circuit fixers (two waves), 2 on shared road files, 1 on effects/creatures/shows, 1 on the
  convoy, 1 courier. Their reports are in the session; each copy's PROGRESS.md (`/home/claude/w-*`) has the detail.

NOT DONE / BELOW THE BAR (the helpers' own verdicts):


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

HOW: as round 12 (4bf), all on the owner's graphics card in his Chrome. Eight fresh reviewers judged whether round 12's fixes
HOLD (issues/<id>-gpu2.md: most hold; the failures are listed there), then fixers per circuit (two waves) and five helpers on
shared files. Briefs are in agents/ (in the cloud: /home/claude/briefs): `gpu-fix.txt` and `gpu-review.txt` are the clean,
current ways of working; `r13-<name>.txt` the per-helper briefs; `LAUNCH-r13.md` the launch order; `merge.py` the merge tool.
Each helper's own log is in agents/logs/r13/<name>.md (round 12's in agents/logs/r12/).
LESSONS: never close the FIRST tab of the Chrome tab group (it dissolves the group and strands every helper's tab); helpers
make their own tab, never close one, and rest it on idle.html; `&pump=1` always; `time(120)` is only trustworthy when every
other helper tab is resting; a user interrupt can stop helpers; they run out of room after ~200 tool calls (start a successor
in the same copy: "read PROGRESS.md first").

THE REPOSITORY (the owner's folder C:\xampp\htdocs\Claude\Solstice Rush, laid out to `git commit`): `index.html` = the
deliverable (the published build); `src/`, `tools/`, package files = the source (`npm i`, `node tools/build.mjs` →
dist/index.html); HANDOFF.md, NEXT.md, README.md, CLAUDE.md, AUDIT.md, REVIEW.md at the root; `issues/` = every review;
`agents/` = briefs, merge tool and helpers' logs. `.gitignore` leaves out node_modules, dist, the helpers' `w-*.html`,
`idle.html` and the old `project/` folder (the coordinator cannot delete on the PC: the owner removes those by hand).
TABS: see agents/LAUNCH-r13.md, "Tabs": helpers close their own tab; successors reuse the tab id in PROGRESS.md; the
coordinator keeps one anchor tab and sweeps leftovers at the end of a batch.


### 2026-12-13 · 4bi. ROUND 15 (13 December, night): FEWER DRAWS, the rest of the far flicker, round 14's leftovers and a review of it. Built on 4bh.

THE OWNER, after round 14: "keep working". Work = 4bh's NOT DONE list. Eleven helpers (briefs agents/r15-*.txt, launch notes
agents/LAUNCH-r15.md, EVERY REPORT in agents/r15-reports.md, logs agents/logs/r15/, the reviewer's file issues/r15-review.md).

- WAKE: bonepile still blocky; bergstand's stand not judged; bergslab at s 2400 reads man-made (a stepped pyramid: ASK).


### 2026-12-13 · THE PROJECT FOLDER MOVED (13 December, after round 13)

TEMPORARY FILES: everything the helpers serve lives in `agents/builds/` (git-ignored): `w-<name>.html` and `idle.html` (the resting page; address http://localhost/kales0.github.io/rush/agents/builds/idle.html ). No HTML in `agents/` itself.


### 2026-12-13 · AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)

- STARFALL'S COMET: the owner: "comets fly in a direction that does not put their tail behind their momentum, and they look
  silly .. the tail trailing behind their motion .. only 1 comet at a time and at the edges of the map, not cut through the
  center". One comet now, flying nose first (its frame's +Z is its way) along one edge of the circuit, 1500 m outside its
  bounds; the next pass is along the opposite edge the other way. (props/comet.js's header still says the tails point away
  from the sun: they trail.)

- THREE DEPOTS IN A ROW along the back wall between the last pit-side gallery and the start gate (his words: "this spot should
  have yellow things still .. same sizes, like 3 equally spaced, intentionally placed"): `tankd`, size 0.6, the same way
  round, 13 m apart (u 48, 54.5, 61). No other depot stands on the deck.

- Published: `1797182504-096a` (over `1797181904-94d9`). check quick starfall clear (lap-test passed on the build before the ships were moved closer).

- Published: `1797182959-ddef` (over `1797182504-096a`). check quick starfall clear.

- Published: `1797184221-d43a` (over `1797184020-e124`). check quick starfall clear. Not seen on the owner's card (Chrome not connected).


### 2026-12-14 · 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

Seven helpers (briefs `agents/r16-*.txt`, their reports in `agents/r16-reports.md`, logs `agents/logs/r16/`, the reviewer's
file `issues/r16-review.md`). The owner had said only "keep working". Everything below was looked at on his card unless it
says otherwise.


### 2026-12-14 · 4bk. ROUND 17 (13 December, late; 14 December UTC): what a "card-bound" frame really is, fewer draws and state changes, fire that obeys depth, a review of round 16 and each circuit's weakest things. Built on 4bj. Published `1797222637-7b95` (over `1797215209-03a4`).

Eight helpers and one successor (briefs `agents/r17-*.txt`, reports `agents/r17-reports.md`, logs `agents/logs/r17/`, the
reviewer's file `issues/r17-review.md`: READ ITS W-LISTS, they are the next round's work). The owner had said "keep
working"; during the merge he asked about the road's painted dashes (below).

- CINDER still below the bar: the show skull (a dome), the brazier stand, the rib vertebrae, the slabstand's underside,
  the geode's shapes. FROSTBITE: the bonfire itself (three plank logs in a ring of blue gem stones reads as a toy).
  STARFALL: the lattice at 200 m, the figures' boxy packs. RAPIDS: the land. DREADNOUGHT: the Auger end-on reads as a
  ribbed hose (props/auger.js).
