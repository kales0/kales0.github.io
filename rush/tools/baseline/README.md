# The reference for the render rebuild (step 0), taken 19 December 2026 on the owner's card

THE REFERENCE IS SET `ref19`, taken with `agents/builds/det-ref-847c7cf3.html` (sha256 847c7cf309529ae7…, kept under that
name on his PC so the reference can always be taken again with the build that made it). The build is the published game
plus the deterministic mode (core/Determinism.js) and the capture tools (game/Baseline.js). Nothing in normal play differs
from the published build except the review harness's `at` command, which now really sets the cockpit view: it set a
property that has only a getter, so it did nothing, and tools/gpu-review.js's stills from `at` were chase views until then.
Machine: the owner's PC, RTX 3080 Ti, Chrome, `q=high`.

(The first reference, set `ref` of 18 December, is kept in his browser and is NOT to be used: it was taken with frames run
without the page's promises let through between them, and its garage pictures carry no draw counts, so a change in the
garage's draws could not have been seen. Found by the review of 18 December. Nothing was deleted.)

## Pictures
For each of the 8 circuits, 24 pictures: 10 places round the lap from the review drone (every third one high), the same 10
from the driver's seat in the chase view, and 4 of them from the cockpit. The garage: each of the 4 cars from 3 fixed angles
of the turntable (behind, then either side), 12 pictures, taken from a fresh load into the menu (`#q=high&nodr&det=1`;
opened after a race its animations stand elsewhere). 204 pictures, 1280x720, lossless PNG, in the IndexedDB of his Chrome
at `http://localhost` (database `sr-baseline`). With each: its draw calls, triangles, shader programs, textures and
geometries in the frame drawn (the garage's from its own renderer), the frames it settled (240) and any outside events the
page stopped.

DETERMINISM, measured on his card: a second load of the same build (set `again19`) against `ref19`, compared with
`__review.base.compare` (a pixel counts as changed when a channel differs by more than 1 of 255; draws, triangles and
programs must match):

| circuit | places | identical | within 1 level | over | worst | counts changed | pass |
|---|---|---|---|---|---|---|---|
| solstice | 24 | 3 | 21 | 0 | 1 | 0 | yes |
| cinder | 24 | 11 | 13 | 0 | 1 | 0 | yes |
| deeps | 24 | 12 | 12 | 0 | 1 | 0 | yes |
| dreadnought | 24 | 13 | 11 | 0 | 1 | 0 | yes |
| frostbite | 24 | 7 | 17 | 0 | 1 | 0 | yes |
| rapids | 24 | 16 | 8 | 0 | 1 | 0 | yes |
| starfall | 24 | 20 | 4 | 0 | 1 | 0 | yes |
| wake | 24 | 13 | 11 | 0 | 1 | 0 | yes |
| garage | 12 | 10 | 2 | 0 | 1 | 0 | yes |

("Within 1 level": not byte-identical, but no pixel differs by more than 1 of 255: the card's own noise. The earlier
measurement of 18 December, on `ref`, found the same floor.) Outside events (a tab switch, a mouse over the tab) happened
during these runs and were stopped by the page before the game heard them (core/Determinism.js).

In the cloud, `node tools/det-test.mjs <circuit> 2 low 20` (software rendering, 20 frames a place): two loads identical on
all 8 circuits, 19 December.

## Frame cost (normal mode; the virtual clock makes timing meaningless in deterministic mode)
Taken 18 December with the first det build; the game's own code has not changed since (only det-gated code and the
capture tools), and a spot check of the current build on 18 December gave Solstice at 5 %: 2.21 ms wall, 1.849 script,
2.025 card against the 2.175, 1.924, 2.018 below.
`__review.prof(300)` at the review drone, 5 %, 40 % and 75 % round the lap; window 2488x1319, device pixel ratio 1.
Milliseconds a frame: wall, script (cpu), card (gpu); draw calls in all passes; in the picture pass, calls and triangles.
Two loads differ by about ±0.3 ms (docs/shared/performance.md), so compare only differences larger than that.

| circuit | place | wall | cpu | gpu | calls | picture calls | picture tris |
|---|---|---|---|---|---|---|---|
| solstice | 5 % | 2.175 | 1.924 | 2.018 | 338 | 224 | 1924 k |
| solstice | 40 % | 2.959 | 2.739 | 2.783 | 510 | 384 | 3093 k |
| solstice | 75 % | 1.888 | 1.512 | 1.752 | 212 | 139 | 970 k |
| cinder | 5 % | 2.133 | 2.131 | 2.124 | 423 | 270 | 1310 k |
| cinder | 40 % | 1.39 | 1.389 | 1.628 | 197 | 126 | 774 k |
| cinder | 75 % | 1.609 | 1.606 | 1.553 | 272 | 177 | 1291 k |
| deeps | 5 % | 3.839 | 3.835 | 3.797 | 417 | 324 | 1846 k |
| deeps | 40 % | 2.65 | 2.648 | 2.516 | 370 | 292 | 1712 k |
| deeps | 75 % | 2.361 | 2.357 | 2.543 | 222 | 150 | 887 k |
| dreadnought | 5 % | 1.346 | 1.053 | 1.194 | 150 | 105 | 436 k |
| dreadnought | 40 % | 1.668 | 1.384 | 1.544 | 221 | 137 | 608 k |
| dreadnought | 75 % | 1.7 | 1.489 | 1.541 | 268 | 207 | 894 k |
| frostbite | 5 % | 1.689 | 1.686 | 1.893 | 265 | 163 | 1065 k |
| frostbite | 40 % | 1.812 | 1.81 | 2.063 | 274 | 180 | 1207 k |
| frostbite | 75 % | 2.935 | 2.93 | 3.186 | 227 | 130 | 992 k |
| rapids | 5 % | 3.058 | 3.056 | 3.072 | 278 | 187 | 711 k |
| rapids | 40 % | 2.62 | 2.617 | 2.834 | 368 | 238 | 896 k |
| rapids | 75 % | 3.203 | 3.199 | 3.163 | 365 | 235 | 905 k |
| starfall | 5 % | 2.2 | 1.15 | 2.051 | 138 | 76 | 611 k |
| starfall | 40 % | 2.193 | 1.441 | 2.026 | 220 | 188 | 1458 k |
| starfall | 75 % | 2.344 | 1.882 | 2.164 | 301 | 257 | 1475 k |
| wake | 5 % | 1.467 | 1.464 | 1.648 | 239 | 131 | 612 k |
| wake | 40 % | 2.19 | 2.186 | 2.42 | 267 | 138 | 591 k |
| wake | 75 % | 1.647 | 1.642 | 1.812 | 209 | 126 | 744 k |

## Group 1 of stage 2 (depth and shadows into the device), checked 19 December on his card
Builds: `agents/builds/g1.html` (first build), `g1b.html` (with the review's nits: `#noclip` on the game's own context
only, `drawWith` needs its range, watchers and rules can be taken away), against `ref19` and against `flip.html` (the build
just before the group, the same source but for it), by tools/base-card.mjs. Identical / within 1 level per circuit:

| check | solstice | cinder | deeps | dreadnought | frostbite | rapids | starfall | wake | garage |
|---|---|---|---|---|---|---|---|---|---|
| g1 vs `ref19`, high | 17/7 | 10/14 | 18/6 | 10/14 | 10/14 | 14/10 | 21/3 | 11/13 | 2/10 |
| g1b vs `ref19`, high | 17/7 | 13/11 | 13/11 | 12/12 | 7/17 | 14/10 | 22/2 | 9/15 | 0/12 |
| g1 vs flip, medium | 21/3 | 18/6 | 17/7 | 19/5 | 12/12 | 15/9 | 22/2 | 15/9 | 2/10 |
| g1b vs flip, ultra | 16/8 | 10/14 | 15/9 | 11/13 | 7/17 | 15/9 | 21/3 | 5/19 | 0/12 |
| g1b vs flip, high after live ultra→medium→high | 18/6 | 11/13 | 7/17 | 6/18 | 8/16 | 14/10 | 21/3 | 4/20 | |
| g1b vs flip, `#noclip` (old depth direction) | 16/8 | 8/16 | 11/13 | 4/20 | 0/23 + 1 OVER | 14/10 | 22/2 | 9/15 | |
| g1b vs flip, `#noshfar` | 18/6 | 12/12 | 14/10 | 13/11 | 3/21 | 15/9 | 21/3 | 1/22 + 1 OVER | |

Draw calls, triangles and programs the same in every picture; after each live quality change the program counts were the
same in both builds (e.g. Solstice ultra 247, medium 255, high 154). THE TWO OVERS, explained: Frostbite `#noclip`, place 6,
1 pixel by 2 levels: a second load of flip itself gives the same (and so does a second load of g1b): the card's noise on the
old depth direction there, not the change. Wake `#noshfar`, place 3, a 3x3 spot by up to 124 levels (a glint): second loads
of both flip and g1b match the reference within 1 level; it happened on one load only and was not seen again. NOT
EXPLAINED: a one-off in deterministic mode; watched for.
NORMAL MODE (tools/cost-card.mjs, `__review.prof(300)` at 5, 40, 75 %, the builds alternating): the profiler's segments
(upd, pre, sh0..sh2, pic, post, end) and the draw calls of every pass the same in both builds (differences of a car's worth on
live scenes, both ways); the depth A/B at Solstice 40 %: far flicker 0.312 reversed / 0.322 old (flip), 0.310 / 0.320 (g1b);
`__gpuBy`: 388.45 draws in both. TIMES: the machine was busy during these runs (a place took minutes, the card's time jumped
between 1.4 and 6.8 ms from one load to the next whichever build), so the times are noise: over the 24 places the script
time of g1b against flip differs by between -0.5 and +0.5 ms, more often lower than higher, with no sign of a rise.
TAKEN AGAIN with his machine idle (19 December, tools/cost-card.mjs, 2 rounds of all 8 circuits, the builds alternating):
over the 24 places g1b against flip: wall +0.001 ms, script -0.003 ms, card 0.000 ms on average; draw calls of every pass
the same. Places that rose in both rounds (Starfall 75 % +0.32, Cinder 40 % +0.29) were repeated 3 more times each, g1b
loaded first: -0.035 and -0.095. In that repeat Starfall 5 % and 40 % were +0.12 and +0.21 on the card with the script the
same (in the first idle run g1b was the lower at Starfall 40 %): what the card draws is unchanged (same draws, same
pictures), so this is load-to-load variation. VERDICT: group 1 costs nothing measurable.

## THE PROFILER'S WAIT DID NOT WORK ON FIVE CIRCUITS (found in the group 4 review, 19 December)
On the circuits whose light meter reads by day (Frostbite, Cinder, Rapids, Wake, Deeps) a meter read is always on its way
while `__review.prof` runs its frames (its answer is collected by a timer, which cannot run inside the profiler's loop), and
three leaves a pixel buffer bound until it is collected; the profiler's wait for the card (a one-pixel read) was then refused
and waited for nothing. So on those five the WALL time measured the script and never the card. Fixed in `device.finish()`
(and in the profilers' own copy for builds from before the device): the buffer is unbound first. The game draws exactly the
same; only the measurement changed. The same build measured both ways on his card (g4 = not waiting, g4b = waiting; `prof(300)`
at 5 / 40 / 75 %, two rounds, wall / script / card ms):

| place | not waiting (as the table was taken) | waiting (the true wall) |
|---|---|---|
| frostbite 5 / 40 / 75 | 1.55 / 1.54 / 1.92 · 1.69 / 1.69 / 2.07 · 1.79 / 1.79 / 2.36 | 2.29 / 1.51 / 2.12 · 2.45 / 1.71 / 2.30 · 2.45 / 1.47 / 2.33 |
| cinder 5 / 40 / 75 | 2.31 / 2.31 / 2.45 · 1.53 / 1.53 / 2.09 · 1.69 / 1.69 / 1.75 | 2.77 / 2.18 / 2.61 · 2.51 / 1.44 / 2.38 · 2.33 / 1.61 / 2.15 |
| rapids 5 / 40 / 75 | 1.93 / 1.92 / 2.40 · 2.01 / 2.00 / 2.29 · 2.04 / 2.04 / 2.49 | 2.61 / 1.89 / 2.45 · 2.74 / 2.04 / 2.57 · 2.73 / 1.98 / 2.56 |
| wake 5 / 40 / 75 | 1.43 / 1.42 / 1.74 · 1.61 / 1.61 / 1.90 · 1.55 / 1.55 / 1.99 | 2.10 / 1.44 / 1.92 · 2.04 / 1.48 / 1.86 · 2.22 / 1.52 / 2.07 |
| deeps 5 / 40 / 75 | 2.48 / 2.48 / 2.40 · 2.48 / 2.47 / 2.53 · 1.60 / 1.60 / 2.00 | 3.13 / 2.45 / 2.92 · 2.92 / 2.30 / 2.72 · 2.41 / 1.62 / 2.24 |

The script time is the same both ways; with the wait the wall follows the card's time, which on these five at high is the
longer of the two (as it already was on Solstice, Dreadnought and Starfall, where the wait always worked). FROM NOW ON the
right-hand column is the reference for these five circuits; the frame-cost table's figures for them were the script's alone.
