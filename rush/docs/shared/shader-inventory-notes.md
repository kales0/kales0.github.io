# Shader inventory: what the parser cannot say (19 December 2026)

Goes with `shader-inventory.md` (made by `node tools/shader-inventory.mjs`; "used in" measured by `node tools/shader-usage.mjs`)
and with the hand readings in `tools/baseline/shader-notes.json`. This file holds what needs a reason in words: rows used
nowhere or at some tiers only, the risks found while listing, and corrections to what was said before. When the usage run
changes, every row named here is read again.

## How the inventory is complete
- A row is a WRITER: a function that writes shader text. Every assignment to a `.vertexShader`/`.fragmentShader` and every
  write to three's `ShaderChunk` in `src/` belongs to exactly one writer, so no route of installing a hook can hide one.
  The tool checks this on every run (writes found = writes in rows; replaces on shader text all inside writers).
- Each writer is linked to every way it is reached (installs, calls by name, runs once on an existing material). A writer
  linked to nothing would be listed as NOT LINKED; there are none.
- Materials with a whole shader of their own: `new` of `ShaderMaterial`/`RawShaderMaterial` or of a class extending them, a
  factory taking the shader as a parameter (one row per call, every option that is a parameter taking that call's
  argument), and an addon given a shader (`Reflector({ shader })`). Every one's shader text is read, named pieces expanded.
- Counted by receiver: 165 replaces on shader text in 28 files. 4 more edit one of the game's own shader pieces (the beast's
  glow in SceneryBase.js, made from the ember's) and are listed apart in section 5 of the inventory. The review's own
  counter, matching receivers by name, gave 168: the 165 plus 3 of those 4 (the fourth has a regex for its pattern, which
  that counter did not take).
- Materials too: every use of the material classes' names that is not `new`, `extends`, an import, an alias or
  `instanceof` is listed as UNRECOGNISED for reading by hand (none today), and aliases (`import { ShaderMaterial as X }`,
  `const Y = ShaderMaterial`) are followed. Tried on 19 December with a scratch file holding each form: all found.
- Also listed: the per-draw callbacks (inventory section 6) and the three WebGL renderers (section 7).

## Corrections to what was said before
- 17 December: "64 hooks" and "85 replaces" (line searches); 18 December: "41 feature hooks, 158 replaces" (the first parser
  run, which filtered replaces by the look of their pattern and did not follow hooks handed to `_grain`). The review of 18
  December found 7 hooks given to `_grain` as its extra hook (Penguins, Yeti and Mammoths' bodies, Crabs, Leviathan's bergs
  and wet water, SceneryBase's far land), the car's exhaust (a ShaderMaterial subclass), the garage floor given to
  three's `Reflector`, and two writers that run once on an existing material (World.js, the convoy show). All are rows now.
- 18 December's notes said the reflecting garage floor was "the row above" the low-tier floor. It was not (that row was a
  window pane); the reflecting floor is its own row now (GarageStage.js 911).
- 18 December's plan said det mode queues `setInterval`. It did not then (the game uses none); it does now, with the other
  timers, so code added later cannot run on the real clock. The stall seen that day came from a queued `setTimeout`.

## How "used in" was measured (19 December)
On HIS CARD, in his Chrome (`node tools/shader-usage-card.mjs`): a build with a counter at every row's own line
(`agents/builds/usage.html`) and a runner page (`agents/builds/usage-runner.html`) that loads 73 runs in turn: each circuit
at each tier with a tour of the lap (24 places, 40 frames each), each circuit at high under each sky rolled at random
(golden, dawn, noon, dusk), each circuit with the quality changed during a race (low, then ultra, then medium), and the menu
with every screen opened, about 20 s each. RUN TWICE: the second time with every error and unhandled rejection kept from
the first line of each load (none) and each run's own report stored: every run ready, both changes of quality done on every
circuit, the menu's 12 screens opened. The two runs found the same rows in all 73 runs. Raw result with the reports:
`tools/baseline/shader-usage-card-raw.json` (its sky is the rolled setting; a circuit with a sky of its own draws that one).
CROSS-CHECK: the same runs headless in the cloud with V8's block coverage (`node tools/shader-usage.mjs`, 6 frames a place)
agreed on 44 of the 58 runs it finished and differed on the other 14 by one row only: Ice.js 56, the `#iceshadow=0` debug
branch of an `if` without braces, which coverage counts as run because V8 gives such a branch no range of its own. The
counters, which sit on the statement itself, are exact; the coverage run was stopped there. Two methods, one answer.
Not in the 73 runs, checked apart on his card: the garage opened after a race (Cinder, high, opened twice): no row reached
that the runs had not, no error. The change of quality is run one way only (low → ultra → medium); every change goes
through the same code (Game.js pendingQuality), but a row reached only on, say, high → low would not be seen.
Totals: used on every circuit at every tier 43 rows; on one circuit only 92; on several 32; reached only by a change of
quality 1 (Graphics.js 357, which puts a material's own hooks back after the shadow system re-installs its own); none 5.

## Rows that ran nowhere (5)
- `render/Graphics.js` 42 (machinery): `addHook` on a material whose slot is already an accessor. No material takes that
  path today. It is one of the three stacking mechanisms (plan 1b) that stage 4 removes.
- `render/Ice.js` 56: the `#iceshadow=0` debug option (the ice hook replacing the shadow system's, for an A/B of what the
  shadows cost). Never in play.
- `world/Crabs.js` 447: the crabs' fallback for a world without the grain system (`S._grain`); every world has it today.
- `render/PostFX.js` 802: `distances()`, the depth-to-distance read-back. Its own comment: "Not used by the game." A review
  tool (`game/Remote.js` 321 calls it for a helper's report): it belongs in the device layer (stage 2) as a debug read.
- `world/SceneryBase.js` 3085: the base class's running-water `_flowMat`. Its only callers are Rapids' code, which overrides
  it (`scenery/Rapids.js` 1916); Monsoon Falls is no circuit, only Rapids' base. Dead with the circuits as they are: for
  the shortcut audit (NEXT item 000).

## Rows used at some tiers only (6, all explained by the code)
- Shadow-map materials, made only where shadows are drawn: `render/DecalTex.js` 1179 (decals left out of the shadow maps;
  medium, high, ultra, every circuit) and `world/scenery/Frostbite.js` 5052 (the ice arches' shape into the shadow maps;
  medium and up).
- The stacking machinery: `render/Graphics.js` 350 (the shadow system's cascaded hook, high and ultra, where cascaded
  shadows are on) and 62 (plain chaining where there is no cascade hook to sit under: Frostbite and Wake at low and medium).
- The garage floor: `render/GarageStage.js` 911 with a reflection (three's Reflector; medium and up), 917 without (low). The
  garage is built at start-up in every load, so they read under every circuit.
(18 December's run had the yeti's depth material at high only; with the longer tour of 19 December the yeti is reached at
every tier on Frostbite.)

## The light meter (a fact for the headlamp item, NEXT item 00)
`render/PostFX.js` 715, the meter that decides whether the headlamps come on by day, is made only where the sky is neither
night nor forced lamps: Frostbite, Cinder, Rapids, Wake and the Deeps, every tier. On Solstice (always played at nightfall),
Starfall (its orbit sky is a night sky) and Dreadnought (its armada sky has `lamps: true`, the stopgap the owner rejected)
nothing is measured: the lamps follow the sky's flag. Solstice under a pinned day sky does measure (`tod=`).

## Program cache keys (measured 19 December)
three reuses one compiled program for every material whose program key is the same; a hooked material's key is its
`customProgramCacheKey()`, by default its hook's text. The inventory's installs table says, per install, whether a key is
set there (in the function around it, up to three deep, or in the function it is handed to). Seven installs set none:
garage/props 302 (one material, its own inline hook: its default key is unique), TrackMesh 2469 (one lake material),
Cinder 3623 (the terrain's vein hook, under heatGlow's accessor, whose `heat:` key does not include it), SceneryBase 100
(landShade: its define `LAND_FACET_MIX` and angles are part of the key), SceneryBase 941 (the far land), 1377 (the crowd)
and 3375 (the gliders). Reading cannot prove that none of them shares a program with a material whose hooks differ, so it was measured:
`node tools/program-share.mjs` groups every live material by the program the renderer gave it and runs each one's hooks on
the same test shader. The test shader holds every three chunk's `#include` and every literal pattern any `.replace` in the
source looks for (31, and constants named as patterns); patterns given as a regex (5) or built at run time are not in it,
so hooks that differ only there would not be told apart. Each material is looked up in the renderer of the scene it was
found in (the race's, the garage's, the trophy room's: three renderers, each with its own programs); a hooked material with
no program in its renderer was not drawn in that run and is counted (`notDrawn`), not checked.
FIRST RUNS: headless at high, race scene only; then on his card with the garage and trophy materials looked up in the race
renderer, which skipped them without a word (found by the review's third round). Both: no fault in what they checked.
THIS RUN, 19 December, on his card (`agents/builds/share-runner.html`): every circuit at every tier, and the menu at low and
high with every screen opened, three scenes each, 34 runs: NO PROGRAM IS SHARED BY MATERIALS WHOSE HOOKS DIFFER, no hook
threw. Hooked materials checked / not drawn / programs, at low and at high: Solstice 187/3/117, 190/1/122; Frostbite
174/5/92, 179/1/98; Cinder 194/3/103, 197/1/107; Starfall 157/3/88, 160/1/92; Rapids 172/3/95, 175/1/99; Wake 170/4/94,
174/1/100; Deeps 189/3/105, 192/1/109; Dreadnought 138/3/78, 141/1/82; the menu 174/5/94, 190/1/124 (medium and ultra as
high, within one or two).
The safety of Cinder 3623 rests on there being no other material with heatGlow's same flags on Cinder's terrain today:
that is a fact of the circuit, not of the code. (The assistant's suggestion, not agreed: every hooked material's key is
made from what its hooks are, by the material system of stage 4, so this can never depend on the circuit.)

## Found while measuring, for the shortcut audit (NEXT item 000)
- QUALITY CHANGES AND SHADER PROGRAMS (measured and fixed 19 December). three keeps every compiled variant of a material
  until the material is disposed, and a quality change compiles a new variant of every lit material (shadow settings are
  part of the program). So each tier visited added its own set and none went: Solstice low 119, then 286 (ultra), 405
  (medium), 456 (low again), 579 (high), never going down; every circuit the same. It was a bounded cache, not a leak:
  materials stayed at 62, textures went up and down with the tier, geometries grew only the first time a denser tier was
  built (423 → 476) and then stayed. FIXED: during a quality change, behind its fade and just before the new tier is
  compiled, every material in the scene and the cockpit lets go of its programs (render/Graphics.js `releasePrograms`,
  called from Game.js). Now: low 119 → ultra 248 → medium 256 → low 195 → ultra 257 → high 269 → low 207: no more piling up.
  Checked on his card: the same low → ultra → high run with and without the fix gives the same pictures (6 of 7 identical,
  one within 1 level, same draws and triangles). STILL HELD, about 70 programs: those of materials whose objects are out of
  the scene at the time (taken out at a lower density and kept to put back), and the environment-map tools' own. three
  gives no way to list every material a renderer knows short of patching it; the material system of stage 4 makes every
  material, so it can release every variant (written into the plan, stage 4).
- SceneryBase's `_flowMat` is never reached (see "Rows that ran nowhere").

## The assistant's suggestions for the rebuild (not agreed by the owner; for him to decide)
- Most per-circuit looks (92 rows are used by one circuit only) would become small named modules or data of the
  material system, so the rebuild does not just move the same code into new files.
- Shadows are where tiers differ (every tier-limited row is a shadow-map material); converting the shadow family first, as
  the plan orders, should reproduce exactly which objects cast at which tier, using the tier columns as the check.
