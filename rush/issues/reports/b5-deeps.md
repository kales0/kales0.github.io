# b5: Obsidian Deeps: the moon through cloud, and the Cinderback from every angle (helper report)

Working copy /home/claude/w-deeps2 (base /home/claude/base-1217a/src). Tab on his Chrome: 535457931 (parked on idle.html).
Builds on his PC: agents\builds\w-deeps2.html (r=7 was the last looked at; the final source differs from it by one comment)
and agents\builds\w-deeps2-base.html (the base, for the before stills). Review harness (measures only, changes nothing):
agents\builds\b5-harness.js, copy in issues/stills/b5-cinderback/b5-harness.js.

Files changed: src/render/Sky.js and src/render/World.js (SHARED: gated, no change on any other circuit),
src/world/scenery/Deeps.js (one line, WORLD.look), src/world/shows/deeps.js (two lines), src/world/cinderback-rig.js.

## 1. The moon through cloud: SHIPPED, the Deeps only

### What was wrong (measured on his card, the same load, uniform switched off and on)
Cloud over the moon only hid it (the disc drawn at 1 - clHide). The cloud near and over it took none of its light: a thin
bank across the disc read as cellophane over a sticker (the bands sharp, the limb hard), a thick one as a pale ghost disc
with a hard rim, and thin cloud beside the limb was no brighter than any other cloud.

### Reference
WMO Cloud Atlas (corona) and HyperPhysics (corona): thin cloud of small droplets puts a bright aureole round the moon, whitest
inside and reddish-brown at its rim, a few degrees across, which changes as different clouds pass. From the physics: droplets
throw most of what they scatter forward; through thicker cloud the light is scattered many times and the moon becomes a dull
broad brightening (the "watery moon"), and clear sky has no glow at all.

### What changed
- render/Sky.js, display shader, after the deck is laid: a moon's light in the cloud in front of it. From the cloud this ray
  goes through (the deck's clHide, and the bake's own thin cirrus veil, 1 - baked.a): optical depth tau; of what the cloud
  scatters, a forward share (0.6 e^-0.35 tau) is spread over the disc and out past the limb as a disc blurred by a lobe 2 to 6
  degrees wide (half strength at the limb, so the limb softens), the rest broad and faint; scaled by the moon's phase and
  leaning to its lit side; browner at the aureole's rim; hazed as the deck is. Nothing where there is no cloud. The disc's
  own hiding (e3's work) and the clear patch round the moon (his) are untouched.
- Gated: uniform `uMoonGlow`, 0 unless a world asks. `Sky.setMoonGlow(k)`; World.js `_fill()` (called on load and on adopt)
  sets it from the world's `look.moonGlow` (undefined -> 0). Deeps.js WORLD.look `moonGlow: 2`. No circuit name anywhere.
  Every other sky: the added branch is skipped, the picture is the same.
- Strength: 1 is the light the drawn face can give (energy kept); at 1 it was there but barely seen, because the moon is drawn
  no brighter than the sunlit dusk cloud beside it. 2 chosen by eye on his card (3 made the disc a white blob).
- Cost: no draws, no textures, no loops; a few dozen ALU on sky pixels near cloud. Shader guards: log of max(.., 0.02), acos
  of a clamped value, one sqrt(max(.., 1e-8)) division, no pow.

### Stills (his card, Chrome, cloud clock frozen, same camera, fov 40) issues/stills/b5-moon/
- T2400-before.png / T2400-after.png: thin bank across the disc: before a sharp disc under the cloud; after the disc blurred
  and glowing through, the cloud round the limb lit.
- T7200-before.png / T7200-after-k2-firstcut.png: thick bank: before a ghost disc with a hard rim; after a soft bright patch.
  (Taken with the first cut of the same shader at strength 2, before the cirrus was counted; the deck part is unchanged.)
- T900-before.png / T900-after.png: bank edge over the limb, cirrus round it: small change (a faint aureole in the cirrus).
- strip-T7000..T7180-after.png: a bank crossing (60 s of cloud clock a frame): disc, then watery patch, then the moon coming
  out through thin cloud. The glow is a pure function of the cloud at each pixel, so it cannot pop as cloud passes.

### Not verified
Firefox; his eyes on the strength; motion in real time (cloud clock stepped); 200 % render scale.

## 2. The Cinderback from every angle

### How it was looked at
On his card, with the show driven by a harness (car pinned on the road at 80 m/s through `watchCars`, e run from 13 to -12
and back to 25 at real time), and each frame the vertices of every part (shell underside 570, feet soles 310, forearms 400,
neck/tail/upper-arm joints, head 200, jaw 120) tested against the rock's own height function (`rock.h`, the very facet of its
mesh), plus each leg's reach, each joint's roll rate and each part's per-frame jump. Cameras: the score-screen film crew
(orbit, long lens trackside, three-quarter follow, CameraRig `cine`) and the menu's attract shots, above, behind, the far
side of the lake, close up.

### What was wrong (BEFORE, base source, measured)
1. FEET NOT ON THE ROCK. Feet were put at one height (the rock's top, W.yI). Where the feet stand the rock falls away towards
   its rim (3 m in the last fifth) and is broken by crags: planted soles stood 1 to 2.6 m over the rock (foreleg-right-e4.3-
   before.jpg: sole 2.0 m up), with the wide forearm column (it is 19 units across, nearly the pad's width) showing under them.
2. HEAD IN THE ROCK, LYING. The lower jaw 12.9 m into the rock (61 of 120 sampled jaw vertices), the head 3.8 m: the head is
   cut at the eyes (lying-head-side-before.jpg). (An audit of 12 December called this its chin in the lake; it is on the rock
   top, 54 m in front of the shell, not in the lake.)
3. TAIL IN THE ROCK: 7.2 m as the front rises first (e 8), 3.5 m lying.
4. CLAWS IN THE ROCK in stamps and steps: 5.6 m (the toe limit assumed a toe of 12.5; the claws reach 19.6 from the wrist).
5. Found nothing wrong with: reach (0.975 at most), joint roll (at most 1.2 rad/s, the neck in the shake; upper arms do not
   spin), texture (movers' pattern is in object space, instanced parts on `beastlimb`), the 2.4 km cut (no road sample 2.3 to
   2.6 km off has a line of sight to it by ground height), the shell (0.34 m into the rock lying: it rests on its plastron).

### What changed (src/world/cinderback-rig.js; shows/deeps.js gives the rig the rock: `W.rock`)
- `onRock()`: the rock is felt under the pad itself, 20 places turned with the foot (it is about 40 m across) plus its three
  claw tips; the sole is put on the plane that fits them and the foot tipped to it (20 degrees at most), then raised by
  anything still coming up through it. Used when a foot is put down (start, a step's target, a stamp's target, landing) and
  each frame of a swing (a swing goes over a hump between). Planted feet keep their tilt; nothing is felt while it stands.
- Wrist along the foot's tipped up; the foot quaternion tipped to the rock.
- Toe limit from the real claw reach and the rock under the claw tips (TB.TOE 19.6, TB.TOEA).
- Reach: the feet now stand on lower ground, so reared on the rim the right foreleg would have reached 1.06 of its length
  (the foot lifted off the rock). The body is let down by what the furthest leg lacks (at most 1.34 m, in the rear; its front
  still goes up 5.5 units less that). As a real one rears only as high as its legs reach. `W.drop` exposes it.
- Chin: the head kept 16 units (+8 x gape) over the rock beneath it: lying, it rests its chin on the rock.
- Tail: each joint kept 3.4 x its thickness over the rock.
- Not changed: design, size, stance heights, homes, the show's sequence and timing, steps, stamps, rear, gape.

### AFTER (same harness, whole show both ways, final build on his card)
jaw 0.5 m (was 12.9), head clear (was 3.8), planted soles 0.3 to 1.6 m over the rock's middle point (resting on the highest
of their 23 points), reach 0.985 max (capped), claws at most 1.5 m into the rock (one claw tip, lying), tail 2.0 m (the
root joint, under the shell's rear rim, at e 8), upper arms 0 m, neck clear, shell 0.34 m (lying). No fault box, no console
errors, at any load.

### Stills issues/stills/b5-cinderback/
- lying-head-side-before.jpg / lying-head-side-after.jpg (same camera)
- foreleg-right-e4.3-before.jpg / foreleg-right-e4.3-after.jpg (same camera)
- after, the other angles: rear-front-e2.0-after.jpg, chase-longlens-trackside-e-0.3-after.jpg, chase-orbit-road-e-2.2-
  after.jpg, above-e5.0-after.jpg, behind-e2.2-after.jpg, farside-lake-e0.8-after.jpg

### Checks
- `check.mjs quick` all eight circuits: all clear (final source but for one comment), 3.6 min.
- `lap-test.mjs deeps boost`: PASS, 277.1 s, 16801 frames, script 0.65 ms a frame (worst 1.48), geometries 491 -> 491,
  textures 32 -> 32, nothing threw.
- His card: every load checked for the fault box and console errors: none.
- Cost: draws and triangles unchanged. Script: `rock.h` measured 0.8 us a call on his card; the rig calls it about 30 to 75
  times a frame while a foot swings, about 10 otherwise, only while posed (within 1.5 km or not lying still): under 0.06 ms.
  `prof` not run (two loads differ by more than this).

### NOT verified
Firefox; his eyes; real time at full frame rate (the harness ran at the card's rate with other helpers' tabs loading);
the eruption columns and fire sometimes stand in front of the cameras I used (the show's own effects, not changed).

## 3. Below the bar, not mine (one line each)
- The e3 clear patch round the moon can read as a round hole with a crisp arc in a bank (strip-T7000-after.png, left of the
  moon). His by the task; not touched.
- Lying, the forearm column's low side lies into the rock beside the pad (about 8 % of its vertices, up to 7 m): reads as
  a heavy limb resting on the ground in the stills; the column is nearly as wide as the foot.
- The tail's root joint is up to 2 m into the rock under the shell's rear rim as the front rises first.
- A tall dark slab stands by its rock on the lake side (farside-lake-e0.8-after.jpg); not examined.

## 4. Text for the docs, ready to paste
docs/shared/sky-clouds-weather.md (Sky and clouds):
- A MOON'S LIGHT IN THE CLOUD IN FRONT OF IT (17 December, b5; his answer to whether the Deeps' moon should glow through
  cloud: "maybe? if it looks good and is realistic"). Display shader, after the deck: from the cloud a ray goes through (the
  deck's clHide and the bake's cirrus, 1 - baked.a) a forward share of the moon's light is spread over its disc and past its
  limb in a lobe 2 to 6 degrees wide (the aureole, browner at its rim, wider as the cloud thickens), the rest broad and
  faint; thin cloud glows round the moon, thick cloud leaves a dull patch, clear sky nothing. PER WORLD: `look.moonGlow`
  (World.js `_fill` -> `Sky.setMoonGlow`, uniform `uMoonGlow`, 0 unless set). Only the Deeps sets it (2; 1 is the light its
  drawn face can give, too faint beside sunlit dusk cloud). No draws.

docs/circuits/deeps-cinderback.md (How it is built):
- 17 December (b5): ITS FEET, CHIN AND TAIL ARE ON ITS ROCK. The rig is given the rock (`W.rock`, the scenery's `mounds`
  entry; `W.gh(x, z)` its height). `onRock()` feels the rock under each pad (20 places turned with the foot, and the claw tips),
  puts the sole on the plane that fits and tips the foot to it (20 degrees at most), raised by anything that still comes
  through; done when a foot is put down and through a swing, never while it stands. Feet had been at one height and stood up
  to 2.6 m over the rock where it falls away to its rim. The toe limit is from the claws' real reach (19.6 from the wrist).
  Reared on the lower ground a foreleg came short: the body is let down by what the furthest leg lacks (`W.drop`, at most
  1.34 m in the rear). Lying, the head is kept 16 units over the rock (its jaw had been 12.9 m into the rock top, not in the
  lake); the tail's joints 3.4 x their thickness over it. Measured over whole shows on his card (agents\builds\b5-harness.js).
- Traps: `rock.h` returns -1e9 off the rock (W.gh falls back to W.yI); the 12 December audit's "chin in the lake" was the
  rock top.
