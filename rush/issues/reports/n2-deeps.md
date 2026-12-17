# n2: the Deeps' lighting (helper report)

Working copy `/home/claude/w-ndeeps` (base `base-1216c`). Build on his PC: `agents/builds/w-ndeeps.html` (r=2 is the final one).
Files changed: `src/world/scenery/Deeps.js`, `src/render/Sky.js` (the `emberdusk` row only). Nothing else.

## 1. Cause, with the evidence (measured on his card, Chrome, High)
- Sky preset `emberdusk` is read ONLY by the Deeps: it is set in `NARROWS` (Narrows.js), which is not a circuit (not in
  `WORLDS`); Deeps spreads `...NARROWS`. So it was changed in place; no new row (a new name would also lose its cloud row
  in Clouds.js, which is not mine to edit).
- The lift was the sky's light on the ground: `envIntensity` 1.5 (image-based light from the whole sky on every surface,
  slot floor as much as rim, no shadow), times exposure 1.35. Upper canyon walls read lavender-grey.
- The road's own fill: with `look.roadSpill` [0, 0] the road at 3200 m went from rgb (34,29,59) to (0,9,34): the road's
  whole light in the canyon is `roadSpill`; the fill across (0.028) is what made it a lavender-grey sheet.
- The lake's light on the rock (`heatGlow` far term, 180 m at 0.6) lit the walls one even red to 180 m up.
- `ambTop`/`ambBot` light only the clouds (Sky.js cloud march, Clouds.js), not the ground: not a fill; untouched.
- PostFX `air()` is snow in the air (the avalanche's whiteout); the Deeps never sets `gfx.air`: no lever here.

## 2. What changed (one table, `LIGHT` at the top of Deeps.js holds the Deeps' values)
| value | where | old | new |
|---|---|---|---|
| `envIntensity` | Sky.js `emberdusk` | 1.5 | 0.45 |
| `look.roadSpill` [kerbs, fill across] | Deeps `WORLD.look` (new; per-world lever in TrackMesh) | default [0.06, 0.028] | [0.07, 0.006] |
| lake light reach `far` (land, Cinderback rock, `lakelit`) | Deeps.js `LIGHT.lakeFar` | 180 m | 110 m |
| lake light `farGain` (land, Cinderback rock, `lakelit`) | Deeps.js `LIGHT.lakeGain` | 0.6 | 0.36 |
| geode crown lamp level (`_crystalLights`) | Deeps.js `LIGHT.crystal` | 0.55 | 1.0 |
| `lamplit` self-light | Deeps.js `LIGHT.lampGlow` | colour^2 x (0.34, 0.3, 0.26) | colour^3 x (0.44, 0.38, 0.32) |
Untouched on purpose: exposure 1.35 and the sun (3.1, it gives shadows: sourced light); the organisers' floods (his settled
look); the Firefall roof's own heat (lit by the fall beside it, 180 m at 1); the shaft walls; mains/awnings code; `pipeFill`
(no pipe on this circuit). Draws: 1051 before and after (`state().stats.draws`), calls 583/584: nothing added. Cost: none
(same shaders, constants changed; `lamplit` one more multiply).

## 3. Stills (his card; same free cameras, seat height 2.4 m looking 55 m on; live index.html = before, w-ndeeps r=2 = after)
`issues/reports/n2-deeps-stills/`: `before-sheet.jpg`, `after1-sheet.jpg` (12 places: 60 start, 800 Coils, 2400, 3200,
4600, 5800 Firefall, 6700 Bazaar, 7168 market's end, 7550 Elbow, 8750 Wheel, 10100 Cinderback, 11600 Homeward);
`before-chase-3200.jpg` / `after-chase-3200.jpg` (chase view, car in shot); `after-market-street.jpg`.
Measured on each still: [mean luminance, spread (sd), share near-black (Y<0.03), share clipped, mean saturation]
| s | before | after |
|---|---|---|
| 60 | .210 .182 .018 .004 .59 | .182 .197 .038 .008 .72 |
| 800 | .179 .140 .000 .027 .70 | .103 .111 .010 .012 .82 |
| 2400 | .260 .240 .000 .099 .65 | .150 .191 .006 .035 .78 |
| 3200 | .159 .104 .000 .000 .70 | .106 .109 .013 .000 .78 |
| 4600 | .153 .119 .017 .009 .63 | .116 .127 .129 .009 .76 |
| 5800 | .272 .255 .000 .162 .69 | .207 .247 .038 .127 .81 |
| 6700 | .218 .137 .005 .009 .61 | .151 .124 .018 .006 .66 |
| 7168 | (smoke passing: grey) | .096 .083 .199 .000 .72 |
| 7550 | .171 .164 .015 .025 .67 | .142 .183 .110 .032 .82 |
| 8750 | .295 .285 .004 .116 .64 | .270 .290 .044 .104 .69 |
| 10100 | .183 .150 .008 .026 .65 | .149 .156 .082 .023 .75 (retaken; the sheet's tile caught smoke) |
| 11600 | .345 .223 .000 .022 .45 | .309 .236 .000 .020 .49 |
Before, almost no pixel was dark anywhere in the canyon (near-black 0 to 2 %); now the gaps between sources go dark
(1 to 20 %), spread relative to mean rises everywhere (3200: sd/mean .65 -> 1.03), saturation up from .59-.70 to .72-.82.
By eye: upper walls fall into shadow, the foot of the walls glows red from the lake, houses, crowns, signs, fire and lava
stand out; the road is dark navy read by its rail and kerb lights and centre marks. Chase view: the car still reads red
and lit (its own light rig), its sky reflections are fainter (it reflects the same environment).

## 4. Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick deeps`: all clear. Narrows is not a circuit (nothing else to check);
  `emberdusk` read by no other world (grep).
- `node tools/lap-test.mjs deeps boost`: PASS, 277.1 s, nothing threw, geometries/textures/heap steady.
- NOT verified: Firefox; in motion over a whole lap at speed by eye; the headlamps' pool from the seat in the darkest
  stretches (lamps switch on by measured brightness: now darker, so they come on more often; `LAMP.on/off` in Game.js not
  touched); the side roads; his eyes.

## 5. Below the bar or for someone else (one line each)
- Global `HemisphereLight` 0.25 in Graphics.js ("a whisper of fill" for cockpit plastics) lights every world: a general
  fill on every circuit, shared code, not touched.
- The layout's `theme.haze` (colour 0xA2738B mauve, density 0.00055) washes the far canyon; it lives in
  `src/track/layouts/deeps.js`, not in my list: a darker haze colour would deepen the far view.
- The car's paint and glass reflect `scene.environment`, so in the Deeps they are a third as bright as before (the car is
  his call: show him).
- The open market floor at 7168 is a large plain dark sheet now that the fill is gone (geometry/props, not light).

## 6. Text for docs/circuits/deeps.md (under LIGHT AND AIR, replacing nothing; and fix "six" in the LIGHT AND HEAT line's
## 0.55 mention under GEODES GIVE LIGHT)
- THE CANYON'S OWN DARK (16 December, after his words on night maps: "general ambient lighting was jacked up without be
  asking for it", "lighting should feel like it has sources", "shadows are fun, exciting", "work to bold colors"). The
  Deeps' light values are in one place, `LIGHT` at the top of `world/scenery/Deeps.js`, each with its old value beside it:
  the lake's light on the rock reaches 110 m up at 0.36 (was 180 m at 0.6: the walls glow at their foot and go dark above);
  a geode crown lights at 1.0 (was 0.55); `lamplit` gives back the colour's cube x (0.44, 0.38, 0.32) (was its square x
  (0.34, 0.3, 0.26): the lamp pools stay, the mid paint goes darker); the road's own light `look.roadSpill` is [0.07, 0.006]
  (was the default [0.06, 0.028]: lit at the kerbs, almost nothing across). The sky's light on the ground, `envIntensity`
  in the `emberdusk` row of `render/Sky.js` (read by the Deeps only), is 0.45 (was 1.5). Exposure 1.35, the sun, the floods
  and the Firefall roof's heat are as they were. Seen on his card (Chrome, High), not by him; before/after sheets in
  `issues/reports/n2-deeps-stills/`.
- In GEODES GIVE LIGHT: "the six nearest within 260 m light the land and the props at 1.0" (was 0.55).
