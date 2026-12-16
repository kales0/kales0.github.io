# Solstice Rush: START HERE (15 December 2026)

The entry point for a new chat. Then `docs/README.md` (what to read for which job, and how the documentation is kept).
A helper (subagent) reads `docs/helper-brief.md` and its task instead.

## 1. State
- PUBLISHED: `1797406675-a358` (artifact slug `bf3fb6de-87ea-483c-9ff7-207155909de4`, title "Solstice Rush"). His folder's
  `index.html` is that build. He deploys it to kaitlyncallow.com/rush/ before testing: never question which build he is on.
- His folder is the source of truth for a new chat: `C:\xampp\htdocs\kales0.github.io\rush` on "kaitlyn-pc". Stage `src/`,
  `tools/`, `package.json`, `package-lock.json`, `.prettierrc.json`, `npm install`, `node tools/build.mjs`.
- Old copies anywhere (`rush-dec9.html`, `agents/avalanche-before-round13.js`, old trees) are reference only: "just be very
  careful you don't get confused and think the old sourse is our current code".
- No `.gitignore` in `rush/`. Nothing can be deleted on his PC.
- Nothing running. Every helper of 16 December is merged and published.

## 2. How he wants the work done
`docs/02-owner-rules.md` is the full text; read it whole. The points that bite most often: short replies, bottom line first,
never mention the time of day; check in proportion to the change and check in often so he can commit; trace a fault to its
cause and measure; Firefox first when debugging a fault ("when we are debugging a issue firefox must immediately be
considered"), Chrome too for everything; do what was asked and no more; no behaviour by section kind or circuit name in
shared code; every prop from the circuit's story; animals move as animals; helpers used freely but briefed tightly
(`docs/05-working-method.md`, "Helpers").

## 3. Open work, his asks, in his order (nothing here is started without him unless he said to)
1. DEEPS LEFTOVERS: all BUILT (section 4).
2. SOLSTICE NIGHT RE-REVIEW, district by district, old and new stills, he picks the level: "a general ambient brightness is
   lazy and terrible game design". With it: "could that tunnel just feel darker" (the Barrel); "why does the road here have
   squiggles?" (Lantern Parade: BUILT, section 4); crowd in the start stands too dark; Lantern Bay's lost
   small lights; mushroom blocking a hover stand; the high planes (lead in `circuits/solstice.md`).
3. LOST LIGHT, every circuit: "I suspect these rings are much dimmer then they used to be ..we need to check for other rings and
   spots we likely dimmed too much"; arches, hoops, pads and runways are back to full strength; kerb lines, lamps, signs, bloom
   and contrast have not been compared with the old build on any circuit.
4. WAKE: serpent, whale and moon BUILT (section 4); detail back in the clear tunnel ice is the assistant's own debt, not his ask.
5. FROSTBITE: all BUILT (section 4).
6. EVERY OPEN AREA, every circuit: no road forced down the middle. Questions for him per place in section 5.
7. "Below-bar leftovers" (his answer on what goes first): Cinder's show skull and brazier stand, Frostbite's bonfire, Starfall's
   lattice at distance, Deeps' `cliffhall` and `clifftower` (d5).
8. Land "weirdly geometric with very visible triangles", every circuit: step one done (`docs/circuits/rapids.md`).
9. ANIMALS: "honestly like 90% of the animals fail that ruel today you have basically not even tried to do them properly". The
   inventory is in `docs/shared/animals.md`; method: reference video, frame by frame.
10. Smaller things of his still open: "the dotted line on roads further away looks larger / thicken for some reason"; "stuff in
    the distance is flickering bad in current builds and did less so in much older builds" (cures in, three never seen on his
    card, he has not said it is gone); "anything below high is a blurry mess" (two causes cured, Medium and Low never compared
    beyond that); "do a code cleanup and optimization pass once ALL other tasks are done" (10 December).
11. His invitation, not a task: "feel free to improve these holograms ... maybe those arrows could be crisper or look better
    somehow, I have no idea .. I am open to ideas" (four ideas offered, none shown).

## 4. Built 16 December, waiting on his eyes (helpers' stills on his card; not Firefox, not seen in motion by him)
- No stars through a planet's or moon's dark side (Solstice's ringed planet; `shared/sky-clouds-weather.md`); Maelor without a
  dark line round its limb; Starfall's star dust and Dreadnought's sparks kept off the planet, over a road crossing it kept.
- Deeps: steam mains, canvas awnings, no poles in the road (`circuits/deeps.md` 5-7).
- Wake: the serpent one curve with a travelling wave; the whale swims; clouds in front of the moon (`circuits/wake.md` 2-4).
- Frostbite: mammoths walk on four legs; skaters of every kind; the chute's gallery roofs REMOVED (his ask) and the avalanche
  as it was; the floodlight gantries and stands moved to the chute's end (HIS CALL: back along the chute?); chalets at both chairlift ends
  (`circuits/frostbite.md` 1-4); an ice cave under the lake (5).
- Starfall: the astronauts and spacers are six of the crowd's kinds (`issues/reports/f3-spacers.md`).
- Found, not his ask: after a forced context loss on the Deeps the picture stays dark (speed lines only) on his card, in the
  build before today's too (d6-mains report).

## 4b. Built 15 December, waiting on his eyes (seen on his card in Chrome as stills only: not in Firefox, not in motion)
- Day headlamps switch on measured brightness of the picture, nothing by section or circuit (`docs/shared/cars-and-driving.md`).
  The Deeps reads dark nearly everywhere, so its lamps are on almost all lap.
- Avalanche: the ring was two shells round the camera, now gone; snow thickens by distance, the chute darkens under the roof,
  the lamp's beam shows in the snow (`docs/circuits/frostbite.md`).
- Wake: the Stalwart's bow rebuilt smooth with real thickness (`docs/circuits/wake.md`).
- Deeps: the volcano solid (it was seen through because its rock faced inward); the Firefall one body of lava over a rounded
  lip; the rugs woven cloth lit by the street; the cliff halls and towers in the town's basalt (`docs/circuits/deeps.md`).
- Open ground on every circuit: a road over 48 m across is plain asphalt at true size, lanes fading on the way in (cures the
  market's stretched floor and Solstice's Lantern Parade squiggles; `docs/shared/road-pads-pipes.md`).
- Cinder's temple fire burns in its top bowl (it burned inside the roof). Shared code no longer tests a circuit's name
  anywhere: gun launches, pipe fill and pipe glass are declared in each circuit's own file. The code's comments made true.
- THE GARAGE, REBUILT (his ask of 15 December; seen ONLY in cloud stills, software rendering, so far). A hangar bay of its own with the race not drawn behind it; car on a lit pedestal; the chosen car's home world
  through the viewport, the station swinging between worlds; car cards framed by brackets, round paint chips
  (`docs/shared/ui-hud-audio.md`, GARAGE). To see on his card, Chrome AND Firefox: all four cars and the swing, drag, keys and
  pad, the three tiers, bloom strength on his card (software shows none of the card's own look), frame rate at 2560 × 1440
  and 200 % render scale. He is on a second PC (kaitlyn-laptop, same folder path, the folder a git checkout with Windows line
  endings): localhost works there now (it served another server's 404 until XAMPP was started). ONE TAB at a time there (battery).
- Exhaust: the flame's base fixed on the pipe's mouth (it drifted off it as the flame stretched); garage and menu flames steady;
  every car's flame shorter (about 1.4 m) and hot from the mouth (`docs/shared/rendering-and-shaders.md`). Seen on his card.
- Also never seen on his card: corner shading kept 9 to 18 m from the camera; point effects scaled with render scale; cockpit
  shaders built at load; the headlamp light ahead of the nose.

## 5. Waiting on him
- Firefox crash in the free camera: the "Last session was cut off" line on the menu after the next crash, and about:crashes.
- Whether the snow reads right at 200 %. Whether the title sound burst is gone in Firefox. The two-step font load on a cold
  load. Whether the lava's sounds are believable. The HUD in a race since the trim.
- His verdict on work remade after he last spoke: Cinder's pyramids, crater, eruptions and rock (13 December); Starfall's
  freighter stills (13 December); the Deeps' falls, market fronts and cliff town (helpers' rounds 12 to 17).
- QUESTIONS to put to him: guide studs in open areas he has not named (Cinder's cave, Starfall's Freight Deck, Dreadnought's Gun
  Deck, Solstice's Lantern Parade, Rapids' Floating Market); should the ferry parked on Starfall's road (`x_shuttle`, the white
  ferry he replaced) be his freighter; does "we overuse circles to jump through" reach Starfall's and Dreadnought's rings; do
  Dreadnought's guns boom now; Solstice's story still says golden hour while it plays at nightfall (and its menu picture);
  are the W-lists in the round 17 review his tasks or the reviewers'; should the game carry its fonts inside the file instead
  of loading them from Google Fonts; the turning car on a single race's results (offered, unanswered).
- A promise of the assistant's not yet kept: tell him which shared changes of 14 December reach every circuit and were not
  looked at elsewhere (glow's polygon offset, land shading and its guard, no per-level pixel cap, bright pads on pipe glass,
  hoops lit on three faces, arches at full strength).

## 6. Working method
`docs/05-working-method.md`: build, check, look on his card, publish, commit, helpers. Check-in = bring `docs/` and this file up
to date, publish, then commit `index.html`, changed `src/` files and changed docs to his folder.
