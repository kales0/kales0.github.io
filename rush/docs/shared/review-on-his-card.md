# Looking on the owner's own graphics card, and working with helpers

## Now

The part of the tools subject that is about HIS machine, in a file of its own because `tools-and-testing.md` had reached the
size limit (15 December 2026). It covers the page's own review tools (`window.__review` and the card profiler) and how
helpers (subagents) and their browser tabs are run. The tools that run in the cloud are in `tools-and-testing.md`; the
address, the folder and the rules for his PC are in `../05-working-method.md`, which wins where it says otherwise. Edit this
in place. Names were checked in `src/game/Remote.js`, `game/Prof.js` and `render/CardProf.js` on 15 December.

### Looking on the owner's own graphics card: `window.__review` (`src/game/Remote.js`)
Consistent with `../05-working-method.md`, which has the address and the rules. When he has Chrome open for it, looking and
timing are done there, on the RTX 3080 Ti. This is his Chrome, not his Firefox.
- A build reaches his PC as `agents\builds\w-<name>.html` (git-ignored) and is opened at
  `http://localhost/kales0.github.io/rush/agents/builds/w-<name>.html?r=N#track=<id>&q=high&autostart=race&auto=1&nodr&pump=1`.
  `&pump=1` ALWAYS: Chrome gives a driven tab only 2 or 3 frames a second otherwise, and loading is paced by frames. Bump `r=N`
  to defeat the cache.
- THE GAME RESTS between looks (a page a helper has open draws nothing; `run(true)` lets it run on, `run(false)` rests it).
- `await __review.up()`: resolves with the state once the circuit is ready, HUD hidden; returns after about 6 s with the
  errors when a build throws while loading. `state()`: ready, circuit, triangles, draws, window size, lap length, last errors.
- `at(s)`: the car at s metres, driver's seat, one still held over the page; it returns the race's `state`, so a helper knows
  when the race has ended and the page must be opened again. `drone(s, high?)`: the camera up behind. `cam({pos, look, fov} |
  null)`: a free camera, or back to the car. `hide()` takes the still away.
- `sheet([s…], '' | 'drone' | 'high', cols?, tileW?, tileH?)`: a sheet of small stills over the page (nine is the usual).
- `time(n)`: true milliseconds a frame, n frames run by hand and the card made to finish them. ONLY TO BE TRUSTED when every
  other tab is resting. `prof(n)` (`game/Prof.js`): script and card time a frame by pass (shadow cascades, picture, post).
- `find(prop, n)`: up to n places a prop stands nearest the road, to put `cam` on. `props(list|null, ''|'motion'|'far', from,
  turn, lift)`: props by themselves on a sheet, twelve at a time, kit hazards and movers too. Both read only the near copies
  of a square that has been split (the assistant's list in `general.md`).
- `drawsBy(n, o)` (`game/Prof.js`): every draw the renderer issues, sorted by pass and by kind (a prop batch's near, far or
  glow shape, its shadow twin, the crowd, movers, and every other object by name), a frame's average.
- NOT ON `__review` BUT IN THE SAME PAGE (`render/CardProf.js`; measuring only, nothing calls them): `__gpuBy(n, top)` times
  every draw of the picture pass on the card, summed by family and by object; `__abPerf(key)` draws the frame standing on
  screen with one `__perf` switch off, on and off again and gives the share of pixels that differ; `__cardTable(s, n, keys)`
  runs `prof` alternately with a round's switches off and on and gives the medians.
- `feature(name, on)`: one thing off and on again in the same page, so A and B are the same load and place: `shadowFar`,
  `decals`, `squareLod`, `crowd`, `farGlow`, `zrev`, `a2c`, `views`, `plainMat`, `moverInst`, `landMerge`, `shadowDepth`,
  `fleet`, `roadRuns`, `roadFix`, `roadNear`, `dashSkip`, `dashSoft`, `glowBake`, `crowdBatch`. `abFeature(s, name, o)`: the
  share of pixels that differ with it on and off in one frozen moment, beside the measure's own noise. `ab(s, o)`: the
  reversed depth buffer against the old one. `hoop(i, age, side)`: a jump-gap ring's burst, held.
- `flicker(s, n, step, o)`: how much the far picture flickers as the camera slides sideways. IT VARIED RUN TO RUN BY A FACTOR
  OF FIVE at the same place when first used (something passing through the view), so it could not tell a fix from noise. The
  code now freezes the game and warms first, and its own note still says to compare two calls only roughly; `o.ab` measures
  both depth buffers in the SAME frozen moment and is the only fair A/B. Whether it now repeats: not verified for this file.
- THE SAME BY MESSAGE, for a build in a frame on another origin (the published artifact in the desktop app's built-in
  browser): the page holding the frame posts `{ sr: 1, id, cmd }` with `stat`, `go`, `at`, `cam`, `drone`, `hud`, `shot` or
  `time`, and gets `{ sr: 2, id, out }`. Nothing sent is run as code. `tools/gpu-review.js` is pasted into that page to do it.

### Helpers (subagents) and tabs
- The owner, 12 December: "continue all remaining work and use subagents as much as you want"; of later rounds he said only
  "keep working". The standing instruction of 15 December is in `../02-owner-rules.md`: use them, and the coordinator stays
  answerable for every line.
- One Chrome tab per helper, made by the helper itself; parked on `agents/builds/idle.html` whenever it is not looking, never left
  on the game or a video; reference and extra tabs closed as soon as done (his ask, 16 December) (Chrome
  dropped every tab twice with a dozen worlds loaded at once). NEVER close the FIRST tab of the tab group: it dissolves the
  group and strands every helper's tab. Successors reuse the tab id in `PROGRESS.md`; the coordinator keeps one anchor tab.
- A build is delivered by copying `dist/index.html` to the outputs folder as `gpu/w-<name>.html` and committing it to the PC;
  a courier helper delivers for helpers whose own call the permission check refuses.
- Helpers run out of room after about 200 tool calls: a successor is started in the same copy ("read PROGRESS.md first").
- A user interrupt can stop helpers. The system then says their work is cancelled and to start a new agent for it only if he
  asks. Twice (12 and 13 December) helpers were stopped part way; their copies (`sr-d`, `sr-e`, `sr-g`, `sr-h`) held
  unfinished, unverified edits and NOTHING of theirs was merged. Those copies were in an earlier cloud workspace: treat them
  as gone, and do not go looking for them unless he asks.
- Each helper works in its own copy of the tree; `merge.py list|apply [copies]` merges copies against the baseline and flags
  overlaps. Briefs, launch notes, reports and logs of rounds 12 to 17 are in his folder under `agents/` and the reviews under
  `issues/` (`gpu-fix.txt` and `gpu-review.txt` are the clean ways of working). NOT IN THIS WORKSPACE on 15 December
  (`issues/` here holds only the headlamp note and the documentation reports), so nothing in `agents/` was checked for this
  file.
- Script times in lap-tests are not comparable while helpers run.

- WATCH FOR FAULTS (the owner, 16 December, of a helper's tab with the red box up: "are they smart enough to watch for these
  errors? it kinda feels like it is continuying to test and ignoriung it"). The game shows a red box ("Something went wrong;
  the game is carrying on") when a frame throws; a picture taken under it is not the picture you think. After loading, after
  every `__cam` set, and every few steps: look for that text in `document.body.innerText` and read the console's errors
  (read_console_messages, onlyErrors). One appears: stop, find whether your harness or the game threw, fix it, redo what was
  taken under it. `window.__cam` is always `{ pos: [x,y,z], look: [x,y,z], fov }`: a missing `look` throws every frame.
