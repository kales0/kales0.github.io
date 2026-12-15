# The road's look: surface, centre lights, boost pads, launch runways, arches, hoops, pipes

## Now

Split out of `rendering-and-shaders.md` on 15 December 2026 (that file was at its size limit once the first-pass reports were
placed); the two point at each other. Every statement was checked against `src/render/TrackMesh.js`, `RoadPaint.js` and
`RoadDetail.js` that day. Edit this in place when something changes.
This file says HOW the road and what is built on it are drawn. How a road is laid out and driven is `../04-engine.md` and
`cars-and-driving.md`; where a pipe, a runway or an open area is and what he decided for that place is in the circuit's file.
Water on the road, the ice road and lava: `water-lava-ice.md`. What the road's draws cost: `performance.md`.

### Settled by the owner

- BOOST PADS, said of all maps (`../02-owner-rules.md` Part A): "boost pads are a gamy thing and should be neon holograms not
  mechanical or inconsistent". After round 13 had rebuilt them as gratings in frames: "used to be bright but they are weirdly
  dark now", "they also read more as like holograms or something digital on the ground and was gamified and I was fine with
  that .. a raised edge .. would be a hazard to the cars". Of launch runways with steel tread plates: "the asthetic of those
  launch ramps are terrible now too, same problem". So EVERY STRIP THAT SHOVES A CAR, pad or runway, IS LIGHT ON THE ROAD AND
  NOTHING ELSE. Do not rebuild one as an object.
- NO PAINTED LANE DASHES: "did you add more dashed lines to the roads recently? I thought we had a center dash only … the
  center dots are lights, but more painted dashed lines are weird for a race track to have."
- RINGS AND ARCHES ARE BRIGHT: "they both feel brighter then current game really .. like we lost a lot of the lighting"; "I
  suspect these rings are much dimmer then they used to be ..we need to check for other rings and spots we likely dimmed too
  much"; "yup used to be much more contrast". Arches, hoops, pads and runways were put back to full strength; the rest of
  that check is open (below).
- PIPES ARE CHANGED ONE CIRCUIT AT A TIME: "can you stop editing all pipes at ocne the maps are all different we cannot be
  fucking up unrelated maps doing changes like this". Said of pipes; how far it reaches is in `../02-owner-rules.md`.
- No lane, line or guide light on frozen water, and no road forced through an open area: `../circuits/frostbite.md`,
  `../circuits/wake.md`, and `../NEXT.md` item 10 for the open areas not yet done.

### The surface (`render/RoadPaint.js`, `render/RoadDetail.js`, `TrackMesh.js`)

- THE PAINTED ROAD is three 1024 square textures (colour, roughness, bumps) to 18 m (`ROAD_TILE`): 1.75 cm a texel. Painted on
  a worker (`roadPaint`). It carries kerbs and edge lines and an EXPANSION JOINT every 6 m, on purpose: a line across the road
  in a review still is that joint. On a wider or narrower road the kerbs keep their size and the middle stretches.
- UP CLOSE IT IS STONES (`RoadDetail.js`, hooked on `roadMat`). He said: "when I am in first person driving from the nose or
  cockpit .. the road seems kinda low res .. sorta pixelated and shiney .. the close up of the road is just not as high res as
  I'd like". A 256 square texture of crushed stone in binder, a millimetre and a half to the texel, repeated every 37 cm and
  again, turned, every 1.3 m so the repeat is not seen. Within 40 m it varies the road's tone and dullness; within 10 m it
  takes over from the painted bumps. No road is smoother than 0.3, and from 14 to 70 m the painted bumps fade and that
  floor rises, so a far road gleams as a whole and never glitters (bumps smaller than a pixel under a low sun were a hard
  silver glitter down Starfall's road and up the Zero-G Tube's walls).
- THE CENTRE IS LIGHTS SET IN THE SURFACE (`_buildStuds`), in the look's centre colour scaled so its brightest channel is 2.6
  (HDR: bloom takes it). None on frozen water (`_isLake`), none where the road is over 110 m across (`halfWidth > 55`: the
  Deeps' market). Where a circuit lays a guide line (`b.guide`) they follow it in three rows; on a river the line is one
  row of buoy-coloured marker lights every 12 m.
- OPEN GROUND (15 December). A flat stretch of road more than 48 m across (`OPEN_W`, a half width) is an open area: plain
  ground, kerbed at its edges, with no lanes, drawn by `roadOpen` with the road's own asphalt and nothing painted on it
  (`RoadPaint.js` `paintRoadPlain`) at TRUE SIZE both ways, the close-up stones at true size too. A road up to 26 m across
  (`ROAD_W`) is the painted road and nothing else. Within `OPEN_REACH` of an open area along the road, the lanes fade out as the
  road widens. A wide road that leads to no open area is untouched. Measured, not declared: nothing in it names a circuit. It
  cured the Deeps' stretched market floor and Solstice's "why does the road here have squiggles?" (Lantern Parade): before, the
  whole width was squeezed into 3.1 m of texture. Looked at on his card on every circuit with wide road (stills in
  `issues/stills/d2/`); ordinary road unchanged.
  WHAT IT DRAWS IS THE CIRCUIT'S OWN ROAD SURFACE, left unpainted. Ice (`FLAG.ICE`) and river (`FLAG.RIVER`) rows are left out
  and keep their own. The owner, 15 December: "ic, there is a high likelihood future maps will have other surface types". So the
  ground of an open area is chosen by the circuit in its own file, never in shared code by the circuit's name. And: "well, if I
  define sand I may want to use sand on multiple maps". So a kind of ground is DEFINED ONCE, in shared code, as a named entry
  in a library of ground surfaces (the way props already name their surfaces in `world/Surface.js` and `render/SurfaceTex.js`:
  `s.surf('masonry')`, `'hull'`), and any number of circuits PICK it by name in their world's `look` (for example a ground name
  that `roadOpen` reads). Making sand is shared work; using sand on a circuit is one line in that circuit's file. Today's
  unpainted road surface stays the default.
- THE DECK'S SHELL (`shellPlating`): flanks and belly are drawn as plated steel (panels, seams, rivet heads) where the shell
  carries `aPan`; it fades out with distance before it can shimmer. A rail's inner face is dull painted steel.
- THE END FACES OF A JUMP LEAN BACK UNDER THE ROAD (`sp()`): a landing's shallow fascia by half a metre, a lip's deep prow by
  3.4 m at its foot, and the pale band at the top is a line of 12 to 14 cm over dark hull. Square to the driver, with half a
  metre of cream, a landing threw the car's own lamp straight back at night: a white-hot slab across the road ahead (first
  seen at Starfall, 3000 m). A landing is the end of a deck: a thin nosing, a shallow fascia with a line of light and
  landing lamps, a threshold bar, trussed edge girders, a soffit. A lip is seen only from behind the jump.
- A flume's outside is a made trough, plated (round 13; in the code, not looked at since).

### The road's own light: `SPILL` and `PIPE` (`roadSpill` in `TrackMesh.js`)

- WHAT IT IS: light ADDED to the road where the road is dark, never a multiplier. `want = 0.06 x spill + 0.028` (`SPILL`:
  the rail crowns' light thrown across the road, strongest at the kerbs, and a fill across), plus, inside a closed pipe,
  `PIPE`'s level in the glass's colour (`aPipe` on the road: 0 outside, 1 where the pipe is shut). The road's light is topped
  up TO that level and no further, and each pixel gives back its own share, so stones, wear and lines keep their contrast.
  (As first written it multiplied the road's colour: Solstice's pale road at nightfall came out near white.)
- AS THEY ARE NOW, PER CIRCUIT: `SPILL` is [0.06, 0.028] on every circuit, untouched since round 13. `PIPE`'s level is 0.03
  on Solstice and Wake and 0.09 on every other circuit (Dreadnought's Borehole, Starfall's Zero-G Tube and the rest), set
  each frame in `TrackMesh.update` by a test on the circuit's id.
- WHY: `PIPE` was put in for Wake's Blue Room (the road there was a black strip in a bright tube) and applied to every pipe.
  In Solstice's Barrel it made the road a pale blue-grey: "the road is much lighter oddly", "could that tunnel just feel
  darker", "so you have no explaination why that 1 road got crazy bright". It went to 0.03 for every pipe, he objected to all
  pipes being edited at once, and only the two circuits he had looked at kept 0.03.
- THESE TWO ARE THE GENERAL FILL ON ROADS, which his night rule speaks against ("a general ambient brightness is lazy and
  terrible game design"). They are where a night re-review starts (`rendering-and-shaders.md`, Open). Change neither on a
  circuit he is not looking at.
- Seen on his card in the round-13 build, before the changes of 14 December: the Borehole's road mid grey with the headlamp's
  pool visible; the Blue Room's road dark blue-grey. Neither looked at since.

### Boost pads and launch runways (`PAD_FRAG`, `_buildPads`)

- ON A ROAD: whole chevron bands of the pad's colour, pulsing, the point of each chevron leading in the direction of travel,
  a line of light down each edge, the ends faded into the asphalt. `rim` and `dash` sharpen the shape inside the bands. Pad
  colours are HDR (`TRACK_LOOK.glow`: 2.6 for a pad and 3.4 for a launch runway in the brightest channel).
- A LAUNCH RUNWAY is the same light at full strength in the runway's own colour across the road's whole width. `fixture`
  (the plates, frames and lamps) is still in the file and is called by nothing (`void fixture`).
- ON WATER it is a row of jets under the surface: soft chevrons that ripple with the current, a lamp at each nozzle, no
  solid edge lines, and a dark mat of deeper water under it (`PADMAT_FRAG`). A launch runway on a river is the whole channel:
  soft chevrons in the middle only, and no mat (`addStrip(..., bare)`).
- ON THE GLASS OF A PIPE it is the same bright light as on a road, with no plate under it: "the boost on the ceiling seems
  dark still". (A dark plate was tried under it and was itself what read as a sheet hanging across the pipe.)
- HOLOGRAMS MAY BE IMPROVED, an invitation and not a task: "feel free to improve these holograms ... maybe those arrows could
  be crisper or look better somehow, I have no idea .. I am open to ideas". Light only, never geometry. Offered by the
  assistant, none built: crisp-edged chevrons with a bright rim and a dim fill; a fine scanline inside the fill; a faint
  second layer a few centimetres over the road; chevrons that speed up with the car. SHOW HIM STILLS before keeping any.

### Arches and hoops (`_buildGates`: `arch(i, ..., glowK, isHoop, bright)`)

- OVER OPEN ROAD a gate is a trussed steel arch on two columns outside the deck, with lamp heads under its inner chord.
  EVERY ARCH is a ring of light at its colour's full strength (launch, magnet or the circuit's base colour): its inner face
  is lit 54 cm wide and so are the two faces the driver sees (`bright`, which `place` passes as `!isHoop`). It was one 14 cm
  line at 0.42 to 0.6 of the colour, edge on to the driver.
- ROUND A PIPE it is a full hoop just outside the glass: a box-section ring in bolted segments, collars at the joints, its
  whole inner face and both seen faces lit, at full strength (it was half), alternating the magnet and launch colours.
- Each run of gates is one lit mesh and one glow mesh; static gates are merged per 4 km square (`FIX_CELL`, `performance.md`).
- NO STILL of a gate or hoop has been taken since they were brightened, and none was looked at on any circuit but Solstice.

### The glass of a pipe (`glassLook(mat, ctx, field)`, `GLASS_T`, `uGlassField`)

- EVERYWHERE: nearly clear face on, gathering reflection and colour toward the grazing angle, with a band of frost a metre
  and a half wide along the seam where it meets the road (so the road's edge still reads) and faint frost streaks between.
- SOLSTICE ONLY IS A FIELD (`track.id === 'solstice'`, a test on the circuit's id): tinted blue-green a fifth solid, soft
  energy drifting up the wall, a band of light climbing it every four or five seconds, a rim that lights at a glance. NO
  CELLS, GRID, BRICK, HEX OR TILE of any kind. His words: "could the walls be made to feel a bit more glass or forcfield
  instead of full transparent"; of a staggered lattice, "you made it feel liek brickwork with the grid"; of plain glass, "I
  said forcefield or glass, just try harder", "it should be tinted at the very least or you are not trying". Seen in a
  frozen still only (`../circuits/solstice.md`).
- NOT ON OTHER PIPES: the field was first put on every glass pipe, and in Wake's Blue Room every line of sight meets the wall
  at a glance, where the field is thickest: "weirdly super bright, from the outside it is translucent and I can see in, but
  from the inside it is solid opaque". Wake's tunnel ice is its own matter (`../circuits/wake.md`).

### How these patches survive a change of quality

`roadDetail`, `roadSpill`, `shellPlating` and `glassLook` each install themselves as an accessor on the material's
`onBeforeCompile`, add their name to `customProgramCacheKey`, and register a function in `ctx.rehooks` that puts them back
after the shadow system has been rebuilt. Without that the road's stones became whatever texture was bound after High to
Medium to High. The mechanism is in `rendering-and-shaders.md`, 'Light, shadows and exposure'.

### Not verified

- On his card, on any circuit but the one named: pads on pipe glass drawn bright (Solstice's Barrel only); hoops lit on
  three faces; arches at full strength; the pipe fill's two levels since 14 December.
- Whether the last change to `RoadDetail` brought back the glitter on Starfall at 1260 to 1920 m by day
  (`../circuits/starfall.md`).
- The wide-road squeeze was read from the code; nobody has put a still of the stretch beside it.

### Open, from the owner's words

1. THE STRETCHED TEXTURE ON WIDE ROADS (`../NEXT.md` item 5 names the Deeps' market floor; Solstice's Lantern Parade is the
   same fault and is not named there). The assistant's proposed cure, not done and not his words: fold the across coordinate
   every 3.1 m from the edge line in the fragment shader, mirrored, one fix for any road over 48 m across.
2. "we need to check for other rings and spots we likely dimmed too much": arches, hoops, pads and runways are done; kerb
   lines, lamps, signs, bloom and contrast are not (`rendering-and-shaders.md`, Open). Not in `NEXT.md`.
3. "could that tunnel just feel darker" (the Barrel): the fill is at 0.03 there and the road is darker, not yet night-dark;
   the rest belongs to the night re-review (`../circuits/solstice.md`).
4. Logged by him, not done, not in `NEXT.md`: "the dotted line on roads further away looks larger / thicken for some reason".
   His stills were of the lake's guide lights, now gone. The centre lights are lit at 2.6 (above) and bloom fattens a small
   bright thing far off: that reading is the assistant's and is not tested. If he sees it elsewhere: cap their brightness or
   size with distance.
5. The hologram invitation (above): open for as long as he leaves it open.

### The assistant's list, NOT his tasks

- `TrackMesh.js` tests the circuit's id in two places (the field on Solstice's glass, the pipe fill's level). By his rule on
  shared code these should be values declared in those circuits' own themes. Not to be changed unasked.
- The assistant promised on 14 December to tell him which shared changes reach every circuit and were not looked at on the
  others, and to put back per circuit anything he does not want. No sign he was told. The road's share of that list: pads on
  pipe glass drawn bright, hoops lit on three faces, arches at full strength.

### Stale comments in the code (reported to the coordinator; no code was changed for this file)

- `TrackMesh.js`, over `PIPE`: the constant reads 0.03 and its comment says 'one level serves both'; `update` sets the level
  per circuit every frame.
- `TrackMesh.js`, `PAD_FRAG`: a comment says a runway's edges are 'steel plates with lamps set in them now, geometry: see
  _buildPads' and that its chevrons are 'half as bright'; another, in `_buildPads`, says a pad on glass 'gets a dark plate
  under it too'. All three are overturned a few lines further on in the same file.
