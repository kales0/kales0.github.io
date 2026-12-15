# Solstice Rush: START HERE (written 14 December 2026, end of the session)

This file is the entry point for a new chat. It is short on purpose. Then read `docs/README.md`: the documentation is the
`docs/` folder, by subject, and that file says how it is kept. `HANDOFF.md` is now only a pointer. `NEXT-archive.md` is stale.

## 1. State

- PUBLISHED: `1797249600-75d4`. Artifact slug `bf3fb6de-87ea-483c-9ff7-207155909de4`, title "Solstice Rush".
- The owner's folder is the source of truth for a new chat: `C:\xampp\htdocs\kales0.github.io\rush` on his PC ("kaitlyn-pc").
  `src/` and `tools/` there were compared file by file with the working copy at the end of this session: 322 files, identical.
  `index.html` there is the published build. He deploys it to kaitlyncallow.com/rush/ before testing: never question which
  build he is on.
- A new chat has an empty workspace. Stage `src/`, `tools/`, `package.json`, `package-lock.json`, `.prettierrc.json` from his
  folder, `npm install`, then `node tools/build.mjs` gives `dist/index.html` (about 3.4 MB).
- Any other copy of the source anywhere (`rush-dec9.html`, `agents/avalanche-before-round13.js`, old trees in a workspace) is
  OLD and reference only. His words: "just be very careful you don't get confused and think the old sourse is our current code".
- Do not write a `.gitignore` into `rush/`. Nothing can be deleted on his PC.

## 2. How he wants the work done (his words where quoted)

(Short form. `docs/02-owner-rules.md` separates what he said as standing instructions from decisions about one thing and from
feedback; several lines below are the assistant's reading of feedback, not rules he stated. When in doubt, that file wins.)

- Short replies, bottom line first. Never mention the time of day. Subagents: he said to use them (15 December); the coordinator
  checks everything they produce. "you know I will reject work below our quality level".
- CHECK IN PROPORTION TO THE CHANGE. "there is a balance, you were doing liek 30 min of testing for every change before when it could have been a simple check, not
  full regression checks every time.. when I said lean.. but decided lean meant NEVER CHECK ANYTHING".
  Every change gets the simple check that fits it: load the place that changed, look at it, take the still, run the one test
  that covers it. Not a 30-minute regression for a small change; never nothing. Check in often so he can commit.
- He tests in FIREFOX, at 2560x1440, High quality, and was at 200 % render scale on 14 December. The cloud has no Firefox.
  "Cannot reproduce" in Chrome is never an answer: look up what Firefox does differently first (`docs/shared/firefox.md`).
- Quality bar: near photo realism, real textures and surfaces, nothing polygonal or paper thin, no parts floating, no seeing
  through things. "Performance is king." Frame rate must never change behaviour.
- When he reports a fault, TRACE IT TO ITS CAUSE and say the mechanism the first time. Measure; do not guess. Take a real
  still before claiming a fix.
- Do what was asked and no more. An offer made is a thing to do unless he says no. Notes never list the assistant's ideas as
  his tasks. Do not turn one remark into a project rule.
- A LOOK IS CHANGED ON THE CIRCUIT HE IS TALKING ABOUT AND NO OTHER: "stop editing all pipes at once".
- NO BEHAVIOUR BY KIND OF TRACK SECTION OR NAME OF CIRCUIT IN SHARED CODE: "section based logic is dumb what if I chose to move
  a thing to suddenly be in a cave, would you edit the rule for that seciton and it fucks over every map?". A difference is
  either MEASURED from the place, or DECLARED as a value in that circuit's own file. See `issues/headlamps-by-brightness.md`.
- EVERY CIRCUIT HAS A STORY AND EVERY PROP DECISION STEMS FROM IT: "every level needs a narritive and all prop decisions stem
  from it". The story is the first thing in each `docs/circuits/<id>.md`.
- ANIMALS MUST MOVE AS ANIMALS, and crowds are not humans only. He confirmed both are rules: "you keep giving me animals that
  are basically statues and it is pissing me off".
- Never touch (his call): the car's shape and colours; speed lines and motion blur; boost flash; Deeps shaft walls; the lava
  lake pattern; Solstice's ringed planet; the avalanche's design; the town street's width; Cinder's vents; Starfall's freighter.
- `rush-old.html` on his Desktop is a visual reference through his screenshots only. Never ask for its code.

## 3. Open work, in his order. Nothing here is to be started without him saying so.

PLANNED, NOT BUILT
1. Headlamps by day, switched by measured brightness: `issues/headlamps-by-brightness.md` (plan, his words, readings, the
   meter's code). The PUBLISHED game still switches them by kind of section (`Game.js _darkAt`), which he rejected.

PARKED BY HIM ("this may be too much to change")
2. The avalanche should darken the chute under its roof.
3. The whiteout must fade from the camera, with no hard ring on the road. Lead, not confirmed: the two veil shells 9 m and
   18 m round the camera (`avalanche.js`, `VEIL_FRAG` in `ShowTools.js`). First test: hide them and see if the ring goes.

HIS LIST FROM EARLIER ON 14 DECEMBER
4. Wake: the ship's bow tip (thin flickering sliver, jagged stem: rebuild it smooth, do not hunt the cause).
5. Deeps leftovers: volcano seen through from below (raycast to name the surface, two guesses already failed); rugs neon and
   untextured; market floor stretched; firefall seam; canyon pipes far too small and clipping rock; cliff-house awnings clipping;
   poles in the road near 6728 m.
6. Solstice night re-review, district by district, old/new pairs, he picks the level: "a general ambient brightness is lazy".
7. Wake: serpent body one smooth curve; whale that swims; detail back in the clear tunnel ice; moon behind the clouds.
8. Frostbite: shed roofs over the chute seen through the avalanche; mammoths' walk; chairlift chalet; ice cave under the lake;
   skaters of all species.
9. Solstice: crowd in the start stands too dark; Lantern Bay's small lights; mushroom blocking a hover stand; high planes.
10. Every open area on every circuit: no road forced down the middle.

EARLIER ANSWERS OF HIS THAT ARE STILL OPEN (14 December, before the list above)
- What goes first, he said then: "Below-bar leftovers": Cinder's show skull and brazier stand, Frostbite's bonfire, Starfall's
  lattice at distance, Deeps' houses (`cliffhall`, `clifftower`).
- The land reading as "weirdly geometric with very visible triangles", every circuit: step one done; the rest is in
  `docs/circuits/rapids.md`. "this needs thought behind changes and intentionally upgrades".

ANIMALS (his words, 14 December: "honestly like 90% of the animals fail that ruel today you have basically not even tried to do
them properly")
11. Nearly every animal in the game breaks the rule that animals move as animals. No inventory exists. `docs/shared/animals.md`.

WAITING ON HIM
- Firefox crash in free camera: the game now writes a "black box" line shown on the menu after a cut-off session. He sends it.
- Whether the snow reads right at 200 % (the avalanche's flakes are the original ones; the dash version's numbers are in `docs/archive/log-2026-12-14.md`).

NOT VERIFIED ON HIS CARD (cloud stills only): corner shading kept 9-18 m from the camera (all circuits); point effects scaled
with render scale; cockpit shaders built at load; headlamp light moved ahead of the nose (night circuits).

## 4. What changed on 14 December (details in the "Now" sections of `docs/`; the day's raw notes in `docs/archive/log-2026-12-14.md`)

Title sound burst fixed (loops exist only in a race). Options screen: render scale 50-200 %, super sampling, on/off toggles,
info box. HUD trimmed. Launch ramps and boost pads are light only. Arches and rings lit again. Solstice barrel: tinted field.
Wake tunnel ice clear. No road markings on ice. Avalanche: the file from before round 13 restored, then three stretches
(solid, wispy, old fade), old whiteout strength back, fog clears with the roof while flakes outlast it. Chute wall bands
removed. Halo of offset copies round the car removed (corner shading). Point effects follow render scale (`core/Px.js`).
Cockpit shaders built at load. Headlamp light ahead of the nose. Day headlamps by section kind (rejected, see 3.1).

## 5. Working method that held up

Build `node tools/build.mjs`. Check `node tools/check.mjs quick [circuit ids]` (half a minute a circuit). Lap
`node tools/lap-test.mjs <id> boost`. Stills `node tools/cam.mjs <track> "cx,cy,cz:tx,ty,tz" [low|medium|high]`. The cloud
renderer is software: frozen time, never shows Firefox faults or card-only faults (black pixels there = NaN in a shader).
To prove a screen effect is the cause: render the same frame with it on and off and difference the two.
Check-in = bring `docs/` and this file up to date, publish the build, then commit `index.html`, the changed `src` files, the
changed `docs/` files and this file to his folder.

## 6. Documentation

On 14 December the owner found the handoff had become a 3,600-line changelog: "you are dropping the ball BIG TIME here".
It was taken apart into `docs/` by subject. Each circuit and shared file has a current "Now" section and, under it, old notes
sorted from the log that have NOT been distilled. Rule: before working on a circuit or subject, read its file whole and fold its
old notes into "Now". No dated log is ever appended again. See `docs/README.md`.
