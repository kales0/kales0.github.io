# n3-space: Starfall Station and Dreadnought lighting (helper w-nspace, 16 December)

Status: DONE, not published. Working copy /home/claude/w-nspace. Build on his PC: agents/builds/w-nspace.html (r=5 last loaded,
no errors). My Chrome tab 535457876 is resting on idle.html.

## 1. Cause, with evidence (measured on his card, one page, levers switched live)
- Neither circuit's scenery adds any fill, hemisphere or ambient light. Presets `orbit`/`armada` already had ambTop/ambBot 0.
- THE PIPES were the flat grey: `pipeFill` 0.09 tops the whole pipe road up to one level. Borehole, s 3900: mean luminance
  67 -> 40 and saturation 0.20 -> 0.58 with the fill alone taken out. Zero-G Tube, s 1400: mean 74 -> 58, sat 0.41 -> 0.46.
- `envIntensity` (sky light from nebulae + the planet painted under the station in the env cube) 1.5 / 2.3: a small lift,
  0.3 to 2 luminance points, most in shade (black share at the Dreadnought grid 17.8 % -> 24.4 % with it at 0).
- The road fill across (`roadSpill[1]` 0.028) changed nothing measurable on open road: open road in space is SUNLIT (the sun,
  3.6-3.8, is most of the road's brightness: s 4000 mean 41 with sun, 27 without). That is the brief's hard sunlight, kept.
- Shared, NOT mine: render/Graphics.js adds a HemisphereLight 0.25 (sky 0.55,0.65,1.0) on every circuit ("a whisper of fill so
  shadowed cockpit plastics never crush to black"). Worth about 1 luminance point here. Left alone.
- A measuring trap, not a fault: `__review.at(7100)` on Dreadnought parks the car on a pad, the boost flash (owner's call)
  then holds a grey veil over the still (fx.flash 0.16, mean 121, sat 0.05). Use s 7000 there.

## 2. What changed
| circuit | where | value | old | new |
|---|---|---|---|---|
| Starfall | Sky.js `orbit` | envIntensity | 1.5 | 0.6 |
| Starfall | Starfall.js WORLD.look | pipeFill (Zero-G Tube) | 0.09 (default) | 0.012 |
| Starfall | Starfall.js WORLD.look | roadSpill [kerbs, fill across] | [0.06, 0.028] (default) | [0.08, 0.006] |
| Starfall | Starfall.js | hoop light in the Zero-G Tube (new) | none | `STAR_HOOP_LIGHT` k 0.12, fall 1.6 m, reach 4.6 m |
| Dreadnought | Sky.js `armada` | exposure | 1.08 | 1.0 |
| Dreadnought | Sky.js `armada` | envIntensity | 2.3 | 0.8 |
| Dreadnought | Dreadnought.js WORLD.look | pipeFill (Borehole) | 0.09 (default) | 0.012 |
| Dreadnought | Dreadnought.js WORLD.look | roadSpill | [0.06, 0.028] (default) | [0.08, 0.006] |
| Dreadnought | Dreadnought.js `_boreLight` | hoop light in the Borehole (new) | none | k 0.2, fall 2.0 m, reach 5.6 m |
Unchanged: sun colour and intensity, ambTop/ambBot (already 0), fog, `ground`, the planets, everything in `_lattice`, the
Maelor/alpha work in Sky.js (diff against base-1216c shows only the four value lines and their comments).
To put one back: the old value in the table; to take the hoop light out, delete the `pipeHoopLight(...)` call (Starfall `_hydro`,
Dreadnought `_boreLight` / its entry in `steps()`).

THE HOOP LIGHT (`pipeHoopLight(sc, name, o)`, exported from Starfall.js, used by Dreadnought.js): finds the pipe's hoops by
the track's own rule (TrackMesh `_buildGates`: the list, the runs, odd = magnet, even = launch colour) and lays one additive
skin (MeshBasicMaterial, vertex colours, no depth write, polygon offset, as Solstice's `_runLight`) over the inside of the
pipe: under each hoop a band of its colour all round the pipe, k / (1 + (d/fall)^2), gone by `reach`; nothing drawn between.
Borehole: red and blue pools, dark rock-cut road between. Zero-G Tube: teal and gold pools, weakest where the sun is on the
glass. Cost: Borehole 11 088 triangles, Zero-G Tube 14 880; +2 draw calls while the pipe is in view (194 vs 192, 20-frame
average at s 1600 on his card, toggled in one page), 0 elsewhere (frustum-culled). No real-time light, no shadow caster.
Lap tests: script 0.26 ms a frame on both (cloud, other helpers running).

## 3. Measured on his card (seat view `__review.at(s)`, 480 px wide grab; mean/sd of luminance 0-255, black = L<10, clip = a
channel >= 250, sat = mean HSV saturation of pixels brighter than 20). BEFORE = live index.html, AFTER = w-nspace.html.
Starfall (before -> after): mean / sd / black % / sat
- s 40 grid: 58.7/47.3/1.1/0.62 -> 50.2/43.0/7.1/0.63
- s 400 Docking Ring: 40.1/36.2/9.6/0.83 -> 33.5/37.6/7.5/0.89
- s 800: 49.1/37.5/14/0.66 -> 48.6/38/12.9/0.65
- s 1400 Zero-G Tube: 73.8/37/0/0.41 -> 57.1/43.5/0/0.57
- s 1600 Zero-G Tube (shade): (fill on, no pools) ~57/-/-/0.46 -> 54.7/35.8/0.5/0.41 (colour from teal+gold pools)
- s 3000: 36.3/29.7/13.6/0.72 -> 32.3/30.0/14.6/0.75
- s 4000: 40.6/34.5/3.4/0.66 -> 38.2/34.7/3.3/0.70
- s 5200: 51.2/47.2/3.9/0.77 -> 46.7/48.9/4.2/0.84
- s 7000: 38.9/30.6/8.7/0.72 -> 36.1/31.0/9.9/0.77
- s 9000: 29.2/24.4/11.6/0.79 -> 25.6/23.7/12.2/0.87
Dreadnought:
- s 40 grid: 36.7/39.1/11.4/0.70 -> 29.8/38.4/18.6/0.81
- s 500 Catapult: 28.7/36.2/32.3/0.75 -> 27.6/35.3/37.8/0.75
- s 1300 Gun Deck: 41.9/35.9/10.0/0.53 -> 32.0/28.0/14.0/0.67
- s 2000 Keelhaul: 29.0/22.5/23.9/0.62 -> 22.2/20.8/26.2/0.82
- s 2800 Conning Loop: 55.3/59.9/11.9/0.60 -> 38.7/42.3/13.5/0.75
- s 3900 Borehole: 65.5/34.2/3.2/0.25 -> 41.3/37.7/3.3/0.69
- s 4100 Borehole: 65.6/32.9/2.7/0.27 -> 48.8/37.1/1.1/0.68
- s 5000 Crater Rim: 52.2/34.2/6.8/0.41 -> 44.3/30.6/9.1/0.48
- s 5900 Auger: 24.0/23.9/34.4/0.77 -> 19.7/22.6/44.3/0.84
- s 8800 Tractor Beam: 34.4/32.0/21.6/0.58 -> 28.4/30.4/28.8/0.68
Clipped pixels stay under 2 % everywhere. Stills: his card, screenshots in this session (before sheets ss_1839ftauk Starfall,
ss_1564qsztc Dreadnought; after sheets ss_1736ltwa4 + ss_7910c1nym Starfall tube, ss_9199xwihc + ss_9944b9ymk Dreadnought
Borehole). Not saved as files in the workspace.

Judged as the owner would: the Borehole is the big win (a pale grey tube became red and blue pools on dark rock, rings bright);
Dreadnought's open road is darker and more saturated, black shade between lit things, road read by kerbs, centre dashes and
headlamp. Starfall moves less: its open road is sunlit by design, so it is the shade and the tube that changed; the gold
pools on its lavender road read a little olive where they fall in shade (s 1600, 1800): if he dislikes it, STAR_HOOP_LIGHT.k
0.12 -> 0.08 is the knob.

## 4. Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick starfall dreadnought`: all clear (twice, last on the formatted build).
- `node tools/lap-test.mjs starfall boost`: PASS 233.3 s, nothing threw, geometries/textures/heap held.
- `node tools/lap-test.mjs dreadnought boost`: PASS 211.9 s, nothing threw, held.
- Other circuits: no shared file edited except the two preset ROWS `orbit` and `armada`, used only by these circuits
  (grep: Starfall.js `sky: 'orbit'`, Broadside.js `sky: 'armada'` which only Dreadnought spreads; GarageStage copies colours,
  does not read the rows). TrackMesh untouched: the per-world `look.pipeFill`/`look.roadSpill` it already reads.
- NOT verified: Firefox; motion at speed (stills only, motion blur on in the stills); his eyes.

## 5. Below the bar, not mine
- Graphics.js HemisphereLight 0.25 on every circuit is itself a general fill (small here; larger on day maps?).
- The hoops in TrackMesh are emissive only; the arches on open road throw no pool (in sunlight here it would not show).
- `__review.at(s)` on a pad holds the boost flash over the still: misleading for any measuring helper.

## 6. Text for the circuit docs (ready to paste)
### starfall.md, under the night rule / headlamps
LIGHT (16 December, to the owner's brief "lighting should feel like it has sources" and his night rule): the sky's light on
everything (`orbit` envIntensity) 1.5 -> 0.6; the road's own fill across 0.028 -> 0.006 and its light at the kerbs 0.06 -> 0.08
(`look.roadSpill` in Starfall.js); the Zero-G Tube's road fill 0.09 -> 0.012 (`look.pipeFill`). The tube's light is now its
hoops': under each a band of its colour, teal or gold, round the glass, falling off within about 4 m, dark between
(`pipeHoopLight`, `STAR_HOOP_LIGHT` k 0.12, fall 1.6, reach 4.6; one additive skin, 14 880 triangles, +2 draws in view).
The open road is lit by the sun (3.6, unchanged): hard light, black-blue shade. NOT YET SEEN BY HIM.
### dreadnought.md, likewise
LIGHT (16 December, same brief): `armada` exposure 1.08 -> 1.0 and envIntensity 2.3 -> 0.8; the road's fill across 0.028 ->
0.006, kerbs 0.06 -> 0.08 (`look.roadSpill`, set in Dreadnought.js's WORLD over BROADSIDE's look); the Borehole's fill 0.09 ->
0.012. The Borehole is lit by its hoops: a red or blue pool round the pipe under each, dark rock-cut road between
(`_boreLight` -> `pipeHoopLight` in Starfall.js, k 0.2, fall 2.0, reach 5.6; 11 088 triangles, +2 draws in view). Measured:
the Borehole's mean luminance 66 -> 41-49, saturation 0.25 -> 0.69. NOT YET SEEN BY HIM.
### road-pads-pipes.md, "AS THEY ARE NOW, PER CIRCUIT"
Starfall and Dreadnought: SPILL [0.08, 0.006], PIPE 0.012 (16 December); their pipes' light is the hoops' (`pipeHoopLight`).
