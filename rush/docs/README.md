# Solstice Rush: the documentation

Written for whoever works on the game next, a person or an AI assistant, including the assistant that wrote it after its
own memory has been summarised. If it is not in these files, assume it has been forgotten.

## Read in this order
1. `../NEXT.md`: where things stand and the open work. Short. Read all of it.
2. `02-owner-rules.md`: what the owner has said, in three parts: standing instructions, decisions about one thing, and
   feedback. Only the first part is rules. Read all of it.
3. `05-working-method.md`: build, check, publish, commit, and what the cloud cannot show.
4. The file for what you are about to touch, whole, before touching it:
   - A CIRCUIT: `circuits/<id>.md` (solstice, frostbite, cinder, starfall, rapids, wake, deeps, dreadnought). The Deeps has
     two more beside it: `circuits/deeps-market.md` (the Bazaar) and `circuits/deeps-cinderback.md` (the lava turtle).
   - SOMETHING SHARED, in `shared/`:
     - `rendering-and-shaders.md`: the picture, start to end (passes, post effects, depth, flicker, decals, particles, fire).
     - `road-pads-pipes.md`: everything the road mesh draws (surface, pads, runways, arches, hoops, pipes, lips).
     - `sky-clouds-weather.md`: sky, clouds, fog, the snow-air pass, the whiteout.
     - `water-lava-ice.md`: the three substances, and cars on water.
     - `performance.md`: what a frame costs and every lever on it.
     - `cars-and-driving.md`: cars, cameras, headlamps, rivals, roads a car must cope with.
     - `ui-hud-audio.md`: menus, options, HUD, loading, sound.
     - `tools-and-testing.md`: every script in `tools/`; `review-on-his-card.md`: looking and timing on his graphics card.
     - `general.md`: what holds for every circuit and has no other home (crowd, the prop kit's traps, the interceptor).
     - `render-architecture-plan.md`: the planned rebuild of shaders, materials and the render layer (current task).
    - `shader-inventory.md` (made by `tools/shader-inventory.mjs`, do not edit) and `shader-inventory-notes.md`: every place
      the game writes shader text or makes a shader, where each is used, and the hand readings: the rebuild's checklist.
    - `device-inventory.md` (made by `tools/device-inventory.mjs`, do not edit): every place the game touches WebGL or three's
      renderer internals: the checklist of the render rebuild's stage 2 (the device layer).
     - `technology.md`: modern engine technology the game could use (his list, the platform's limits, what is decided).
      Check it whenever a system is designed, rebuilt or fixed.
   - ANY fault he reports that the cloud cannot show: `shared/firefox.md` FIRST.
   - ANY animal: `shared/animals.md` (his rule, the method, and the inventory of every creature in the game).
5. When needed: `01-goals.md` (what the game is), `03-circuits-and-cups.md` (adding and changing circuits and cups),
   `04-engine.md` (how the engine is put together), `04b-set-pieces.md` (the shows).

`archive/` is history, unedited: the old log by day, and `owner-words-2026-12-14-and-15.md` (his messages as typed, from after
the log stopped). Never needed to work; there so nothing was thrown away, and so a quotation of his can be checked.
Also in the project folder: `issues/` (written plans and accounts of single pieces of work), `AUDIT.md`, `REVIEW.md`,
`NEXT-archive.md`, `HANDOFF.md` (all older; `HANDOFF.md` is only a pointer here).

## What to read for which job (read these; look the rest up only when needed)
- A fault or change on ONE CIRCUIT: `NEXT.md`, that circuit's file, and the one shared file for the mechanism involved.
- A SHARED MECHANISM (road, sky, lava, post effects): its shared file, and the circuit files it names as users.
- A NEW OR REBUILT MODEL: the circuit's file (its story first), `shared/general.md` (the prop kit's traps), and
  `shared/performance.md` "far versions" when it is big or repeated.
- A FAULT ONLY HE SEES: `shared/firefox.md` first, then the subject's file.
- HELPING AS A SUBAGENT: `helper-brief.md` and the files your task names.
- COORDINATING HELPERS: `05-working-method.md`, "Helpers".
`02-owner-rules.md` is read whole by the coordinator, by a new chat, and before any check-in; a helper gets its digest in
`helper-brief.md` and looks up the part that bears on its task.

## How these files are kept. THIS IS THE RULE.
The owner, 14 December: "you are supposed to be keeping our documentation up to date it is equally there for you as it is for
other agents", "full logs of every change is a dumb way to establish our core goals and functionality", "every time you
condense you lose vital context if the documents are neglected you forget".

1. THERE IS NO LOG. Nothing is appended with a date. When something changes, open the file it belongs to and change it so
   that it says what is true now. Replace what it supersedes; delete what is no longer true.
2. What changed and why, as history, goes in the git commit message, not in these files.
3. When the owner says something to keep: `02-owner-rules.md`, the same day, his words, in the right part. Feedback goes in
   Part C. Nothing goes in Part A unless he said always, never or all maps, or said it is a rule.
4. Open work lives in `NEXT.md` only, and only what he asked for. The assistant's ideas are marked as its own.
5. Documentation is part of every check-in: no publish and commit without the files above brought up to date first.
6. Before starting on a circuit or subject, read its file whole.
7. No file may grow past what can be read whole in one go (about 40 KB). Split it by subject if it does, and link both ways.
8. When a chat is long, or before it ends: compare what was done with these files and fix them before stopping.
9. HOW A THING WORKS goes in `shared/`; WHERE IT IS USED and what the owner decided for that place goes in the circuit's file,
   with a pointer. A mechanism is never filed under the one circuit that happens to use it today. (His words, when car wakes
   were filed under one circuit: "like other maps may get water so it is not rapids only".)
10. HIS WORDS ARE EXACT. A quotation of his in these files is a verbatim piece of something in `archive/`, `02`, `NEXT.md` or
    a comment in the code, typos and all. Never tidy his spelling. If the words cannot be found, say what he wanted without
    quotation marks. A script checked every quotation on 15 December; check again after any large edit.
11. THE CODE'S COMMENTS ARE DOCUMENTATION TOO. They carry his words and the reasons. When code changes, the comment beside
    it changes in the same edit; a comment that names something that no longer exists is a fault.
12. Three things are always kept apart: what he SETTLED or asked (his words), what is OPEN by his words, and what is only the
    assistant's or a reviewer's idea ('the assistant's list, NOT his tasks'). The third is never promoted to the first two.

## What state these files are in (15 December 2026): be honest about it
- The old HANDOFF.md was 3,600 lines, 2,800 of them a dated log. On 14 December it was taken apart by a script into these
  files by subject. On 15 December every file was DISTILLED: each was read whole against the code by one engineer, rewritten
  to say what is true now, and what it held that belonged elsewhere was moved to the right file in a second pass. There are no
  'Notes from the old log' sections left anywhere.
- Checked by script on 15 December: every quoted string in every file against the archive, `02`, `NEXT.md` and code
  comments; every backticked name against `src/` and `tools/`.
- WHAT THAT DOES NOT MEAN: nothing in these files was looked at in a picture while writing them. 'How it looks' is carried
  from the notes; each file's 'Not verified' section says what nobody has seen on the owner's card, in Firefox, or in motion.
- Numbers measured on his card are from his Chrome at 100 % with dynamic resolution off, unless a line says otherwise. He
  plays in Firefox and has run at 200 %.
- `01-goals.md` keeps the early-December wording of each circuit's story where the owner has not restated it, and says so.
  The four Frontier circuits were rebuilt after those stories were written: confirm a story with him before leaning on it.
- The project folder's `README.md` and `tools/README.md` are brought up to date with the same check-in as this file; if
  either disagrees with a file here, the file here is right.
