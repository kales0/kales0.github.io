# e3: the clouds seem to curve around the moon (helper report)

Working copy /home/claude/w-moon (base-1216 at start). Changed: src/render/Clouds.js, src/render/Sky.js only.
Build on his PC: agents\builds\w-moon.html (final source). Tab used: 535457750, rested on idle.html.

## 1. Cause (measured, three parts)
Probe: /home/claude/w-moon-scratch/moonprobe.mjs patches the live display shader so the clouds' clock is frozen and the
planet and the planet cut can be switched off separately; camera 120 m over the start, looking along uPlanet.
- B, THE MAIN ONE (not in the lead): Clouds.js cut the deck's cover on purpose across the planet ("rifts", cover x 0.05,
  fading out between 1.0 and 1.6 planet radii). With the moon switched OFF the deck still shows a hole the exact shape of the
  disc (Wake T=300) and a full ring of clear sky round it (the Deeps T=2400/7200). Seen on his card in the live build:
  stills/e3-moon/wake_before_T300_fov30.jpg, deeps_before_T2400_fov25.jpg. Headless: m_bw.png (rows: as built / moon
  off / cut off / both off), m_dc.png.
- A (the lead): the deck was laid first and the moon mixed over it with weight edge*vis, lit side = surf*1.15 + 0.3*sky,
  where "sky" already held the cloud. Algebra: the light of a cloud of opacity a over the lit face kept only (0.3 + 0.7a)
  of itself, so thin cloud thinned where it crossed the moon. The dark side was NOT a hole (skyHere held the cloud; it only
  removed stars).
- C (found while looking): clouds() returns colour and opacity both thinned by the far-cloud haze, so a low moon (the Deeps,
  25 deg up) shone through every distant bank as if in front of it.

## 2. Changes
- Clouds.js clouds(): the rift ring replaced by a BROAD, RAGGED CLEAR PATCH: reach S = 3 x angular radius + 0.2 rad
  (Wake 30 deg, Solstice 38 deg), outline bent by slow broad noise (uCN .ab at lod 5, drifting with time, up to 0.42 S),
  cover x (1 - 0.75 x (1 - smoothstep(0.25, 1.05, |q|))) x smoothstep(0, 0.3, cos). Banks thin as they drift in; no edge
  follows the limb. The texture look only within 1.5 S of the planet (half the sky never pays it).
- Clouds.js: clouds() also sets a global `clHide` = the deck's opacity WITHOUT the far haze (skyline fade kept).
- Sky.js DISPLAY_FRAG: stars, aurora, planet, rings, halo and sun disc are drawn first on the sky behind the deck (vis = the
  bake's own alpha), and the deck is laid over all of it: col = col*(1-a) + cl.rgb + plDelta*(a - clHide), plDelta being
  what the planet/rings changed. With no deck (a = clHide = 0) the result is identical to before: moon look, ring look,
  Maelor's limb and the alpha written for space skies unchanged. The sun's glow stays after the deck as it was.
- No draws, no triangles added. Shader: no pow, no new normalize/division of anything that can be zero (S >= 0.2).

## 3. Stills (on his card, Chrome, frozen cloud clock, same camera before/after)
/home/claude/solstice-rush/issues/stills/e3-moon/: sheet_before_after.png (left before, right after: Wake fov 30,
Wake fov 70, the Deeps fov 25, Solstice fov 60, Frostbite fov 30), plus each still alone, wake_after_T900_fov30.jpg and
sol_after_T5400_fov60.jpg. Wake: no hole, the bank's edge its own. The Deeps: the dark ring gone, the moon sits behind the
bank, glowing through it where it is thin (clHide 0.5-0.8 there, measured with a threshold view). Solstice: planet and rings
unchanged. Frostbite (`aurora`, clouds: 0): unchanged; its moon is a thin crescent beside the sun, barely seen either way.

## 4. Checks
- `node tools/check.mjs quick wake frostbite deeps solstice`: all clear. Also `quick starfall dreadnought`: all clear.
- tools/cloud-cover.mjs (hazed opacity), disc clear min / mean, before -> after: dusk 79/96 -> 93/99; emberdusk 53/90 ->
  34/87; midnightsun 59/90 -> 86/99. With the opacity the moon now really hides behind (clHide, scratch copy of the tool):
  dusk 93/99, emberdusk 31/86, midnightsun 86/99. The owner's floor (30 % uncovered) holds; Wake and Solstice are now
  seldom crossed by thick cloud (their patch also clears the sky round them, so it does not read as a moon kept clear).
- NOT verified: Firefox; motion (clouds drifting through the patch, judged only from stills at several clock values);
  his eyes. The Deeps moon through thin cloud is bright (HDR + bloom); physically right, his call if too strong.

## 5. Below the bar, not mine
- Wake: specks (scene particles, not sky stars: they stay with the sky mesh hidden) show over the moon's dark side; the
  skyMask that keeps star dust off a planet is only for space skies.

## 6. For docs/shared/sky-clouds-weather.md (ready to paste)
- THE DECK IS IN FRONT OF EVERYTHING ELSE UP THERE (16 December, "am I crazy or does it look liek the clouds are physically
  wrapping around the moon?"). The display shader draws stars, aurora, planet or moon, rings and sun disc on the sky behind
  the deck, then lays the deck over them; what the planet adds is hidden by `clHide` (the deck's opacity without the far
  haze, set by clouds() in Clouds.js), so a far bank hides a low moon as a near one does. Near the planet the weather is
  thinner in a broad, ragged clear patch (about 3 radii + 0.2 rad, outline bent by slow noise and drifting), not a cut
  round the disc: the old rifts, gone by 1.6 radii, made a moon-shaped hole in every bank. Disc clear (clHide) min/mean:
  dusk 93/99, emberdusk 31/86, midnightsun 86/99.
