# n5: Cinder Crown's lighting (helper report)

Working copy `/home/claude/w-ncinder` (base `base-1216d`). Build on his PC: `agents/builds/w-ncinder.html` (r=2 is the final one).
Files changed: `src/world/scenery/Cinder.js` (`WORLD.look` only), `src/render/Sky.js` (the `ashfall` row only). Nothing else.

## 1. Cause, with the evidence (measured on his card, Chrome, High)
- `ashfall` is read by Cinder only (grep: Cinder.js `WORLD.sky`; Clouds.js has a cloud row of the same name, not touched).
  No other world imports Cinder's WORLD (Deeps, Shows and cinderAir name Cinder.js in comments only).
- The lift was four general lights, none of them a source:
  - `envIntensity` 1.6: the sky's light on every lit surface with no shadow. It lit Glowstone Deep's road and the
    Hellmouth's shade as if they stood in the open.
  - The scene's hemisphere fill at its default 0.25 (Graphics.js; Cinder set no `look.fill`): a blue-over-orange wash on
    every surface.
  - The road's own light `look.roadSpill` at its default [0.06, 0.028]. In the cave, with sun, sky and fill all off, the
    road was still a flat grey. With `roadSpill` [0, 0] half the picture went black: the road's whole light in the cave
    was this top-up.
  - The pipe road's fill `look.pipeFill` 0.09: the Hellmouth was a pale grey tube (mean 0.38), and the ribs' shadows on its
    road were washed out.
- Before, almost no pixel was dark anywhere: 0 to 0.7 % near-black at 11 of 13 places. Saturation was 0.36 to 0.49 at most
  places: the grey wash.
- Not fills, left alone:
  - `ambTop`/`ambBot` light the clouds only (Clouds.js).
  - The sun (3.5) casts shadows, so it is a source. It does not leak into the cave: with only the sun on, the cave road
    stays dark.
  - Lava light is a source and is untouched: the lava sea, the land's veins (`emissiveIntensity` 3.4) and `heatGlow` (the
    lake lamp, 60 m far term).
  - The cave's inner rock is unlit (MeshBasic, crystal light baked into it), so no fill ever reached it.
  - Cinder adds no real-time lights. `kits/cinder.js` holds no light values. Exposure 1.4 is untouched.

## 2. What changed (any one can be put back on its own)
| value | where | old | new |
|---|---|---|---|
| `envIntensity` | Sky.js `ashfall` | 1.6 | 0.4 |
| `look.fill` (scene hemisphere fill) | Cinder.js `WORLD.look` | default 0.25 | 0.07 |
| `look.roadSpill` [kerbs, fill across] | Cinder.js `WORLD.look` | default [0.06, 0.028] | [0.03, 0.004] |
| `look.pipeFill` (Hellmouth road) | Cinder.js `WORLD.look` | 0.09 | 0.012 |

- Kerb term of `roadSpill`: I first kept it at 0.06. On the card, at 6000 m, it alone lit the cave's road a flat grey from
  kerb to kerb: mean 0.169 at 0.06, 0.145 at 0.03, saturation 0.37 to 0.53 (`cave-kerb-006-vs-003.jpg`). Outdoors the
  change is within noise (the sun dominates).
- The kerb lines, studs, rail lights and every glow are their own emissive light and are unchanged. If he misses the kerb
  light thrown on the road, put this one value back to 0.06 first.
- UNTOUCHED: exposure 1.4, the sun, all lava/fire/crystal/ring/lamp light, the lava lake's pattern, the vents, every shared
  file.
- Cost: none. Constants only, no shader or draw added. Draws at the same places swing ±60 with the race's movers, with no
  pattern. A/B in one page at 60 m and 6000 m: old 439/412 and 521/412, new 455/462 and 456/397.

## 3. Stills (his card; free cameras at seat height 2.4 m looking 55 m on; before = live index.html, after = w-ncinder r=2)
`issues/reports/n5-cinder-stills/`:
- `before-sheet.jpg` and `after-final-sheet.jpg`: 13 places (60 start, 450, 950 Switchbacks, 2000 Caldera Ring, 2850 Magma
  Dive, 3600 Hellmouth, 5100 Eruption, 6000 and 6300 Glowstone Deep, 6650 Cinder Wall, 7000 Dragon's Spine, 8200 Ash Slalom,
  9440 Lava Hop).
- `ab-start-hellmouth.jpg` and `ab-cave-charwood-kerb006.jpg`: same page, old values against new, frame by frame. These
  were taken with the kerb term still at 0.06.
- `cave-kerb-006-vs-003.jpg`; `after-chase.jpg` (chase view with the car, cave and Charwood).

Measured on each still: [mean luminance, spread (sd), share near-black (Y<0.03), share clipped, mean saturation]
| s | before | after |
|---|---|---|
| 60 | .221 .183 .007 .013 .56 | .174 .197 .099 .014 .73 |
| 450 | .332 .206 .000 .008 .44 | .295 .229 .016 .008 .57 |
| 950 | .229 .141 .000 .003 .43 | .175 .160 .019 .003 .67 |
| 2000 | .226 .119 .000 .002 .49 | .173 .149 .001 .002 .77 |
| 2850 | .195 .135 .005 .021 .46 | .139 .141 .099 .021 .50 |
| 3600 | .379 .163 .000 .003 .43 | .253 .209 .000 .002 .45 |
| 5100 | .339 .223 .000 .046 .58 | .338 .226 .003 .047 .58 |
| 6000 | .207 .136 .000 .003 .36 | .150 .143 .007 .004 .50 |
| 6300 | .186 .143 .000 .003 .47 | .109 .120 .136 .002 .66 |
| 6650 | .239 .190 .000 .046 .45 | .181 .201 .004 .036 .59 |
| 7000 | .238 .135 .001 .009 .47 | .201 .157 .021 .009 .62 |
| 8200 | .236 .153 .001 .009 .42 | .189 .178 .012 .009 .68 |
| 9440 | .290 .268 .020 .072 .64 | .277 .276 .186 .072 .68 |

- Overall: spread relative to the mean is up everywhere (2000: 0.53 to 0.86; 3600: 0.43 to 0.83). Saturation is up from
  0.36-0.49 to 0.50-0.77. The clipped share is unchanged, so no bright thing was dimmed. The lava-lit places (5100) are
  as they were.
- By eye:
  - The start: the shaded grid goes dark with the sun's pool on it. Stands, lamps and fires stand out.
  - Hellmouth: the ribs' shadows now lie on the road in bars, and the hoops are bright.
  - Glowstone Deep: the road is dark between its orange studs and kerb lines, with the crystals and falls the light.
  - Magma Dive: a dark road under bright lava.
  - The road reads everywhere by its kerb lines, studs and edge glow. In the cave the car's headlamps are on (`after-chase.jpg`).

## 4. Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick cinder`: all clear (run on the first and the final build).
- `node tools/lap-test.mjs cinder boost`: PASS, 228.5 s, nothing threw, geometries/textures/heap steady. This ran on the
  first build; the final one differs only in one constant.
- Other circuits unchanged: `diff -rq` against `base-1216d/src` shows only Cinder.js (look block) and Sky.js (`ashfall`
  row), and nothing else reads either.
- NOT verified: Firefox; a whole lap at speed by eye; the day headlamps' switching. They switch on measured darkness, which
  is now darker, so they come on more and sooner (`LAMP.on/off` in Game.js not touched). Side roads (The Cutback, Leap of
  Faith) not looked at. His eyes.

## 5. Below the bar or for someone else (one line each)
- Global `HemisphereLight` colours (blue top / orange bottom) are shared. Only Cinder's strength of it changed.
- The car's paint reflects `scene.environment`, so its sky reflections are a quarter as bright on this circuit. The car is
  his call: show him.
- Glowstone Deep's crystals light their rock (baked) but not the road. Lighting the road from them would be a road skin like
  Solstice's `_canyonLight`; that is the assistant's idea, not asked for.

## 6. Text for docs/circuits/cinder.md (a new entry under "Changed ... not yet seen by him"; and in How it is built, replace
## "The Hellmouth's road takes light from the pipe at 0.09 ... He has not looked at this pipe: leave it.")
- CINDER'S GENERAL LIGHT, DOWN (16 December, after his words on lighting: "general ambient lighting was jacked up without
  be asking for it", "lighting should feel like it has sources", "shadows are fun, exciting", "work to bold colors"). Only
  the lift came down:
  - the sky's light on the ground, `envIntensity` in the `ashfall` row of `render/Sky.js` (read by Cinder only), 1.6 → 0.4;
  - the scene's fill `look.fill`, default 0.25 → 0.07;
  - the road's own light `look.roadSpill`, default [0.06, 0.028] → [0.03, 0.004]. Its kerb term alone had lit Glowstone
    Deep's road a flat grey;
  - the Hellmouth's pipe road `look.pipeFill`, 0.09 → 0.012.

  The four in Cinder.js are in `WORLD.look`, each with its old value beside it. Exposure 1.4, the sun and its shadows, and
  every lava, fire, crystal, ring and lamp light are as they were. Seen on his card (Chrome, High), not by him. Before/after
  sheets and measures are in `issues/reports/n5-cinder.md` and `n5-cinder-stills/`. Measured: near-black share from 0-2 %
  to 1-19 %, saturation from 0.36-0.49 to 0.50-0.77, clipped share unchanged.
- (How it is built) The Hellmouth's road takes light from the pipe at 0.012 (`look.pipeFill` in Cinder's WORLD.look; it was
  0.09, the old value of every circuit). The ribs' shadows now lie on it.
