# b3: Glowstone Deep's crystals light the cave; the magma crabs get fire in them (Cinder Crown)

Working copy /home/claude/w-crys (base /home/claude/base-1217a/src). Build on his PC: agents/builds/w-crys.html (r=1 was the
base build, r=10 is the final one). Written as I went.

## 1. What was wrong, with the evidence (his card, Chrome, High; before = base build r=1)
- THE CRYSTALS LIT NOTHING BUT THEIR OWN ROCK. Every crystal in the cave is the kit's glow (unlit, opaque) and baked a little
  of its colour into the inner rock (`tintAt`, 0.035 x size). Nothing reached the road or the crabs: the road through the
  cave is lit only by its kerbs (`look.roadSpill`) and the sky's light through `envIntensity` 0.4 (scene.environment), so it
  read one even grey under a roof of glowing crystal (before-seat-5800.jpg, before-seat-6200.jpg).
- THE CRABS: lit only by that same sky light (the environment map is a light from every side with no shadow, so it reaches
  into the cave). Its sky side came out a dull red-brown; every other side black (before-crab-6150-lookback.jpg: from
  behind, a black shape). Tested: `receiveShadow` on the crab meshes changes nothing, so it is not the sun; it is the
  environment's light. Their own glow was a groove across the back, four vents a side, the belly disc and a 2 cm glint in
  each eye: from most angles nothing of it showed.

## 2. What changed (files: src/world/scenery/Cinder.js, src/world/Crabs.js; nothing else)
### Cinder.js (Cinder only)
- `CAVE_LIGHT` (top of the file): every crystal the cave places is also a lamp (`this.glowLights`): its own colour (the
  tint, normalised and deepened by a power of 1.3 so the light stays coloured where several mix), a strength by kind and
  size, `k` the metres to half, `reach`. Kinds: `wall` (the 420 sprays on the shell; 0.6 x size, 30 m), `side` (the
  roadside sprays; 14 x size, 30 m), `roof` (the hanging sprays and the two chandeliers; 2.45 x size, chandeliers 1.4 x,
  from low on the crystal, 45 m). 483 lamps at High. The cave's random numbers are drawn in the same order as before: its
  layout is unchanged.
- The rock: each wall crystal now lights the inner rock round it at 0.06 x size (was 0.035). Still baked into the inner
  skin's vertex colours: no cost.
- THE ROAD: `_caveRoadLight`, a skin on the cave's road (every 4 m along, 17 points across, 7264 triangles), each corner's
  light worked out once at load from every lamp within reach (distance, falloff, how squarely the road faces it) times
  `CAVE_LIGHT.road` 0.14 (what the dark road gives back), drawn ADDED to the road (additive, no depth write, no fog: fog on an
  added light would add fog colour). As Solstice's `_canyonLight`. It is in `_caveOwn`, so it is drawn only when the rest of
  the cave is (`_caveCull`). ONE DRAW, near the cave only.
- No real-time lights were added (none were needed).

### Crabs.js (shared file; only Cinder has crabs: obstacle kind `crab` is in layouts/cinder.js alone)
- THE FIRE IN IT (geometry, same five draws):
  - body glow mesh: a seam of lava light all round under the lip of the carapace (`rimSeam`, between the shell and the
    plates under it: seen from the side and below, the lip hides it from above); two grooves down the back either side of
    the heart's plate (cardiac/branchial), joining the existing groove across; the EYES are beads of ember (were dark beads
    with a glint).
  - limbs (`segment`, `spike`, `palm`): a ring of fire where each segment comes out of its knuckle, broken into cracks round
    it (`crack`: not an even band); the dactyls' and fingers' horn tips dull red toward the point; the claw's teeth and the
    fixed finger's point hot; a ring at the wrist. Marked per vertex as `aHot` (`hot()` / `hotOf()` record which vertices a
    part added). Triangles a crab: 16.2 k (was 10.8 k), counted from the built geometries on his card (body 2584, glow
    1192, segment 440 x 20, dactyl 248 x 10, palm 580 x 2); 5 crabs, posed only within 420 m: +27 k triangles in the cave,
    none elsewhere.
- `crabMaterial`: the four lit crab meshes no longer use the props' shared material but one of their own, made the same way
  (same parameters, registered for shadows, the props' surface grain through `S._grain`, its own program key). Its shader
  adds: the crystals' light on the crab (`uCrabL`, five vectors a crab) and the limbs' fire (`aHot` x the crab's heat, which
  already drives the body glow, so it flares when it rears). Which crab a copy belongs to is an instanced attribute
  `iCrab`. NO DRAW ADDED (a material per mesh, the same four meshes).
- `crabLight` (CPU, each frame, crabs within 420 m): from every world lamp that reaches the crab, two ways the light comes
  from (the luminance-weighted mean way, and the mean way of what that one does not take) and an even glow, each a smooth
  sum, then eased (dt x 5). Measured over 15 s of racing, five crabs, five fixed normals: the largest change in one frame was
  10 % of a value of 0.05 (no blinking when the light changes from one crystal to the next). The crab's lighting does not
  depend on where the camera is: it is the same from the seat, the chase cameras and the drone.
- The crab's response: light x 3.2 eased back at the bright end (x / (1 + 0.4 x); `SHEEN`, `uCrabGain`), plus a glint of
  each light on the armour (`GLINT` 0.06). The limbs' fire `LIMB_FIRE` [1.3, 0.24, 0.03] x heat; eyes [1.5, 0.32, 0.04] x
  heat (yellow-hot only when it rears). At 1 (physical) the near-black shell stayed a black shape in the fainter parts of the cave; at a flat 2.5 a
  crab under the coral crystals went candy red. A world with no `glowLights`: the crab gets no crystal light; its fire shows
  anyway.
- Motion and shape of the crabs: untouched (the rig, gait and poses are as a6 left them).

## 3. Stills (his card, Chrome, High, free camera unless said; issues/stills/b3-cinder-crystals/)
- Driver's seat at 5800 m, camera (-1157, 117.4, -1340) looking to (-1170, 116, -1220): before-seat-5800.jpg /
  after-seat-5800.jpg. The road takes a faint lavender and warm light from the hanging crystals, darker toward the walls;
  the crab ahead shows its seams and eyes.
- Seat at 6200 m, (-1150, 117.4, -1100) to (-1140, 117, -960): before-seat-6200.jpg / after-seat-6200.jpg (a crab at the
  left: glowing eyes, rim seam, joint cracks, tips).
- Close on a crab from behind and above (crab 2, offset 0, 4, 30): before-crab-6150-lookback.jpg (black shape on grey) /
  after-crab-6150-lookback.jpg (dark crimson in the coral crystals' light, the road round it lit the same colour).
- after-crab-front-close-threat.jpg: a crab facing the camera in its threat display, close: the joints' cracks of fire,
  the tips, ember eyes (hot yellow because it is rearing), the mouth and rim seams.
- after-drone-5800.jpg (camera 12 m up behind the seat): pools of violet and blue on the road under the crystals, two
  crabs. No before at this camera.
- Race view `__review.at(5800)`: before-race-5800.jpg / after-race-5800.jpg (the race had moved on: not the same moment).
- cloud-before.png: the cloud renderer's view of the cave before, for reference only.
- In motion: the crabs' light was measured over 900 frames of the race (largest change of any lit value in one frame
  10 %, of a value of 0.05: no blink); the road's light is baked and cannot move. Judged by numbers and stills, not by
  watching a strip.

## 4. Checks
- Draws: +1 (the road skin), drawn only with the rest of the cave (`_caveOwn`): picture pass 285-292 with it against
  283-285 without, same page, same camera. The crabs: still five draws for all of them.
- Cost on his card, same page, same camera in the cave, new against old switched in place three times (`prof(150)`):
  picture pass on the card 1.48-1.49 ms against 1.40-1.42 (+0.07 ms: the skin is drawn over most of the road in view); wall
  time within noise (1.91-2.18 against 2.00-2.03; another helper's game tab was live on the card, so script times are only
  rough). At load: the road skin's light is worked out once over 483 lamps (sliced with `spent()`).
- `flock /tmp/cloud.lock node tools/check.mjs quick cinder`: all clear (three times, the last on the final build).
- `node tools/lap-test.mjs cinder boost` (the crabs' tick changed): PASS, 228.5 s, nothing threw, geometries 392 -> 392,
  textures 32 -> 32, heap 188 -> 188 MB, script 0.29 ms a frame. It ran on the build before the last two changes, which
  were shader constants and colours only.
- His card: loaded ten times; final build r=10: ready, no errors from `__review.up()`, no console errors (read with
  onlyErrors), no fault box after any camera move.
- NOT VERIFIED: Firefox (the new shader: dynamic indexing of a uniform array by an int, every normalize guarded, every pow
  of a non-negative value); the owner's eyes; Low and Medium quality (fewer wall crystals there: `420 * density`; the lamps
  follow what is placed); the crabs watched in motion by eye (by numbers only); other circuits (none has crabs or
  `glowLights`).

## 5. Below the bar or not mine (one line each)
- The cave road's base grey is the sky's environment light (`envIntensity` 0.4 in Sky.js `ashfall`) reaching into a closed
  cave; it also lights the crabs' sky side. Not changed (general light was set on 16 December; the task said not to raise
  it, and lowering it in the cave is a shared-material change).
- `heatGlow(this.propMat, ...)` on the Deeps (Deeps.js 12564) is very likely never applied: heatGlow's install returns early
  when the material already has an accessor on `onBeforeCompile`, which the props' grain puts there in `begin`; and it then
  overwrites propMat's `customProgramCacheKey` with 'heat:'. Not checked on the card. Not mine (Deeps).
- The crystals' own glow is unchanged (pale tips near white). If he wants them to read hotter or more coloured as sources,
  that is the kit's `shard` colours, reviewed in rounds 13-17.
- The belly furnace disc reads as a flat bright ellipse from the side (a6's design).
- Triangles: the crabs' joint rings are 4.2 k of the 5.4 k added per crab; 5 x 16 tori could be 4 x 12 if ever needed.

## 6. Text for the docs
- docs/circuits/cinder.md, under "Changed ... not yet seen by him":
  - GLOWSTONE DEEP'S CRYSTALS LIGHT THE CAVE (17 December; his words, 16 December: "isn't that cave full of crystals that
    should be glowing? I also tend to think this means we should add some glowing parts to the crabs too"). Every crystal
    the cave places is also a lamp (`glowLights`, `CAVE_LIGHT` at the top of Cinder.js: strength by kind (wall, roadside,
    hanging), reach, the road's share). Their light is baked into the rock round them (0.06 x size, was 0.035), laid on the
    road as one added skin worked out once at load (`_caveRoadLight`: pools of each crystal's colour, darker toward the
    walls), and thrown on the crabs each frame (world/Crabs.js). No real-time light; one draw more, drawn only with the cave.
    The general fill (0.07) is unchanged. Seen on his card (Chrome, High), not by him; stills in
    `issues/stills/b3-cinder-crystals/`.
  - THE MAGMA CRABS HAVE FIRE IN THEM (same day, same words): a seam of lava light round the carapace under its lip,
    grooves of it down the back, cracks of fire round every joint of legs and claws, dull red tips to the dactyls and
    fingers, hot teeth on the claws, eyes of ember; all brighter as it rears. Lit by the crystals near it in their colours.
    Shape and motion unchanged.
- docs/shared/animals.md, magma crabs entry, add: "Since 17 December: fire in the seams, joints, tips and eyes (glow mesh,
  and `aHot` in the limbs by the crab's heat); lit by the world's `glowLights` (Cinder's crystals), two ways and an even
  glow, smooth as it walks. Its lit meshes have their own material (`crabMaterial`, the props' look and grain): still five
  draws. 16.2 k triangles a crab."
- docs/circuits/cinder.md "How it is built", THE CRABS: replace "eight legs of two bones" with "eight legs of three segments
  and two claws of four (a6)", and add: "Light: `crabLight` from the world's `glowLights` (Cinder: the cave's crystals);
  fire: `hot()` parts (`aHot`) and the glow mesh."
- Cost (cinder.md, Cost): "The cave's road light is one additive skin (7264 triangles), in `_caveOwn`: +1 draw near the cave,
  +0.07 ms on his card's picture pass seen from the seat in the cave (17 December)."
