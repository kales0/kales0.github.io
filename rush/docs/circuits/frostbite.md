# Frostbite Peaks (id `frostbite`; world Boreas; a DAY circuit)

## Now

Distilled on 14 December 2026 from every note about this circuit in the old log (all read, none left below). Edit this in
place when the circuit changes. The raw notes by day are in `../archive/` if a detail here needs its history.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Frostbite Peaks"; names and details have moved since, so confirm with the owner before leaning on it, then rewrite this paragraph.
- World: Boreas.
- Look: polar twilight, snow, timber, aurora.
- Signature: black ice, an avalanche chute, a summit under the northern lights.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### The lap, in order
Start line. Summit Spiral. Aurora Tube (a tube; bright inside: it reads brighter than the open start line). Blackice Bend.
Avalanche Chute (a half-pipe; the avalanche's snow runs from about 2090 m to 4428 m of the lap). Serac Sweep. Crevasse Leap.
Mirror Lake (open ice; a hole drops to a route under the ice). Glacier Loop. Chairlift Climb. Powder Rollers. Timber Slalom.

### Settled by the owner (do not undo; each is about THIS circuit unless it says otherwise)

THE AVALANCHE (`world/shows/avalanche.js`; fog and flakes in `world/ShowTools.js whiteout()`). His design, his call.
- It is the solid whiteout of the old build: a snow roof over the chute and white air you can barely see through. Round 13
  turned it into a thin front that overtook the car; he had that undone ("it used to look like this").
- Three stretches, his order: "[ my preferred style from old build ] [ transition / dissapate towards whispy from new build for a
  bit ] [THEN original dissapate point from my old build where the avalance starts to reduce and snow storm slowly lessons]".
  The slide is 2324 m long. To 1364 m: solid roof, full whiteout. By 1614 m the roof has torn into streamers (0.42 of its body)
  and the whiteout has eased to half; held to 1764 m. From 1764 m the roof thins and is gone at 2064 m.
- Whiteout strength is the old build's: white fog, +0.06 density, veil and snow at full. (It had been halved before 8 December.)
- The FOG goes with the roof (none from 2064 m). The FLAKES outlast it, lessening to the chute's end. "I feel like I am well out of
  the avalanchut a few seconds before the distance fog fades" was the fault when both lingered.
- Flakes are the original three layers. For an hour they were short fat dashes; he had the style put back and kept only the fix
  that makes flakes the same size at any render scale. He then said "the snow seems better I think". Dash numbers, if ever asked:
  streak 0.0024 / 0.004 / 0.0024, heads to 15 px, dark layer [0.5, 0.57, 0.74] at full strength.
- "the point was the avalance reduces visiblity". DO NOT LIGHT THE CHUTE: the wall lamps added in round 13 were removed for that.
- Not back, and not wanted: round 13's faster overtaking front, and the holes it cut in the snow round masts.

THE CHUTE'S WALLS AND DRESSING
- Plain ice. The painted "strata" bands were removed: "messy, squiggly, strange"; "it added nothing narritively and it made this
  section not fit with the rest of the course"; if layered ice were ever wanted "it needed much better graphics".
- No countdown or distance boards, no numerals on walls: "why would I want countdowns in that part of the road and no where
  else, they are dumb".

MIRROR LAKE
- "it is a iced over lake". One surface of frosted, cracked ice from barrier to barrier ("this texture is preferred"). No dark
  lane, no windrows, no painted lines or dashes, no guide lights. "it should not have a secondary texture trying to force road
  visibility". The boost pad on the lake stays. This is also his rule for every open area on every circuit.

ARCHES AND RINGS
- "it is fine as long as they are not floating arches, I do not like arches floating in mid air, and we overuse circles to jump
  through". The great ice arch stands on the sea ice with its feet in drifts. Add no more floating arches and no more rings to
  jump through here. Which existing ones go is his to direct; he has not said.

ICE SPIKES stand clear of the road (they had leaned over the deck). Checked from three spots, not along the whole lap.

### Open, asked for by the owner
1. PARKED by him: the avalanche should DARKEN the chute under its roof ("the avalanche darkens the tunnel").
2. PARKED by him: the whiteout must fade from the camera with no hard ring on the road ("it makes no sense for it to hard cut
   off and make a line", "make it fade"). Lead, not confirmed: the two veil shells 9 m and 18 m round the camera. First test:
   hide them and see whether the ring goes.
3. The shed roofs over the chute (the avalanche galleries, `props/chute.js`) are seen through the avalanche: "thesr roofs ruin
   the feeling of the avalanch cause you can see them through it". Not re-looked at since the old avalanche went back.
4. MAMMOTHS: "mammoths are animated like shit they are not even trying to walk ot move like animals". They break the animal
   rule. Method in `../shared/animals.md`: study footage of elephants walking frame by frame first. (`props/mammoth.js` and the
   mover code; they are movers instanced by kind, and count as moving obstacles in `tools/check-known.json`.)
5. THE CHAIRLIFT THAT ENDS AT NOTHING, near 8400 m: the lower station is a bullwheel on a mast over a platform on stilts on
   the sea ice. "chairlift to nothing, add a nice chalet that it connect to / that line terminates in". A proper chalet as the
   terminus: a station hall with the bullwheel under its roof, boarding deck, stairs down, lit windows, snow on the roof, on
   ground or a built footing, not bare stilts.
6. THE SKATERS ARE ALL HUMAN: "who do I see no aliens skating? we agreed long ago this universe is not only humans, so when you
   add people doing things it is forbidden to do humans only". Draw them from all the crowd's kinds, each in a skating pose
   (`SceneryBase.js` gliding figures; `Crowd.js skater()`; `crowdKinds`). Then check every other figure-maker for the same fault.
7. UNDER THE LAKE: "when we fall in the hole below the lake 1) it it not nearly deep enough, 2) it looks weirdly artifical down
   there, I want it to feel like we fell into a ice cave, more natural curved and angled ground, ice, and we are driving back out".
   Also his, from his answers of 14 December: the bonfire is a "below-bar leftover" to rebuild.
8. Waiting on him: does the snow read right at 200 % render scale with the original flakes?
9. Headlamps by day. The PUBLISHED game switches them on inside tubes and in the whiteout, by kind of section; he rejected the
   kind-of-section logic (`../../issues/headlamps-by-brightness.md`). LAMPS ON IN THE WHITEOUT ARE FINE BY HIM: "the headlamps
   would be hitting the snowy fog so visiblity will be bad regardless". "Do not light the chute" was about wall lamps, not the
   car's own lamps. When lamps go by measured brightness, make sure they still come on under the avalanche (white air reads
   bright to a meter; if the chute is darkened under the roof, as he has asked, that settles it).

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- `trestle`: five braces were inside out on 12 December; a new trestle came in round 13; not re-checked.
- "The Slot": an empty stretch with open sky over its jump (rounds 14 and 15).
- Centre lights on roads look fatter far off (bloom); he noticed it on the lake's old guide lights, which are gone.
- The mammoth's leg hair is partly the old pleated locks.

### How it is built (where to look)
- Scenery: `world/scenery/Frostbite.js`. Props: `world/props/chute.js` (arches, floodlight gantries, galleries, spectator decks,
  lip fences), `mammoth.js`, `climb.js` (the Chairlift Climb's deck on lattice towers), `icepalace.js` (windows are geometry: its
  ice takes no decals), `iceberg.js`, `sled.js`, `hoverstand.js`.
- Ice: `render/Ice.js iceLook()` gives the lake's look to the lake, spikes, bergs and the palace. Ice takes the sun's shadows
  (it did not before round 16).
- The lake's road surface: the ice-road shader in `render/TrackMesh.js` (`_isLake`). This is shared code that tests the kind of
  stretch; see `../02-owner-rules.md` on that before adding to it.
- Air: scene fog about 0.0013 in clear air; falling snow from the circuit's weather layers; the avalanche adds its own three
  flake layers, two veil shells round the camera, and the fog.
- Creatures and figures here: mammoths, penguins, a yeti, a wyrm, skaters, crowds on stands and sleigh stands. A helper wrote on
  13 December that the yeti and wyrm were "checked in motion"; under the animal rule, assume they fail until he passes them.
- Stands were moved so they can see the road (the sleigh stands had stood behind the half-pipe's wall).
- Frame cost notes: the frozen sea is drawn after the solid world; the aurora's noise comes from a table.

### Not verified on his card or in Firefox
The restored avalanche in motion; the three stretches' timing and feel; the flakes at 200 %; ice spikes along the whole lap.
