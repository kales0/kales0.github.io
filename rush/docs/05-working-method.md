# Working method: build, check, look, publish, commit

## Where things are
- The owner's folder: `C:\xampp\htdocs\kales0.github.io\rush` on "kaitlyn-pc" (served at `http://localhost/kales0.github.io/rush/`,
  deployed by him to kaitlyncallow.com/rush/). The git repository is the parent folder; he keeps `.gitignore` himself: never
  write one into `rush/`. Nothing can be deleted on his PC.
- Layout: `index.html` (the published build), `src/`, `tools/`, `docs/` (this folder), `NEXT.md` (open work), `CLAUDE.md`,
  `README.md` (build commands, test tools), `issues/` (plans), `agents/` (old helper briefs and reference files).
- His machine: Windows, RTX 3080 Ti, 165 Hz, 2560x1440, High quality. He tests in Firefox and has used 200 % render scale.
- Published as an artifact: slug `bf3fb6de-87ea-483c-9ff7-207155909de4`, title "Solstice Rush". `NEXT.md` has the live version.

## Build and check (cloud workspace: 2 cores, software renderer)
- Three.js r170 + esbuild, one self-contained HTML. `node tools/build.mjs` writes `dist/index.html` (about 3.4 MB).
- Prettier, print width 160, on touched files. It can change quoting, so exact-string edits must be re-checked afterwards.
- `node tools/check.mjs quick [circuit ids]`: loads circuits and looks for errors, about half a minute each.
- `node tools/lap-test.mjs <id> boost`: drives a full lap.
- `node tools/cam.mjs <track> "cx,cy,cz:tx,ty,tz" ... [low|medium|high]`: stills to `dist/tour.png`. Time is frozen.
- Run one heavy job at a time (`flock /tmp/cloud.lock ...`).
- Circuit ids: solstice, cinder, deeps, dreadnought, frostbite, rapids, starfall, wake.

## How much to check
In proportion to the change (the owner's words are in `02-owner-rules.md`, 'check in proportion').
- One circuit, one place: build, `check quick <that circuit>`, a still of the place. A few minutes.
- A set piece or anything that runs over time: add `lap-test <that circuit> boost`, or read its numbers along the track.
- Shared code (the list at the end of this file): `check quick` on every circuit, and stills on at least two unlike circuits.
- A full regression is for a big batch, not for each change.
Never skip the look. Never spend half an hour proving a two-line change.

## Looking on his own graphics card (his Chrome)
When he has Chrome open for it ("chrome is now open and ready for subagents anytime too", 15 December), looking and timing are
done there, on the RTX 3080 Ti, not in the cloud's software renderer.
- A build reaches his PC as `agents\builds\w-<name>.html` in the project folder (git-ignored) and is served by his XAMPP:
  `http://localhost/kales0.github.io/rush/agents/builds/w-<name>.html?r=N#track=<id>&q=high&autostart=race&auto=1&nodr&pump=1`.
  `&pump=1` always (Chrome gives a driven tab only 2 or 3 frames a second otherwise). Bump `r=N` to defeat the cache.
- `window.__review` and the rest of looking and timing there: `shared/review-on-his-card.md`. The game RESTS after `up()`:
  `run(true)` lets it run. A tab runs at full rate only while it is frontmost or a tool call is active on it.
- One tab per helper, made by the helper. A tab rests on `agents/builds/idle.html` between bouts. NEVER close the first tab of
  the tab group (it strands every other tab). `time(n)` is only to be trusted when every other tab is resting.
- This is his Chrome, not his Firefox: it shows his card's behaviour, not Firefox's.

## Helpers (subagents): getting work done without wasting the owner's limit
He wants them used, many at once when that gets work done ("many helpers at ocne is fine if it is getting work done"); what
must not happen is helpers spending tokens on context they do not need. On 15 December nineteen helpers spent about half his
weekly limit in an hour and five were cut off half done. Where it went: five helpers each told to read all eleven reports whole
to find their own few items; every helper told to read every shared document whole; long loops of four-angle stills on his
card while still trying things; no report written until the end, so the cut-off helpers left nothing readable.
0. HELPERS RUN ON OPUS: launch every one with the model set to `opus`. Fable (`fable`) only for a task hard enough to need
   it (a fault whose cause has defeated earlier tries, a deep rework of shared rendering), named as such when launched. Left unset they take the coordinator's model; on
   15 December that was Fable, and all nineteen ran on Fable, which spent his Fable limit. (He said afterwards that his
   instruction had been Opus helpers; it had not reached these documents.)
1. THE COORDINATOR SORTS FIRST. Read the source material once (reports, his messages, the doc) and give each helper ITS OWN
   items, written out in the task. A helper never reads material meant for others to find its share.
2. EVERY HELPER GETS `docs/helper-brief.md` plus a task block: the work, the exact items with his words, its working copy, the
   two to five files it must read, and the report file. Pointers, not 'read everything'.
3. One subject per helper, and no two helpers editing the same file. Each code helper works in its own copy
   (`/home/claude/w-<name>`, made from the main tree; `/home/claude/base-<batch>` kept beside them to diff against).
4. Reports go to `issues/reports/<name>.md` as the work goes, so a stopped helper's work can be picked up.
5. The coordinator reads each report and diff, looks at the result, merges by hand, and is answerable for all of it.
6. Before a large batch, say roughly what it will cost; if the limit is low, run fewer at once and finish what is started
   before starting more.

## On his laptop (kaitlyn-laptop)
- ONE TAB at a time for testing there ("only test things in 1 tab at a time on this laptop for now I am on bettery").
- Its card: RTX 4070 Laptop GPU, Direct3D 11 through ANGLE, screen 2486 × 1263 CSS pixels at twice the density.
- If localhost shows another server's 404 page, XAMPP's Apache is not running: STOP and ask him to start it before testing.

## When his Chrome is not answering
Ask him to reconnect it BEFORE starting a fix that must be judged on his card (anything visual, anything only a real card
shows). Do not carry on in the cloud and judge it there: on 15 December an exhaust fix judged in the cloud looked right and on
his card lost most of the flame (a see-through picture's colour clamped to its alpha, which the cloud's renderer does not do).
His words: "why did you not just ask for chrome before working ?".

## What the cloud cannot show
- Firefox behaviour of any kind, and anything only his graphics card does. Black pixels with a glow halo on his card mean a
  NaN in a shader: guard every normalize, pow, sqrt and division.
- Motion. Frame times (frames take a second each). Sound as he hears it.
Say which of these a fix depends on.

## Ways of proving a cause that worked
- A screen effect: render the same frame with it on and off and difference the two (how the corner shading was caught).
- A first-time hitch: read `renderer.info` (programs, geometries, textures) before and after the action.
- A strength along the track: call the show's own `tick` at stations and read the numbers (fog and flakes along the chute).
- Something sized in pixels: test at his window size, 2488x1330, and at 200 % render scale.
- In a test page: `window.__game`, `__ready`, `__cam = {pos, look, fov}` for a free camera, URL hash
  `#track=<id>&q=<quality>&autostart=race&auto=1&nodr`.

## Check-in
1. Build, run the checks the change needs, take the still.
2. Publish the build (artifact tool, slug above, base version = live version).
3. Commit to his folder: `index.html`, every changed `src` file, and the documentation files changed.
4. Update the documentation BEFORE the check-in, by the rule in `docs/README.md`.

## Shared code that reaches every circuit (change with care, and say so)
`render/TrackMesh.js` (road, pipes, pads, arches), `world/SceneryBase.js` (glow material, land shading, weather), `render/Sky.js`
presets, `render/PostFX.js` (blur, corner shading, bloom), `world/ShowTools.js`, `core/Px.js` (pixel-sized effects).
