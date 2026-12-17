# n1-solstice: Solstice at night, district by district (helper report, written as it goes)

## Status
- DONE 16 December: built, checked (check quick clear, lap-test PASS), delivered as agents/builds/w-nsol.html, before/after on his card. Tab rested on idle.html.
- `dusk` preset users: only Solstice (`skyDefault: 'dusk'`; every other world has its own signature `sky`, so the rolled time of day
  never reaches them; `#tod=` is ignored where a world has a signature sky). Editing the `dusk` row therefore touches Solstice only.

## Baseline (BEFORE), live `index.html?r=7101`, his card (Chrome, 2488x1319), free cameras from the track frame
Camera = `__nmCam(i, o)`: at road sample i (2 m each), `back` m behind along the tangent, `up` m along the road normal, looking at
sample i + ahead/2, `lookUp` m up the normal. Measured on the picture scaled to 400 px wide, luminance Y from sRGB:
mean, sd (contrast), p10/p50/p90/p99, black = % of pixels Y < 0.03, clip = % with a channel > 0.98, sat = mean HSV saturation of
pixels brighter than 0.12, bold = % of pixels saturated > 0.6 and brighter than 0.4.

| cam (sample) | mean | sd | p10 | p50 | p90 | p99 | black% | clip% | sat | bold% |
|---|---|---|---|---|---|---|---|---|---|---|
| stands (40, side view of the start stand) | .103 | .105 | .040 | .077 | .151 | .727 | 4.0 | 0 | .731 | 3.01 |
| grid (20) | .102 | .100 | .042 | .080 | .148 | .755 | 1.9 | 0 | .742 | 1.51 |
| plunge (150) | .189 | .154 | .065 | .141 | .385 | .803 | 0.4 | .56 | .446 | 8.84 |
| bay (240) | .124 | .155 | .037 | .077 | .213 | .825 | 0.8 | .01 | .645 | 3.52 |
| crown (420) | .140 | .108 | .048 | .117 | .239 | .651 | 1.1 | .12 | .559 | 3.64 |
| helix (1000) | .137 | .114 | .049 | .107 | .233 | .615 | 0.5 | .03 | .529 | 5.35 |
| hairpin (1950) | .118 | .119 | .044 | .089 | .189 | .740 | 0.6 | .17 | .670 | 3.09 |
| upside (2270) | .157 | .151 | .063 | .103 | .329 | .777 | 0.1 | .26 | .655 | 3.33 |
| maelstrom (2560) | .106 | .088 | .038 | .086 | .186 | .432 | 0.5 | .01 | .711 | 3.56 |
| fort (3150) | .182 | .182 | .040 | .120 | .425 | .825 | 0.3 | 4.24 | .635 | 9.36 |
| parade (3640) | .141 | .127 | .042 | .122 | .216 | .829 | 0.3 | .38 | .556 | 4.54 |
| gardens (4600) | .122 | .120 | .037 | .097 | .205 | .839 | 5.4 | .33 | .621 | 1.01 |
| barrel (5150) | .179 | .109 | .109 | .152 | .255 | .749 | 0 | .48 | .589 | 1.37 |
| canyon (5560) | .126 | .082 | .071 | .104 | .204 | .396 | 1.2 | 0 | .520 | 0.22 |
| carnival (6300) | .159 | .146 | .054 | .112 | .307 | .789 | 0.1 | .03 | .537 | 4.69 |
| cliffs (6900) | .143 | .165 | .051 | .088 | .259 | .851 | 0 | .01 | .724 | 2.98 |

## CAUSE of the grey wash (measured in one loaded page, crown camera, each thing switched off alone)
- Every road and pipe surface at night is lit almost entirely by `SPILL` (TrackMesh `roadSpill`: kerb 0.06, FILL ACROSS 0.028):
  with every scene light off (sun cascades 0, `environmentIntensity` 0, the hemisphere fill 0, the headlamp off), the road still
  reads p50 0.075; with the spill's switch (`uSpill.z`) at 0 it falls to 0.028 (black, 61 % of the picture). It is a top-up TO
  a level, so no lamp under that level shows on the road at all: that is why every road on the circuit is the same mid grey
  and why the Bobsled's floodlight pools hardly show. THIS is the "general ambient" on Solstice's roads.
- Each of the others, switched off alone, moves p50 by only 0.005 to 0.009: the hemisphere fill (Graphics.js, 0.25, every
  circuit, shared: NOT changed, not mine), `environmentIntensity` 0.55, the sun's 0.5. Bloom (0.45, shared) lays a veil:
  crown p50 0.118 -> 0.086 and saturation 0.555 -> 0.706 with it off. Not changed (shared, his call on bloom).
- The crowd: `MeshBasicMaterial` (unlit) times `crowdDim` 0.16 for every figure on the circuit, their own glow sticks and
  lamps included (`lit = 0.0` parts in `world/Crowd.js FIG_COLOUR` are multiplied by the material colour as well).

## What was changed (working copy /home/claude/w-nsol; only `src/world/scenery/Solstice.js` and the `dusk` row of `src/render/Sky.js`)
Patch against base-1216c: `issues/reports/n1-solstice.patch`. `dusk` is reached only by Solstice (`skyDefault: 'dusk'`; every
other world has a signature `sky`, which `World.skyName` puts first), so no other circuit can change. TrackMesh.js not touched
(it already reads `look.roadSpill` / `look.pipeFill` per world).

### Every value changed (old -> new), each can be put back on its own
| where | value | old | new | why |
|---|---|---|---|---|
| Solstice `WORLD.look.roadSpill` | [kerb light, fill across] | [0.06, 0.028] (default) | [0.075, 0.005] | the fill was the grey wash on every road and pipe; kerbs a little stronger so the edges carry the road |
| Solstice `WORLD.look.pipeFill` | the Barrel's road top-up | 0.03 | 0.012 | "could that tunnel just feel darker"; rings, pads and headlamps light it |
| Sky.js `dusk.envIntensity` | sky light on everything | 0.55 | 0.35 | general fill down; reflections kept |
| Solstice `STAND_CROWD` (new) | stand lamps on the crowd | (crowd x 0.16 everywhere) | 0.75 warm, start stands only | crowd lit by its own roof lamps |
| crowd glow parts (`lit = 0`) | their strength at night | x 0.16 | x 1.0 | the crowd's own lights were dimmed with the crowd |
| Solstice `STAND_TREAD` (new) | lamp light on the stand tiers | none | 0.12 | lit crowd on black concrete read as cut-outs |
| Solstice `GRID_FLOOD` (new) | start pylons' light on the road | none | 0.04 (cone 0.93/0.045) | 16 pylons lit nothing once the fill was gone |
| `_canyonLight` run strip | share on the run's floor / strength | 0 (walls only) / 0.4 | 0.32 floor + walls / 0.45 | pools on the Bobsled's floor, dark between masts |
| `_harbours` lit channel | lit pile pairs per hamlet | 2 (len+14, len+40) | every 26 m to len+200 | open water lit by lines of lamps (Lantern Bay) |
| `_harbours` fairways (new) | lit buoys hamlet -> bay middle | none | one every 40 m, sides in turn | lines of green lights converging on the bay |
| `_bayLights` (new) | far points + water reflections | none | every light of pier/huts/boat/lamp/junk/lighthouse/buoy within 900 m of the bay, >= 4 px, faded in from 110 m, reflection streaks over water | the lights exist but are sub-pixel from The Plunge |
| `_airliner` (new, replaces prop `liner` here) | the high planes | disconnected nose cone | joined body, round nose, swept wings, engines, fin; nav lights, beacons, strobes, cabin windows as points | his "front cone just floating" |
Not changed: `ambTop`/`ambBot` (sky dome/cloud colours, his sky), `exposure`, `intensity` (the last red sun: real light, shadows), `crowdDim` (still the dark of unlit figures), `seaLight`, the ringed planet, bloom.

### Draws (one loaded page each, same free cameras, `renderer.info` over one `render`; cars on the grid move the count by +-30)
| camera | live | new |
|---|---|---|
| grid | 520 | 461 |
| stands | 461 | 488 |
| plungeDown | 391 | 383 |
| barrel | 297 | 304 |
| parade | 200 | 207 |
Expected cost by construction: +1 stand light, +1 grid light, +1 bay points (when in view), +1 per airliner in view (its lights; 3 at most), a few
squares more of `lamppile`/`lamp`/`buoy` where the new ones stand. All within the noise above. Triangles: ~7k (tiers) + ~4k (grid) + the airliner (~1.2k each).

## AFTER (w-nsol.html?r=6/7, his card, same cameras)
| cam | mean | sd | p10 | p50 | p90 | p99 | black% | clip% | sat | bold% |
|---|---|---|---|---|---|---|---|---|---|---|
| stands | .108 | .108 | .037 | .083 | .187 | .714 | 4.5 | .03 | .724 | 3.79 |
| standsClose (before .088/.101/.037/.073/.119/.808, sat .907, bold .85) | .131 | .123 | .042 | .092 | .245 | .811 | 3.6 | .03 | .700 | 2.97 |
| grid | .114 | .104 | .042 | .093 | .179 | .735 | 2.4 | .01 | .721 | 2.28 |
| plunge | .187 | .153 | .070 | .141 | .381 | .802 | 0.6 | .45 | .471 | 9.11 |
| plungeDown (before .090/.073/.042/.083/.139/.363) | .069 | .070 | .040 | .051 | .105 | .353 | 0.9 | .01 | .806 | 0.64 |
| bay | .105 | .146 | .040 | .054 | .193 | .807 | 0.8 | 0 | .761 | 3.70 |
| crown | .129 | .112 | .046 | .098 | .233 | .696 | 1.4 | .13 | .648 | 3.93 |
| helix | .121 | .115 | .045 | .079 | .225 | .604 | 0.6 | .03 | .668 | 5.48 |
| hairpin | .098 | .113 | .042 | .060 | .176 | .702 | 1.1 | .16 | .799 | 2.12 |
| upside | .139 | .159 | .048 | .074 | .329 | .800 | 0.5 | .33 | .750 | 4.33 |
| maelstrom | .091 | .089 | .037 | .057 | .179 | .446 | 0.9 | .02 | .804 | 3.45 |
| fort | .175 | .176 | .040 | .117 | .360 | .825 | 0.4 | 4.0 | .675 | 14.39 |
| parade | .128 | .131 | .042 | .096 | .213 | .840 | 0.6 | .23 | .674 | 4.13 |
| gardens | .106 | .125 | .037 | .066 | .183 | .836 | 5.9 | .35 | .763 | 1.21 |
| barrel | .132 | .120 | .060 | .085 | .240 | .743 | 0 | .56 | .820 | 1.83 |
| canyon | .094 | .089 | .046 | .060 | .182 | .395 | 1.4 | 0 | .779 | 0.20 |
| carnival | .141 | .142 | .042 | .092 | .294 | .769 | 0.3 | .05 | .665 | 6.31 |
| cliffs | .131 | .170 | .039 | .069 | .260 | .850 | 0 | .01 | .758 | 3.05 |
Reading: the median falls 15-45 % in every seat view but two (plunge: the last sun on its crest, unchanged; grid: +16 %, its new
floodlight pools), while p90/p99 hold: the bright things stay, the grey between them goes. Saturation of lit pixels up in every
view (e.g. hairpin .67 -> .80, maelstrom .71 -> .80, barrel .59 -> .82, canyon .52 -> .78, helix .53 -> .67). Barrel p10 .109 -> .060,
p50 .152 -> .085. The crowd close up: p90 .119 -> .245 (figures lit), saturation evened (.91 was a few glows on black).

## Stills (his card, Chrome; `issues/reports/n1-solstice-stills/before-<cam>.jpg` and `after-<cam>.jpg`)
Before = live index.html; after = w-nsol.html. Cameras: stands, standsClose, grid, plunge, plungeDown, bay, bayMap (1100 m over the bay),
crown, helix, hairpin, upside, maelstrom, fort, parade, gardens, barrel, canyon, carnival, cliffs, plane (a free camera following
an airliner). Judged by eye: road and pipes dark, read by kerb lines, centre lights and the lights over them; Barrel's rings bold
on a dark tube; Bobsled floodlight pools with dark between; start stands' crowd lit warm under its roof with the tiers; the airliner
joined. NOT as good as hoped: from The Plunge the bay is still mostly dark water; the new lit piles, fairway buoys and far points
add lines of small lights (visible in plungeDown and bayMap) but not "dozens of warm points" filling it; the bay seen toward
the sunset is still the sun's red glitter. Next step, if he wants more: more lit things ON the water (assistant's suggestion only).

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick solstice`: all clear (final build).
- `node tools/lap-test.mjs solstice boost`: PASS, 314.9 s, nothing threw, geometries/textures/heap unchanged start->end (run on the
  build before the last two constant changes: GRID_FLOOD 0.06 -> 0.04 and the grid cone; nothing else differs).
- Loads on his card with no errors (`__review.up()` errs []).
- Build delivered: `C:\xampp\htdocs\kales0.github.io\rush\agents\builds\w-nsol.html` (= dist/index.html but for the build stamp).
- NOT verified: Firefox; motion (lap driven on the card: no); the airliner's strobes and beacons flashing (seen only as a still);
  the crowd's lit glow sticks in motion; frame time (other helpers' tabs were live; draws only).

## Below the bar, not mine to change (one line each)
- `render/Graphics.js` adds a HemisphereLight 0.25 (0.55,0.65,1 / 1,0.55,0.35) to EVERY scene, every circuit, every time of day ("a
  whisper of fill so shadowed cockpit plastics never crush to black", but it is on layer 0 too). A general ambient. Shared: untouched.
- `render/PostFX.js` grade lifts shadows toward teal (+0.012 linear blue under luma 0.35): blacks are never black. Shared.
- Bloom (0.45 here) lays a veil from the bright sky: crown p50 0.098 -> 0.065 with it off. His call.
- Prop `liner` in `world/Props.js` is still built wrong (fuselage 0..60 m, nose at -34.5); nothing places it now.
- `_bayLights` clusters a prop's glow by 2 m squares: a lamp straddling a square edge is two points (a little brighter).
- The crowd's cheering figures ghost with RGB fringes in a still taken right after a camera cut (motion blur), before and after alike.

## Text for docs/circuits/solstice.md (ready to paste)
Under Settled, A NIGHT CIRCUIT IS DARK, after the assistant's reading:
- BUILT 16 December, the baseline judgement he asked for ("well you can make a baseline judgement, I want some decent contrast and
  visual interests, and lighting should feel like it has sources"), NOT YET SEEN BY HIM. Measured on his card: the road's own
  fill (`SPILL`'s 0.028 across) was nearly all the light any road or pipe here had after dark, a top-up to a level that also hid
  every lamp's pool under it. Now `WORLD.look.roadSpill` [0.075, 0.005] (kerb light up a little, fill near nothing) and
  `pipeFill` 0.012; the `dusk` preset's `envIntensity` 0.55 -> 0.35. Light put back where it comes from: the start stands' roof
  lamps on their crowd and tiers (`_crowdLamps`, `_standLight`), the crowd's own glow sticks at full strength everywhere, the
  start pylons' cones on the grid (`_gridLight`), the Bobsled floodlights' pools on the run's floor as well as its walls
  (`_canyonLight`). Values and the before/after table: `issues/reports/n1-solstice.md`.
Under Open: 2 (the Barrel) and 3 (the crowd): BUILT 16 December, not seen by him. 4 (Lantern Bay's small lights): each hamlet's lit
channel now runs 180 m out (a pair of lit piles every 26 m) and a fairway of lit buoys every 40 m goes on to the middle of the
bay; every light of the bay's props within 900 m is also a point of at least four pixels from 110 m out, with its reflection
streaked in the water over water (`_bayLights`, one draw). The bay is still mostly dark water from The Plunge: more may be wanted.
6 (the high planes): BUILT 16 December: Solstice builds its own airliner (`_airliner`): joined fuselage with a round nose and a
tail cone, swept wings, engines, tailplane and fin; at night its navigation lights, beacons, strobes and cabin windows as points.
Prop `liner` is placed nowhere now.
Under How it is built, LIGHT AFTER DARK: add `_standLight`, `_gridLight`, `_bayLights` (all switched by `night` in `onPreset`) and
`_crowdLamps` (the crowd's dim moved into its shader: cloth and skin x `crowdDim` plus the start stands' lamps; glow parts x 1).
In "Night levels a re-review would touch": `look.roadSpill` and `look.pipeFill` are now in Solstice's own `WORLD.look`; the
constants `STAND_CROWD`, `STAND_TREAD`, `GRID_FLOOD` at the top of Solstice.js.
