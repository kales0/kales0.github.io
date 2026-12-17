# n4-tunnels: dark tunnels and pipes of the day circuits (Wake, Frostbite, Rapids)
Helper w-ntun, 16 December. Working copy /home/claude/w-ntun (base /home/claude/base-1216c/src). Status: DONE, not published.
Build on his PC: agents/builds/w-ntun.html (final). Stills: issues/reports/n4-tunnels-stills/.

## How it was measured (his card, Chrome, High; my own tab, rested on idle.html at the end)
Free camera on the road's centre line, 2.2 m up the road's normal, looking 45 m ahead, fov 70; the car parked 70 m behind at
0 m/s (a car driving over pads fires the boost flash and washes the still; the first numbers were thrown away for that).
Numbers from the held still at 320x180: mean luminance, spread (sd), % near-black (<0.05), % clipped (a channel >0.97), mean
saturation (max-min)/max. Draws are the renderer's count for that frame (other helpers' tabs were live: draws only, no ms).

## 1. Causes, with the evidence
- WAKE, THE BLUE ROOM (s 8669-9129 m; the only covered stretch on Wake: the Stalwart's road runs on her open deck between the
  superstructures, `wake-9990-stalwart-open.jpg`). The rind of ice already shades the tube from the sun, but the SKY'S LIGHT
  (the environment light, which no shadow stops) lit the road and everything in it as on the open floe. With the sky's share
  turned down the road went 27/41/72 -> 9/35/67 (setShade test on the card); pipeFill 0.03 added a trace of glass colour on top.
- FROSTBITE, AURORA TUBE (1501-1651 m, a clear pipe standing in the open twilight). `pipeFill` 0.09 (the default; Frostbite never
  set its own) topped the tube's road up to a flat pale steel blue BRIGHTER than the open road beside it: road 43/90/129 in the
  tube against 57/64/89 at 1440 m. pipeFill 0 alone: road 0/41/78, sd 0.15 -> 0.21, sat 0.54 -> 0.73. roadSpill and the sky's
  share changed it little (measured).
- FROSTBITE, THE ICE CAVE (route Under the Ice; IceCave.js, not in the live build, so "before" is my build of base-1216c). The
  baked share of the sky's light was 0.3-0.5 even 30 m down (the depth fall-off kept 40 % at the bottom); a fifth of the sky's
  indirect light was kept everywhere; the sun's beam was in step with that share; the glossy ice mirrored the open sky; and the
  ice glowed in its own pale colour. Result: one even pale blue-grey. With sun and sky both 0 the walls went deep blue 43/91/129,
  i.e. the glow itself was a good source, drowned by white light.
- RAPIDS: NO TUNNEL, PIPE, CAVE OR COVERED STRETCH. Layout features: lagoon, hairpins, jump, wall (Veil Wall: the road on the cliff
  behind the falls, open daylight), loop, corkscrew (Mangrove Twist, open), ladder, Log Flume (a HALF-pipe of water open to the
  sky; pipeFill only acts where a pipe is shut), spiral, snake, rollers; routes The Shallows and The Sluice are open. The daylight
  there is not a grey wash (e.g. Mangrove Twist sat 0.85, sd 0.23). NOTHING CHANGED on Rapids.

## 2. What changed (scenery files only; no shared file touched; no draws or triangles added)
| circuit | where | value | old | new |
|---|---|---|---|---|
| Wake | Wake.js WORLD.look | pipeFill | 0.03 | 0 |
| Wake | Wake.js `_blueDark` + const BLUE_DARK (new) | sun share, sky share at full depth in the Blue Room (Graphics.setShade, as the avalanche uses) | [1, 1] | [0.1, 0.3] |
| Wake | Wake.js `_blueDark` | ramp | - | over the first and last 6 stations (48 m) of the tube, and within 15-22 m of its middle; back to [1,1] outside and in `disposeSteps` |
| Frostbite | Frostbite.js WORLD.look | pipeFill (Aurora Tube) | 0.09 (default) | 0 |
| Frostbite | IceCave.js LIGHT.deep | light through the lake's ice left at the deepest point | 0.4 | 0.1 |
| Frostbite | IceCave.js LIGHT.fall | metres of depth it falls over | 16 | 11 |
| Frostbite | IceCave.js LIGHT.hole | light in at the hole | 0.55 | 0.8 |
| Frostbite | IceCave.js LIGHT.floor | sky's indirect light kept where none reaches | 0.2 | 0.05 |
| Frostbite | IceCave.js LIGHT.tint | colour of the ice's glow | [1,1,1] | [0.3, 0.64, 1.0] |
| Frostbite | IceCave.js LIGHT.gain | strength of the glow | 1 | 1.25 |
| Frostbite | IceCave.js LIGHT.thru | colour of sun and sky light come through the ice (white where all gets in) | [1,1,1] | [0.34, 0.66, 1.0] |
| Frostbite | IceCave.js shader | sun's beam in the cave | x (sky share) | x squared |
| Frostbite | IceCave.js LIGHT.spec | the sky mirrored in the cave's glossy ice | 1 | 0.3 |
Not changed: roadSpill anywhere (see 5), any sky preset, Leviathan.js, Stalwart.js, Rapids/Monsoon, the avalanche, the bonfire.
Cost: setShade changes two uniforms' worth of light levels when its value changes; the cave's shader gains a few multiplies.
Draws at the same cameras before/after: Wake 8850 m 220/221, Frostbite tube 1560 m 171/160, cave 480 m 439/436 (noise).

## 3. Stills (issues/reports/n4-tunnels-stills/), before -> after, numbers mean / sd / sat / road pixel
- wake-8850-before/after: 0.357/0.222/0.44, road 29/41/72 -> 0.318/0.256/0.58 (final build), road 0/25/50. Rings and pads the bright things, road deep navy.
- wake-9040-exit-before/after (looking at the far mouth): 0.325/0.222/0.47 -> 0.221/0.193/0.73; the exit glows rose.
- Wake 8700: 0.289/0.206/0.50 -> 0.215/0.195/0.70. Wake 9000: 0.317/0.217/0.47 -> 0.213/0.184/0.74. Open floe 4400 m unchanged (0.37).
- Driven through at 80 m/s (chase): the shade comes in by 8721 m and is gone by 9187 m; headlamps stayed off (the meter read
  0.12-0.18, above the 0.085 switch, because the clear ice is bright).
- frost-tube-1560-before/after: 0.373/0.147/0.57, road 42/89/130 -> 0.328/0.262/0.71, road 0/41/78. Also 1530/1600/1640 after:
  sd 0.235/0.221/0.227 (before 0.158/0.142/0.131). The aurora and the green and magenta rings now read.
- frost-cave-480-before/after (deepest): 0.393/0.147/0.56 -> 0.202/0.144/0.94: a blue ice cave, the lit lake ice overhead the
  brightest thing, the floor dark between. frost-cave-600-before/after: 0.541/0.165/0.39 -> 0.392/0.197/0.72.
  Other cave points after (before): 250 m 0.30 (0.45); 400 m 0.26 (0.43); 560 m 0.21 (0.43); 640/720 m (the cut, open sky) unchanged.
- Rapids survey stills: rapids-veil-2100.jpg, rapids-mangrove-3260.jpg, rapids-sluice-130.jpg.

## 4. Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick wake frostbite rapids`: all clear (run after the last change).
- prettier --check on the three files: clean. No pow/normalize/sqrt/division added to any shader.
- Only Wake.js, Frostbite.js, IceCave.js differ from base; IceCave is imported by Frostbite only; Wake.js by Wake only.
- NOT VERIFIED: Firefox; motion beyond one driven pass through the Blue Room; the cave driven (free camera only); his eyes;
  Low/Medium quality; the avalanche (not touched).

## 5. Below the bar or open, not mine to change (one line each)
- Ice cave ~600 m along the route: a soft near-white patch on the left wall beside the road (front faces with a high baked sky share; not fog, not the outside shell); looks like light from a side opening. Its builder should look.
- Ice cave ~600 m: a hard-edged dark rectangle at the far end of the tunnel (seen in both before and after), reads artificial.
- Ice cave: pale crack lines of the lake's ice look on every wall (iceLook s1/s2); fewer read now, still busy in the lit parts.
- Wake, Blue Room: the walls (clear ice, unlit, opacity 0.34 over the sky) stay a muted blue-grey; bluer/clearer is that one opacity and his call (wake.md).
- Wake, Blue Room: with the fill across the road ([.., 0.028]) also at 0 the road went 14 % near-black and lost its surface (tried, not kept): the tube has no light that falls on the road (rings do not throw light). A real throw of the rings' light on the road would be the honest way to let that fill go.
- Frostbite avalanche: under its shade the fill across the road lifts the road 0/28/47 -> 3/35/54 (setShade 0.1/0.45 emulated, no whiteout air). Proposal only (avalanche is his): Frostbite `look.roadSpill: [0.06, 0]`.
- Rapids: nothing covered; if the coordinator meant another place on Rapids by "tunnels", it is not in the layout.

## 6. Text for the circuit docs (ready to paste)
wake.md (replace "The fill on a pipe's road is 0.03 here" and add under THE BLUE ROOM):
- THE BLUE ROOM IS DARK INSIDE THE BERG (16 December, helper n4; his eyes not yet). The rind shades the tube from the sun, but the
  sky's light (the environment's, which no shadow stops) lit it as brightly as the open floe. While the eye is in the tube the
  scene's own light is turned down (`Wake.js _blueDark`, `BLUE_DARK` = [sun 0.1, sky 0.3] at full depth, over the first and last
  48 m; `Graphics.setShade`, as the avalanche does on Frostbite; put back by setting [1, 1]). The clear ice (unlit) keeps its
  glow; the rings, the pads and the kerbs are the bright things; the road is deep navy. The pipe road's fill is 0 here
  (`look.pipeFill`, 0.03 before). The road's own fill (`roadSpill`, the default [0.06, 0.028]) stays: at 0 the road went black.
  Seen on his card: 8850 m mean 0.36 -> 0.32, saturation 0.44 -> 0.58; road 29/41/72 -> 0/25/50. Headlamps stay off in the tube
  (the meter reads 0.12-0.18). Not seen in Firefox.
frostbite.md:
- THE AURORA TUBE'S ROAD (16 December, helper n4; his eyes not yet): `look.pipeFill` 0 (it was the default 0.09, which made the
  tube's road a flat pale steel blue brighter than the open road beside it). The tube stands in the open twilight: its road now
  takes the sky's light as the road outside does. 1560 m: spread 0.15 -> 0.26, saturation 0.57 -> 0.71.
- THE ICE CAVE'S LIGHT (16 December, helper n4; his eyes not yet): one table, `LIGHT` at the top of IceCave.js, old values in
  brackets. Light falls away fast with depth under the lake's ice (to 10 % at the bottom over 11 m), more falls in at the hole,
  a twentieth (not a fifth) of the sky's indirect light is kept where none reaches, light come through ice is blue, the sun's
  beam falls as the square of the share that gets in, the sky mirrored in the ice is cut to 0.3, and the ice glows deep blue.
  480 m (the bottom): mean 0.39 -> 0.20, saturation 0.56 -> 0.94. No draws added.
- PROPOSAL (assistant's, not done): `look.roadSpill: [0.06, 0]` would take the fill across the road out under the avalanche's roof (+7 levels on the road there). The avalanche is his call.
rapids.md:
- No tunnel, pipe, cave or covered stretch on this lap (checked 16 December for the dark-places review): nothing changed. The Log
  Flume is a half-pipe open to the sky, the Veil Wall and Mangrove Twist are in open daylight.

- 16 December, the owner on the avalanche proposal above: "the lighting in the avalanche was perfect". DROPPED: Frostbite's
  roadSpill stays as it is; do not touch the light under the avalanche.
