# Cinder

## Now

This section is the truth for this circuit. Rewrite it in place whenever the circuit is worked on (rule in `docs/README.md`).
It was written on 14 December from that day's work and the owner's list; the notes below it have NOT yet been distilled into it.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Cinder Crown"; names and details have moved since, so confirm with the owner before leaning on it, then rewrite this paragraph.
- World: Pyre.
- Look: ash sky, cool grey basalt, vivid lava.
- Signature: the rim of a live volcano, a dark cave of glowing geodes and lava falls.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### Open, asked for by the owner
- Nothing recorded on 14 December.

### Changed on 14 December
- Shader guards against black pixels in its air.

Never change unasked: the vents in the road; the lava lake's pattern.

## Notes from the old log that mention this circuit, oldest first

Sorted here by a script from the dated log. A later note overrides an earlier one. Fold each into "Now" and delete it from here when this circuit is next worked on.

### 2026-12-08 · 4h · Worker threads (8 December 2026)

- **`node tools/prepare-cost.mjs <circuit>`** says where a circuit's preparation time goes and lists every single build step over 5 ms. A step cannot be interrupted, so each long one is a dropped frame. Jade Rapids: longest step was 370 ms, now 114 ms; long steps added up to 1,030 ms, now 513. Cinder Crown: 327 → 102 ms.

- **Still on the main thread, longest first** (the list to work down before turning `WARM_WHEN_IDLE` back on): `skyLife` (114 ms on Jade Rapids), `scatter` / `declash` (102 ms on Cinder Crown), the scenery constructor (45 to 90 ms), `_land` (68 ms), the Veil's cliff and pool (63 and 40 ms), `shores` (44 ms).


### 2026-12-08 · 4i · Preparing circuits behind the menu, without holding it up (8 December 2026, later)

- **Measure, do not guess:** `node tools/warm-cost.mjs [q] [limit]` prepares all the other circuits as the menu does and lists every step over the limit, by what it was doing. From 370 ms for the longest single step to 31 ms; the list over 12 ms is now: laying a road out (31), Wake's `_sea` (29) and `_stalwart` (27), the Veil (19), Cinder's `skyLife` (19), Rapids' `_weir` (16: its `flush` lofts inside a closure, so it cannot yield as written), shores (14), scatter (13).


### 2026-12-09 · 4o · Obsidian Deeps rebuilt from nothing (9 December 2026, the long session)

| Where | Roads | Which is best |
|---|---|---|
| The Trident (1.9 km) | **The Gorge** (the circuit: bows left over the Cinder Steps, comes round on to the Cauldron and jumps it, 170 m) · **The Cut** (right: all but straight, down on to the lake and across it on a causeway under both the others; 14 m wide, no rails on the lake; 145 m shorter) · **The High Road** (left: outside everything, 40 m up, over the Gorge road on a span and a 190 m leap across the lake; 210 m longer, a strip on every straight) | The Cut by about 1.6 s; the High Road about 0.8 s slower unless every strip is taken |
| The Bazaar (0.56 km) | five streets between four terraces (walls), and **The Rooftops**: a ramp standing in the road up on to the left-centre terrace, 8.6 m wide, no rails, three strips, a drop off the end | The Rooftops by about 1 s |
| The Braids (2.7 km) | Broken Span's ramp is 42 m wide; in the air the circuit narrows to 14 m and a car outside it is on **The Whorl** (left: lands sooner and 9 m higher, once round a rock stack climbing, back over all three landings, then straight over the top of the Sidewinder) or **The Undertow** (right: lands later and 9 m lower, a wide bow out to the right, then straight under the Sidewinder twice; 13 m wide) while the circuit itself is **The Sidewinder** (four big bends, 100 m either side of its line) | The Undertow by about 2 s; the Whorl about 3 s slower unboosted, with five strips |


### 2026-12-09 · 4r · Lava is one substance; the Great Wheel; the market's cost (9 December 2026, last pass)

**Lava has its own module: `src/render/Lava.js`** (nothing of lava is left in Water.js; the LAKE is still `render/Ground.js`, shared with Cinder Crown, and is the one lava in the game not drawn by `lavaBody`).

- `lavaBody(p, open, seed, out heat)` (GLSL, shared): plates of crust with fire in the cracks, a finer web where the skin is thin, `open` = how far the skin is pulled apart. Its own baked texture (`lavaTex`: r plates, g finer plates, b and a smooth fields; cells, tiling).

- `lavaFlowMaterial` (on rock): opaque, `uv` = (metres across, metres along), `fq` = (0 margin … 1 middle, seed); dark rind and a seam of fire at the margins; more open the steeper the rock. It creeps at ONE speed (`V0`, 2.6 m/s): the version before sheared the pattern (faster in the middle) and that grows without limit.

- `lavaFallMaterial` (in the air): THE SAME BODY. `uv.y` is metres it has come; the first `roll` metres lie on the rock. From the lip it gathers speed (the plates are fixed in "metres of flow", so they are drawn out by v/v0), `open` rises, and it parts into ropes metres across, each dark at its edges. OPAQUE, discarded where there is none (it was a transparent sheet of hair-thin streaks before, which is why it read as a different thing). `uReach` as before. `uGain` now SHUTS IT OFF (ropes thin and part) rather than fading its brightness: the pour at the Elbow uses it so.


### 2026-12-10 · 4u · The last third reshaped; eruptions; a lake that moves; geode masonry; high flag lines (10 December 2026)

**The lake moves** (render/Ground.js, LAVA_FRAG; shared with Cinder Crown): within 900 m of the eye, two trains of swell that the plates ride, streams of melt turning over between them, crests that split the crust, and bubbles opening into rings.

**Geode masonry and basalt** (scenery): `geodecrown` (a split geode with its crystal standing out, tinted one of Cinder Crown's five), `geodeeye` (a cut geode set in a wall), the Deeps' own `gantry` (basalt piers crowned with crystal). Narrows.js gives a borrowing circuit two hooks: `this.wash` (the cliff town's wall tints: `BASALT` here) and `_houseExtra(prop, w, s, rng)` (the Deeps puts a crown on every cliff roof and an eye in house and hall fronts). The market's roofs get crowns too. The Narrows circuit itself is unchanged (fingerprint same).


### 2026-12-10 · 4v · The Cinderback; a continuous roll through the Coils; smoke on the lake; the mesa filled (10 December 2026)

**The Wyrm is gone; THE CINDERBACK** (feature `The Cinderback`, was "The Wyrm's Reach"; scenery `_titan` → `this.titan`; show `st.ti`; props `tortshell`, `tortleg`, `torthead`, `tortjaw`, `tortneck`, `titanegg`):

- What he said of it, in order: "what about a demonic lava turtle"; "it better look big and intimidating, and lavay, spikey, very detailed and animated beautifully"; of the first, which stood on legs 45 m long: "you cannot just give a turtle legs 10x longer than usual this needs to be a turtle .. normal head length and tail lengths .. I want it big, just proper proportions"; "its underside looks weirdly flat .. turtle undersides have texture and more shell"; "that turtle needs more details .. no paper thin flat edges .. the open mouth .. ensure the turtle has depth"; "have lava erupting all around the turtle too"; "a clutch of glowing lavay turtle eggs near it .. very big turtle very big eggs"; "when it roars could it cause a brief chromatic blur distortion like it is shaking reality"; of the road: "careful the cracks in the road don't look too deep and like something the car could actually crash into, the surface needs to break up but stay drivable .. but also lava and smoke coming up the cracks".

- THE RULE IT IS BUILT BY: nothing of it is a sheet. Every plate is a bevelled block (`plate()`), every spike a faceted cone (`spike()`, `facet()`), every opening has something behind it, and it has a body between its two shells.

- `tortshell` (shell 92 × 119 m at `SZ` 1.35; everything of it and its rock goes by `SZ`): a dome of fire under 66 six-sided scutes set out BY ARC LENGTH round each ring (by angle they bunched at the ends of the ellipse and left panels of bare fire down its sides), each a slab, a smaller slab, a pyramid and a spike; a crater; 24 marginal blocks round the rim with a spike on each and fire between, arching up over the neck; a ceiling under the dome; a body of hide with a collar where each limb comes out; the PLASTRON, twelve scutes in six pairs as a turtle's are, each a bevelled block with a second step and a stud, fire in the seams; and the bridge each side. Its rim is drawn 14 over its origin.

- `tortleg`: 17 m sole to hip, drawn a fifth of the shell through (the show scales it 0.72 across). Foot, five toes, five claws, shin and thigh with fire in the fold of the knee, four rings of scales, knee spikes, a spur. `torthead`: skull, snout, hooked upper beak, a cutting edge and teeth each side, a ribbed roof to its mouth that is dark at the front and white hot at the gullet, eyes with a slit under brows, cheeks, nostrils, crest, six horns. `tortjaw` (its own prop so that it can open): a jaw five metres deep, hooked, with edges and teeth, a trough with its tongue in it, a throat pouch, chin spikes. `tortneck`: one joint of hide in folds with scales; six make its neck and five its tail.

- THE MATERIAL: `beast` (SceneryBase LIFE): `ember` plus red light from below on every face that looks down, and never quite black. `ember` is hottest LOW IN THE OBJECT, so the head, jaw and joints are drawn 10, 10 and 8 over their origins and the show allows for it; the studs under the plastron and its feet are meant to be red hot.

- WHERE: on ITS ROCK, 66 m off the kerb on whichever side is open, turned half to the road. `mound()` (he said of the first, a smooth low dome: "needs more cracks and lava and more craggy .. lava is pouring out in all directions along the surface of the rock, but in natural flowing lines so you can see the rock still"): an island of the canyon's rock in the land's colours, flat enough on top to stand on, a ragged outline, flanks in crags and ledges, every facet flat. Seventeen RIVULETS of the one lava (`lavaFlowMaterial`) rise on its top, wander, widen and go down into the lake; the rock within six metres of each is red hot (a `heat` attribute on its own copy of the land's material); cracks of fire run off them. Everything laid on it is placed with `on(a, rr)`, which answers with the very facet the mesh has there. `this.mounds[].h(x, z)` is what `_hAt` and the float check ask. The canyon is opened 110 m each side there. No flag lines are strung within 260 m of it (`_highlines`).

- ITS NEST: seven eggs 9–15 m tall on a rock of their own right beside the road 110 m on. `titanegg`: an egg of fire under eighty plates of shell that no longer meet, some gone near the top.

- THE SHOW (`P.eta(W.u)`), as he asked for it: "rise up, shake, roar .. and the whole time there is lava explosions all over, intensity goes up during the roar". It LIES on its plastron, head down in front, until a car is 8.5 s off; then STANDS eight units higher (a turtle's stance: `belly` is the height of its rim); from 6.5 s to 4 it SHAKES ITSELF as a wet dog does (`shake`, `W.shk`: the shell thrown side to side twice a second, head and tail after it, lava flung off its back in sheets to one side and then the other, stones, splashes where it lands); the lake erupts round its rock the whole time, and four times as much and bigger from the roar until the car is by (`W.fury`); it roars again, less, as the car goes under its head; its neck comes out from between its shells under the arch, level then up, and carries its head to the road's edge; it looks at the car with some weight (`W.look`); it pants (`W.gape`); at 2.6 s it rears and ROARS (a boom with `roar`) and breathes fire over the road; it stamps one leg after another (a `quake` boom, a bang, stone, a splash at the shore) and the shell rolls off the foot in the air; its tail wags; a swelling goes down its neck as it breathes; the crater erupts; the lake erupts all round its rock twice a second; lava runs off its rim as it rises.

- THE ROAR (Game.js `b.roar`, render/PostFX.js `uRoar`/`uRoarAt`, audio `roar()`): for most of a second rings go out through the picture from where its head is on the screen, everything is pushed along them and back, and the colours come apart along them (five taps). Heard and felt from 900 m: a `big` boom was only heard within 260 m, and at racing speed the car is 320 m off when it roars, so until now the roar had not been sounding.

- THE ROAD (`titan.cracks`, `titan.vents`, `titan.kerbs`): hairline cracks, jagged, forking: a dark line where the surface has parted, a pale lip along one side of it, a thread of fire in the wider ones that is bright in places and out in others. Two sheets ON the surface: nothing a wheel can feel. Out of the bright places come spits of lava a metre high and wisps of smoke that stay under a driver's eyes (1.06 m); where a crack runs out under the kerb, a column of smoke. A `quake` boom shakes the camera and the pad and does nothing to any car. (The first cracks were set out by road sample, two metres apart, and came out as staircases: they are set out by distance now.)

- `tools/titan-shot.mjs <e> "x,y,z:tx,ty,tz" …`: stills of it from a free camera, held in the pose it has with a car `e` seconds off (`globalThis.__titan`), in its own frame. The free camera of `free-shot` cannot show it: the show follows the race.

- A shadowed name cost a build here: inside the creature's block the path array was called `P`, which is also the show's view of the race.

- CHECKED on the build that was published: float check clean (18 508 things); full audit only the market's entries, which are by design; sim-test 11/11; race-test two races, nobody lost; `check quick` all 8 circuits; the other seven circuits' fingerprints unchanged, deeps saved. Stills from the driver's seat and from `titan-shot` in every pose. NOT checked: nothing has been seen in motion or heard (the shake, the roar's sound and its distortion are judged from stills and from the code); frame cost at the Cinderback was not measured (it is about 20 000 triangles and 12 draws).

- Published as `1796938180-c9ad`.


### 2026-12-10 · 4w · The start line rebuilt; the Cinderback's roar (10 December 2026)

- The helpers these and the Cinderback are made with (`facet`, `plate`, `spike`, `aim`, `column`, `crystal`, `bowl`) are at the top of `deepsProps`.

- A grey frame seen in stills at the start and by the Cinderback was chased as smoke and is not: it is the white flash of the player's own boost pad or launch (`uFlash`), which the stills tools' camera inherits.


### 2026-12-10 · 4x · The skull on the mesa removed (10 December 2026)

He sent a still of it and said: "this weird head on the side of the road we cannot even clearly see while driving, get rid of it". It was the Old One's skull (the Cinderback's head prop, at 1.6) lying beside the road where the ribs end after the Updraft. Gone; the eleven pairs of ribs over the road stay.


### 2026-12-10 · 4y · Ten things from an afternoon of his playing it (10 December 2026)

1. **"turtle should be reacting to cars not my free movement camera when in free roam"**. In a race the Cinderback minds the player's car, as before (so whoever is driving gets the whole of it). With the free camera up it minds EVERY car in the race: whichever will reach it soonest, then the next (`S.watchCars`, set by Game.js; shows/deeps.js "WHAT IT MINDS"). Its head follows that car (`W.tg`), never the camera. Its ground-shakes are now made AT it, not at the camera, so a watcher a kilometre off is not shaken.

- A thing the tests caught: the two new strips on the Gorge road were first one right, one left. sim-test's left-lane car took the left one, left the Cinder Steps too fast and went off the outside of the bend after them. They are right and middle now.


### 2026-12-11 · 4z · A second round from his playing it (11 December 2026)

13. **"please review and optimize the code especially look at the work we did on the turtle"**. In the Cinderback's show: its four legs are one instanced mesh (two draws, not eight; it is 10 draws in all now); the four functions that place it (`W.at`, `W.L`, `W.bez`, `W.joint`) are made once at setup, not as closures every frame; LYING STILL it is not posed again at all (`W.placed`), which is all but fifteen seconds of a lap; what comes up out of the cracks in the road is only made with the camera within 650 m. The spotlights' loop in the land's and the props' shaders runs over as many lights as are lit (`uSpotN`), which is none for most of the lap, not always six. `eruption()` is held to five a second and nothing under a twentieth of full volume.


### 2026-12-11 · 4aa · The lava's sounds (11 December 2026)

- Every burst in `shows/deeps.js` pushes `{erupt: size}` (spouts, `blast()`, `erupt()`, the Cinderback's); every rock that lands in lava pushes `{splash: size}`; `erupt()` also schedules the fountain's own fall-back (`st.backs`, after `2v/g`) as a splash.

- MEASURED (SwiftShader, default volumes): driving alone -18.8 dB RMS (Narrows). One eruption at full volume: -13 dB alone (was level with the bed and inaudible in it); at 0.5: -16.5; at 0.2: -24.7. Splash at full: -14.5. On Deeps the lava alone sits at -14 to -19 dB second by second after the Coils and -13 to -23 at the Blowhole: about the engine's level, with the near ones over it. Asked for / played in 12 s: after the Coils 54/54 eruptions and 29/29 splashes; the Blowhole 36/36 and 28/28; the Cinderback 39/45 and 136/153 with a cap of 72, and 41/42 and 143/144 with the cap at 96 as published (the splashes left out are the faint ones in a crowd, by design).


### 2026-12-11 · 4ab · The lava's sounds again: nothing with a pitch (10 December 2026)

- MEASURED. Takes: no bad samples; the eruption is 30-40 % under 100 Hz in the first quarter second, then a quarter to a half over 2 kHz as the fire takes over; the impact stays two thirds under 100 Hz. One eruption at full: -10 dB alone (driving alone -16 to -19); one impact at full: about -9. On the grid, 14 s: 8 heard, 79 to 122 m, volumes 0.03 to 0.25. Asked for / played in 12 s: after the Coils 12/12 and 10/10; the Blowhole 19/19 and 3/3; the Cinderback 20/20 and 40/41 (the one left out was at 0.04). Most sounding at once: 24.


### 2026-12-11 · 4ac · No vents on the ground; no sound cut short (11 December 2026)

1. **"why are there vents behind the stands when I said I wanted lava erupting from.. the lava, the stands are on ground"**. The six spatter cones behind the start's stands (4w) and the show that set them off are gone (`startVents` is no more). Every other eruption was read through: each is out of the lake (gated on `land.heightAt < 0.4` and not near the road), the Blowhole's own, the Cauldron's, or the Cinderback's crater. From the grid nothing of the lava is heard now (`lava-heard deeps 0 16`: 0).

- MEASURED: asked for / played in 12 s, the Cinderback 32/32 and 45/45, after the Coils 7/7 and 4/4; no errors.


### 2026-12-11 · 4ad · A long round from his playing it (11 December 2026)

11. **The Cinderback** ("too uniform as 1 texture .. add some more solid bits .. it would improve contrast and eye visibility at a distance"; then, of a first go that was cold for most of every spike: "it feels like you fully replaced the texture I liked"). Its texture is as it was everywhere but: the last quarter of each spike (`tipped`), its brows and the sockets round its eyes, one scute boss in four, one marginal in four, a few plates on its skull: COLD GLASS (`SOL`), which `beast` knows by how blue it is and leaves the fire out of. Its eyes are a quarter bigger. Scute slabs are of four stones (two glasses, an ash, a rust), all cracked and alight.
    - **Debris of the shake** ("too much and it obscures seeing him .. less particles, but more varied sizes and some much larger"): a quarter as many; four in five spatter, one in six a gob of 3 to 6 m, one in twenty-five a slab of 8 to 14 that goes slower.
    - **Roars** ("may roar too rapidly when many cars go by"): a pair, then none for 45 s.
    - **Its neck** ("the texture .. feels like it is rapidly spinning as he moves his head"): a joint's up was the world's up crossed with its length, which swings round as it nears upright. It is the body's own right squared against the joint now: it bends, it does not roll.
    - **Going back to rest** ("he faces his head through his neck awkwardly"): with nothing coming it looks where its neck points; and it never looks back along its neck.


### 2026-12-11 · 4ae · The same day, from the build of 4ad (11 December 2026)

15. **Later the same day** (all in the build below):
    - The entrance lights moved to the road between the sign and the first buildings (140 and 120 m before the market), as he meant: "much closer to the entry sign .. in the gap between it and the buildings".
    - The surface ("houses on the surface .. no crystal / geode details .. market stalls placed at random on surface feels odd"): every `adobe` has a `geodecrown` on the open part of its roof (set in `_settle`); the sixty stalls strewn one by one are seven huddles of three or four round a lamp; fewer lamps on sticks.
    - The Cinderback's brows ("look kinda silly .. a bit more angry"): thin slabs of cold glass set aslant, low at the inner corner of the eye, a point behind the outer one.
    - Its roar ("slow down .. a bit more deeper"): half as long again (5.25 s), voice and rattle at 0.74 of their pitch, throat a fifth lower.
    - Rail stubs where the Braids merge ("an artifact of the railing"): `TrackMesh` only stands a handover rail where a neighbouring row is shut on that side.
    - A hall and a house in each other ("overlapping structures here clipped into each other"): `_seatHouse` remembers every house seated and the next must clear them.
    - Rugs: the test that kept them off the ramps was first written with `roadNear`, which answered yes everywhere in the market (no rugs at all in one intermediate build, never published); it is done in the market's own measure now (along, across). 332.


### 2026-12-11 · 4ai · The driving tests drive the whole game; the shop in the road; the Cinderback's eyes (11 December 2026)

3. **The Cinderback's eyes** ("the turtle's eyes are clipping through the top of his eyebrows"). The eye was a ball 3.3 m across whose top stood a quarter of a metre above the top of the slab over it (more at the inner corner, where the brow comes down). It is lower and flatter (2.9 across, 1.9 high, its middle 0.45 lower): under the slab at the middle, inside it at the inner corner, open at the outer corner where the brow lifts. Its slit goes with it.

- CHECKED on this build: **lap-test on all eight circuits: 60 races, nothing threw, every race finished, every side road taken** (Deeps 10, Frostbite 8, the other six 7 each). sim-test deeps 11/11 (the Rooftops with the shop standing before its ramp: took it, no respawn); race-test deeps: nobody lost in four races; `check quick` all 8 clear; float check on the Deeps: the twenty-four shop signs only (meant to hover); fingerprints: the other seven the same, the Deeps changed (the shop) and saved; `tdz` none in the open. Stills: the shop from above, from the approach and from both sides; the Cinderback's face from the front and from above at rest (brows dark, no eye showing over them).

- FOR A PERSON TO JUDGE (lap-test says where a car was lost; these are races among seven rivals with a driver that does not look where the others are, on circuits not touched today, and none of them is a fault of the game): Cinder, after The Cutback (sample 3654, 87 s) and after Leap of Faith (sample 1648, 37 s); Dreadnought, the second lap at sample 3310 (185 s), twice; Starfall, weaving, sample 4471 (222 s). The node race-test loses the car once in four on Dreadnought too, and never on Cinder driving the middle.

- NOT CHECKED: the eyes and the shop in motion or from a car at speed; bury-audit and full-audit were not run again (one building added, of the kind already there).

- Tools: `lap-test` waits for the page however long it takes (a load timed out once here with the float check running beside it).

- Published as `1797012985-a436` (build name `tpw6x0`).


### 2026-12-11 · 4aj · A review of every circuit, begun (11 December 2026)

- **Props** (15 rebuilt; the list of the rest is in REVIEW.md part 4): Solstice's `cypress`, `tree`, `bush`, `house`, `stall`, `container`, `lamp` (`world/Props.js`); Cinder's `spire`, `fumarole`, `geyser`, `obelisk`, `lavafall`; Frostbite's `lantern`, `bonfire`. Each keeps its size and its foot. New `lamppile` under Solstice's harbour lamps.

- **Far versions**: a prop may say `lod: true` (a far version even in a kit that has none: Solstice's seven) or `far: (solid) => …` (a hand-made one: Cinder's `spire`, `fumarole`, `geyser`); a prop with a hand-made one is cut into squares from 12 000 triangles a batch (`Scatter`), where others need 60 000.

- **WHAT A PROP MAY COST.** The first versions of Cinder's three took its frame from 2.08 M to 2.99 M triangles. They are open tiers and blocks now, not rocks (an icosahedron rock is 80 triangles; an open seven-sided tier is 14), and the frame is 2.23 M. Before rebuilding a prop there are hundreds of: count × triangles, against the table in REVIEW.md part 1, and `frame-cost high <track>` before and after.

- **The Cinder embers**: `chartree`'s glow is blocks, not balls.

- CHECKED: `check quick` on Solstice, Cinder, Frostbite: clear. The rebuilt props drawn by themselves and looked at. `device-shot` at all four sizes after the changes: nothing off the glass or out of reach. Frame cost before and after on the three circuits (REVIEW.md).


### 2026-12-12 · 4an. Fourth sitting: all eight circuits' props, motion, fighting faces (12 December)

- **Faces fighting**: `Geo._settle` (run when any prop is built): faces of different parts in one plane (or less than a
  centimetre apart) over the same ground facing the same way are found, and the later part is grown 1.4–3 cm past the
  earlier on that side (alternating steps where a flight of them overlap). A prop made one unit tall/long is measured as
  stretched sixty times along that axis (opt out: `s._settled = true`). What gives light is drawn a hair nearer
  (`polygonOffset` on the glow material). `tools/zfight.mjs` measures what is left: nothing lit/lit over 0.3 m² that can
  be seen except Cinder's gantry basket (5 m², to look at), Deeps tanker/foundry/clifftower (mostly lit/glow).


### 2026-12-12 · 4ap. Far versions are the near ones' shapes (12 December)

- Open: Cinder gantry basket faces (5 m²); weakest far pairs: Solstice tree and bush crowns, Rapids kapok rims and mossrock.


### 2026-12-12 · 4as. Part 6 on every circuit: positions, motion, and the props that were still weak (12 December)

- **Deeps**: `cliffhouse` rebuilt (battered walls, buttresses, stepped parapets, terrace, gallery, lanterns), merlons and
  pilasters on hall and tower, shop signs 6000 → 3000 triangles each, spike plants and the Cinderback's eggs spaced.

- **Cinder / Frostbite**: gantry, banner, spire, cliffwall, `columns` (drums, breaks), igloo cut to its dome, icepier, ice
  arch drifts, garland lamps; the LIFT's grip no longer passes through the sheaves, bull wheel rim, sheave liners closed;
  `_apart`/`_keepOff` take strewn things out of buildings and each other.

- Judged intended: magma crabs in the road (obstacles); Wake's breach meshes under the ice before they breach; Cinder's
  dragon skull 17 % under ground as it rises; spout meshes overlapping; Cinderback's jaw (4ar notes).


### 2026-12-12 · 4au. Round 7 merged on six circuits; the owner softens "not earth" (12 December)

- **Cinder / Frostbite** (review/progress-r7-cinder-frostbite.md): Cinder pier in six pieces (only the shaft stretched);
  the lift: cable sags, the grip tilts with it, the car hangs from the grip's pin and is a new pod; penguin; x_vent;
  geysers, fumaroles, chalets and bonfires taken out from under road; pines out of the lift's swath; prototypes deleted
  (peak, mammoth/mamhead, bridgehead, vertebra).


### 2026-12-12 · 4aw. Cinder and Frostbite round 8 (12 December, late)

(review/progress-r8-cinder-frostbite.md) Grandstands at road level on podiums built up from the ground, crowd facing the
race (Cinder's were 3–14 m below the deck, Frostbite's 3 m): `anvilbase/band/foot/stair`, `lodgebase/stair`; banners
in the gaps between stands. Cinder: each crane stands at a furnace with its hook over the ladle car (6), the smelter runs
iron down a trough to a ladle on a rail car, the forge has a hammer, quench tank and coal gantry. Frostbite: three pines
(`pine`, `pine_b`, `pine_c`) with sagging boughs and trunks; `sledtrestle` and `slabpillar` split into stretched
and unstretched parts; garlands hook onto lamp masts instead of floating lamps; the lift's top station at road level,
a tower added where a cabin met the snow; an ice column under a hanging arch foot. Frame cost: cinder 1746k/461,
frostbite 1408k/512 draws (was 485: the next helper is to bring the draws back).


### 2026-12-13 · 4az. CHECKPOINT: rounds 8/9 of the last three helpers merged; everything verified on a quiet machine (13 December)

- **Cinder / Frostbite round 9** (review/progress-r9-cinder-frostbite.md): Cinder `fumarole` (a crater on a spatter
  rampart, sulphur crusts, a lit throat), the forge's doorways are openings onto lit bays with hearths, anvils and sliding
  doors, its furnace mouth a recess with tuyeres; stands' sightlines cleared; stairs stand on the ground along their own
  run. Frostbite: `drift` (wind-carved crescent with a cornice), `iceberg` (tabular, banded, waterline notch), `yeti`
  (fur, hands, feet, eyes) and `wyrm` (segmented body, legs, frill, scalloped wings), both checked in motion; the sleigh
  stands could not see the road (they stood beside the half-pipe's curled wall: 0 of 13 samples seen): moved, now 13 of 13;
  `liftstation` at each end of the lift (decks at car-floor height, canopy, booth, a stair tower); the ten gondolas are
  three instanced meshes; draw calls 512 → 481.


### 2026-12-13 · 4bb. The sea moves; the whirlpool is a funnel; nightfall on Solstice; shader exhaust (13 December)

- **THE FOAM ROUND THINGS IN WATER** (`SceneryBase._contactFoam` `ring()`): the strip was pushed out along the line
  from the thing's middle, so along a long hull it lay against her side and thinned to a hair toward bow and stern. It
  goes out SQUARE TO THE OUTLINE now (each segment's normal, turned away from the middle; mean at shared points, mitred).
  One routine for everything in water on every circuit. LAVA: its shore's crust and glow (`_shores`) already use the
  shore line's own normals; nothing stands in lava near any road (Cinder: 52 spires and 18 far cones, none within 200 m).


### 2026-12-13 · 4bd. Cinder: the pyramids, the crater's falls, its air, the planet's rock (13 December)

The owner, of Cinder (Grand Prix 1, map 3): "geometric smoke like this is unacceptable and far below our quality
expectations but also I always interpreted these as kinda like.. weird lava pyramids .. and expected detailed advanced lava
space pyramids .. let's do something more interesting with these .. and the volcano in the center.. what is with these
terrible glowing rectangles representing lava when we worked so hard on good lava effects and lava systems for the lava map
.. I am fine with the wispy lava bits on the ground but should we use some of the ground texture we made for the other map
too, it is the same planet?" Then, of the first remakings (he sees the stills I take): "why do you have it resting on the
surface with obvious rectangles there .. why are all the flows so.. uniform"; "we have lava waterfalls solved on the other
map, these are clearly flowing down"; "they looked like thin barely noticeable trickles.. we will be driving fast ..
wider, bigger, more surface area .. better be spectacular and visible"; then "better, add a smoky mist to the lava
surface as well, and some rising smoke.. we did a smoky mist in the other map .. I also want rising embers, some jumping
lava explosions (you can copy those from the other map too including their sounds)".

- **THE PYRAMIDS** (`Cinder.js` prop `farcone`, the name kept): the eighteen far cones are stepped pyramids: six
  battered tiers with a cornice each, two ramps up each face with the stair of fire between them, lesser ribs, a spine
  up each corner, bands of light in alternate tiers, a crucible at the top with four horns holding a capstone and a jet
  of fire between pool and stone. `lod: false`. Each stands square to the circuit. THE STAIRS OF FIRE are not in the
  model: `_horizon` lays one mesh of lava on all of them (`LavaRun.js lavaStrip`, `lavaFlowMaterial`, its pattern
  enlarged 5.5 × the pyramid's scale so its plates read at 5–9 km). They do NOT smoke (soft smoke at that range is a
  string of dots).

- **THE CRATER'S AIR**: `mistMaterial` (new option `disc: [x, z, r]`: one lake's smoke, lying where the lake is and
  thinning at its edge) in three sheets over the lake; soft smoke from the rivers' feet and off the lake; embers rising
  everywhere on it. `this.lakeR`: how far the lake reaches before the wall comes out of it.

- **THE ROCK** (`Cinder` constructor `landSurf = null`, `begin`): `heatGlow(terrainMat, { grain: true, far: 60 })`, the
  Deeps' jointed basalt, red hot at the sea of fire and lit by it; the cave's material too. The veins stay.

- `LavaRun.js` (new, main's): `lavaRun` (a flow lying on ground: written first, not used now), `lavaStrip`,
  `lavaCascade`, `joinRuns`.

- Checks: check quick clear on cinder and deeps; `lap-test cinder boost` PASS (0.21 ms a frame, nothing thrown or
  leaked); the pyramid clean in zfight and inside-out; bury and clash audits show only what they showed before. Start
  line, High: 477 draws (was 463), 1809k triangles (was 1780k, +1.6 %): over the limit set for this circuit; the next
  saving found there should be taken.

- Published as `1797148986-f35f`.

- **AFTER HE PLAYED `f35f`** (his words): "whats with this smooth field of yellow?", "these lava lines here just look
  terrible" (by the Hellmouth), "why do you have random rock lines above each lava flow? with a big gap between the lava
  and the rocks .. they look super unnatural". Causes and what was done (`Cinder._caldera`):
  - A river that began a few metres outside the rim's crest walked down the OUTSIDE of the mountain: 400 m of fall
    lying over open ground and the rib tunnel, its pool of light on a plain. Now a step always takes a fall nearer the
    middle; a fall must begin where the wall drops away inward, reach the lake, and keep 11 m off any road below the
    rim; one that fails is tried ±0.12, ±0.24, ±0.36 rad round the wall before it is given up (`stats.falls`,
    `stats.fallsDropped` say which). All thirteen stand; two moved.
  - The rows of boulders over each fall (my "brow of a fissure") are gone. A fall's head is narrow and sunk 4 m into
    the rock for its first five rows, widening and rising out of it: a rounded tongue welling from the wall.
  - Rows are spaced four metres down the FALL (the wall is 76 degrees: 220 m in 53; a step of 4 m across was 16 down).

- Checks: check quick clear, `lap-test cinder boost` PASS (0.25 ms), start line High 474 draws / 1798k (+1 %).

- Published as `1797150229-5420`.


### 2026-12-13 · 4be. Reviewing on the owner's GPU (13 December)

- MEASURED: Cinder restarted and ready in about 2 s; a still about a second (it was 15–20 s in the cloud under load);
  6.06 ms a frame at the Caldera Ring on High = his 165 Hz, vsync-limited, so real cost is below that.


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

- Cinder: crater falls keep sharp tops; smoke reads as haze more than columns from the seat; sea repeat still visible at
  1.5-3 km; needle's obelisk plain; `x_vent` at the road edge s 9097 (Extras.js).


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

- EXTRAS (world/Extras.js): x_pier/x_pierhead/x_pierfoot rebuilt as real bridge piers (lifts, hammerhead with bearings, feet by
  ground: rock, ice, sea); gantry legs and feet as lattice; fume over Cinder's vents (the vents are hazards placed in the road
  by the layout: left there).

- DEEPS: fissure, crystals grown as spars, geodecrown, vine, cliffhall underside, overhang cracks; sled rebuilt
  (props/sled.js); heat mains, cableways and lamp lines on the walls of the empty stretches (props/wallworks.js); soft light
  shafts; wall falls built as Cinder's; monolith, whirligig, apse, hangrock, rockarch, wallwear; gliders as sailplanes
  (props/glider.js: these were the "orange squares"); street render panels with relief.

- CINDER: crater fall heads with brows; stretched vein stripes on steep rock faded (53-68 degrees); smoke columns with form;
  eruptions as fanning jets every 0.6-1.7 s; Cinder Wall falls spout and arc clear of the deck; cave falls down the cave wall;
  geyser rebuilt; crystals grown, warm palette; THE PYRAMIDS now stand 1.2-5.4 km out at their own proportions (they were 4-9
  km out and squashed to a third) with MACHINERY: a levitating capstone in counter-turning rings, a soft shaft and a 3.2 km
  beam, orbiting shards, craft lights, halos, gyres; pilgrims' way, Charwood furnaces, a gate into Forgegate (`_waymarks`).

MEASURED ON THE OWNER'S CARD (High, start line, every helper tab resting; ms a frame by hand; 165 Hz needs 6.06):
solstice 4.72 (published 4.61), deeps 4.08, cinder 4.00 (published 3.80), starfall 3.30, rapids 3.14 (gorge 4.56),
frostbite 2.82, wake 2.68, dreadnought 2.29. `up()` errs empty on all eight.
OVER THE 2 % RULE, KNOWINGLY: solstice +6 % triangles / +2.4 % time (the mesa's finer grid, res 84 now; the north-face skin);
cinder +7 % triangles / +6 % calls / +5 % time (pyramids nearer, their machinery 3 draws, `waymarks` 8 batches: cheapest
savings are in the Cinder helper's last log entry).

- CINDER: skull and ribs, x_crab/x_head/x_stalag, fumarole, lavapool, cave-mouth mound, discs at s 9000, crater mist bank,
  phoenix wings; the crab that crosses the cave road is rigged in world/Crabs.js; Cinder Wall falls small from the seat.

- THE OWNER'S CALL, untouched: the ringed planet at Solstice's nightfall; the car's cockpit nose; speed lines and motion blur;
  the boost flash (flashFx 0.22); Deeps shaft walls (heatGlow), lava lake pattern and the glow beside s 1980-2460; the town
  street's width (layout); Cinder's vents in the road (layout).


### 2026-12-13 · 4bi. ROUND 15 (13 December, night): FEWER DRAWS, the rest of the far flicker, round 14's leftovers and a review of it. Built on 4bh.

- Looked at by the coordinator only as one drone sheet a circuit against the published game (all eight: same pictures) and
  Cinder's cave from the seat (walls a shade lighter with the new crags): NOT the seat on six circuits, not nightfall, not
  Medium / Low with the draws changes (`up()` only at High on the merged build).


### 2026-12-14 · 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

- Cinder's start reads 0.12 ms over round 15 on the card (script lower): the soft flames by the gate, or the noise. Not
  separated.

- Cinder: crane / banner / obelisk decals; the cave seen through a mouth from afar; flames at nightfall. Solstice: a diagonal
  crease is left on the plateau's south end. Extras' coarse `roadAbove` check may hide piers on other circuits.
  `Geo._settle` thickens lattice members. Game.js: the player's `shadowProxy` is an empty draw in the seat view. A shared
  `softFlames` hook in SceneryBase instead of one line a scenery. The road's near chunks, pads, rail lights and headlamp
  beams are the draws left.


### 2026-12-14 · 4bk. ROUND 17 (13 December, late; 14 December UTC): what a "card-bound" frame really is, fewer draws and state changes, fire that obeys depth, a review of round 16 and each circuit's weakest things. Built on 4bj. Published `1797222637-7b95` (over `1797215209-03a4`).

- the ground drawn after the solid world (`noGroundLate`; Frostbite's frozen sea 0.24-0.39 → under 0.05 ms, Cinder's lava
  sea the same);

- THE DASH: `dashSkip` ON (redrawn and uploaded only when what it shows changes; identical; saves only when the figures
  hold still). `dashSoft` OFF, THE OWNER'S TO JUDGE: the dash drawn in main memory saves ~0.45 ms of picture time at
  Cinder's start but the figures' anti-aliased edges differ by up to 2 of 255 (the cockpit is his).

- THE SHOWS' FIRE IS SOFT FIRE (Frostbite's bonfires, Deeps' gate torches, the fire hoops, Cinder's ziggurat / smelter
  tops, `x_vent`): on Cinder inside the one flame draw, elsewhere one draw while a flame is in view; sparks stay particles;
  `__showFire = false` before loading = the old puffs.

- FLAME SPOTS ARE SCOPED: `flameSpots` was keyed by prop NAME for the whole game (Cinder's 'gantry' and 'brazier' against
  other circuits' props of those names). A call made while a circuit loads is held for that circuit's own next
  `softFlames(scenery)`; a call at a file's top level (whalers.js) stays global by name; `{ global: true }` = the old way.
  Checked: Cinder, then Wake loaded in the same page: Wake has its 16 flames, none on its gantry.

- The flames themselves cost 0.095 → 0.038 ms at Cinder's start (values computed once a ray).

- PIERS (world/Extras.js `through()`): the coarse check refused piers where no road passes: Solstice +5, Cinder +6.
  `Solstice._landingPiers` is a no-op now. Deeps' 23 places are HELD BACK (+2.6 % triangles at its start): the owner's call.


### 2026-12-14 · (no heading)

### Checkpoint: everything sized in pixels follows the render scale (14 Dec)
Owner: "ok so it was a resolution scale issue? ... if you patched the scale issue would that not have been enough ?", then "I was at 200%". So at 200 % every flake was half as big each way, ON TOP of the hairline streaks; both mattered for him. And the same was true of every other effect drawn as points, on every circuit, since super sampling and the render scale slider went in this morning (my change): sparks (`render/Particles.js`), fireflies/motes (`SceneryBase.js`), Solstice's two point systems, Cinder's air, ships' lights, Veil Mountain's.
DONE: `core/Px.js` exports `PX = { value }`, set to the picture's scale in `Graphics._applyScale` (1 at 100 %, 2 at 200 %, follows dynamic resolution). Those seven shaders multiply their point size by it (`uPxK`); the weather shader's `uPx` is the same object (it was height/1300 for an hour: replaced). At 100 % nothing changes on any screen. Already right and not touched: the puffs at `SceneryBase.js` ~3172 (sized from the picture's height), `Water.js` stamps (not on screen).
CHECKED: `check quick` all 8 circuits clear; in the page, render scale 1 / 2 / 0.5 gives PX 1 / 2 / 0.5 on the weather and the sparks, no shader errors. NOT LOOKED AT by eye at 200 %.
LEAD, not checked: he may have been at 200 % for other things he reported today after the options change (small lights, thin detail). Anything "smaller / emptier / dimmer" reported at 200 % before this build should be re-looked at first.
