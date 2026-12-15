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
In proportion to the change (the owner's words are in `02-owner-rules.md`, "check in proportion").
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
- `window.__review` (`src/game/Remote.js`): `up()` (loaded, with errors), `at(s)` (car and camera at s metres), `drone(s)`,
  `cam({pos,look,fov})`, `sheet([nine s], ''|'drone'|'high')`, `state()`, `time(n)` (true ms a frame), `find(prop, n)`,
  `props(...)`, `run(on)`.
- One tab per helper, made by the helper. A tab rests on `agents/builds/idle.html` between bouts. NEVER close the first tab of
  the tab group (it strands every other tab). `time(n)` is only to be trusted when every other tab is resting.
- This is his Chrome, not his Firefox: it shows his card's behaviour, not Firefox's.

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
