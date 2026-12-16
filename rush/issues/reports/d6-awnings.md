# d6: the Deeps' awnings on the rebuilt hall and tower

Working copy `/home/claude/w-awn`. Changed: `src/world/scenery/Narrows.js` and `tools/awning-audit.mjs` (one line).

## 1. The cause, with the evidence
- `tools/awning-audit.mjs deeps` with the starting source (built first): **157 awnings, 22 pass through something, 0 hang from
  nothing**. cliffhouse 111 (0 clip), clifftower 23 (0 clip), cliffhall 23 (22 clip, cloth and pole in the hall itself, 14 %
  of the cloth each). The hall's row (`[±4, 4.9, -1.42, 2, 1.6]`) put the pole on the OLD hall's wall. On the rebuilt hall
  that spot is under the beam, among the columns' capitals and the window's lintel.
- The tower's row `[0, 6.8, 1.62, 6, 2.2]` still holds on the rebuilt tower. The second landing's slab is y 6.6..6.9 with
  its front face at z 1.55 (`towerBuild`). The brackets' inner ends are at z 1.42, inside the slab; the pole is inside the
  face's height. The audit finds 0 clipping and 0 loose. I kept it.
- The placement looked up `AWNING_BAYS[prop]`, where `prop` is the KIND. The `_b` builds (`hallBuild(-1, true)`,
  `towerBuild(-1, true)`) are mirrored in X. A hall's bays have no mirror-symmetric pair, so a `_b` hall would have been given
  the wrong bays.
- **Deeps.js (not mine to edit):** in the awning settle (around line 11646), `const HOUSE = /^cliff(house|hall|tower)$/`
  does not match `cliffhall_b` / `clifftower_b`. Every awning on a `_b` build finds no host and is taken down. Live stats:
  `157 hung, 60 taken down (no house 56, crystal_1 2, ribbon_1 1, pennant_1 1)`. So half the halls and towers never keep an
  awning.
- The audit had the same regex for crediting a host, so an awning near a `_b` build was credited to a neighbour.

## 2. What changed
- `AWNING_BAYS` has one row per BUILD: cliffhouse, cliffhall, cliffhall_b, clifftower and clifftower_b. The placement looks
  up `AWNING_BAYS[kind]`. No rng is consumed differently, so nothing else in the town moves.
- `cliffhall`: `[-5.4, 5.85, 0, 2.5, 2.0]` and `[2.6, 5.85, 0, 2.5, 2.0]`. A sun blind on the face of the colonnade's beam
  (z 0, y 5.7..7) in the two window bays that have no hung lantern and no door: between columns -7.4/-3.4 and 0.6/4.6.
  - The pole is at the beam's foot. Its brackets are let into the beam, 0.1 m above the beam's underside.
  - The cloth is 2.5 m wide; the pole's ends are at ±1.33 m and the capitals' faces at ±1.35 m. It stands in front of the
    columns (their faces are at z -0.1) and hangs down to y 3.85, over the lintel and the top of the window.
  - It never crosses a column, the door, a lantern, a shutter or the sign's bay.
  - First tried at y 6.2 with a 2.2 m drop. On his card that hid half the beam and read as a banner, so I lowered it.
- `cliffhall_b`: the mirror, `[5.4, …]` and `[-2.6, …]`. `clifftower_b`: the same as `clifftower` (the landing is symmetric).
- I rewrote the table's comment. The hall's and tower's "Kept where the scenery needs them" lines now give the true numbers
  (the landing's face is at 1.55, not 1.5).
- `tools/awning-audit.mjs`: the host regex is now `^cliff(house|hall|tower)(_b)?$`.
- Triangles and draws: none added. The same number of awning instances, all in the same batch.

## 3. Stills (his card, my own tab, now resting on idle.html), in `issues/reports/d6-stills/`
- `hall-before.jpg`: the old blinds, flat squares on the wall at x ±4 over the window heads.
- `hall-after.jpg`: the same camera (238.6,66.5,-2538.4 looking at 232.47,65.2,-2553.51). The blinds hang under the beam,
  each filling its bay between the capitals.
- `hall-after-close.jpg`: an oblique close view. The pole is at the beam's foot, the cloth stands in front of the columns
  and blows out clear.
- `tower-before.jpg` and `tower-close.jpg`: the tower is unchanged; the blind hangs from the second landing's front.
- The cliffhouse is unchanged, so I took no stills of it; the audit holds for it.

## 4. Checks
- Audit after: **157 awnings, 0 pass through anything, 0 hang from nothing** (cliffhouse 109, clifftower 23, cliffhall 23,
  and 2 credited to a nearby cliffhall_b that are cliffhouse awnings).
- `_b` rows: the live build takes every `_b` awning down, so I measured them with a test-only copy of the audit
  (`/tmp/awbdir/awb.mjs`, not delivered). It hangs a would-be awning at every bay of every `_b` build: **120 tried, 0 clip
  their own house, 0 loose**. 2 clip a NEIGHBOUR (a crystal_0, a cord); the settle's box test would take those down.
- `node tools/check.mjs quick deeps`: all clear.
- Not verified: Firefox, the blinds in motion on his card, his eyes.

## 5. Below the bar, not mine to change
- **Deeps.js** around line 11646, in the awning settle. Change
  `const HOUSE = /^cliff(house|hall|tower)$/,` to `const HOUSE = /^cliff(house|hall|tower)(_b)?$/,`.
  The rows it then looks up (`AWNING_BAYS[q.b.prop]`) exist now. Expect about 50 more awnings hung, 0 clipping.
- The awning prop is scaled non-uniformly. On a 2.5 m hall blind the brackets come out about 6 cm wide, and the pole is
  about 10 cm tall where the drop is about 2 m. That is thin for timber, though not visible from the road.
- The cloth renders as one flat, evenly lit colour. Up close it reads as a sheet rather than canvas, on every awning.

## 6. For the docs (place-deeps)
The cliff town's awnings: each build (cliffhouse, cliffhall, cliffhall_b, clifftower, clifftower_b) declares its blinds in
Narrows.js `AWNING_BAYS`, keyed by the build name (a `_b` is mirrored).
- A hall: two blinds on the colonnade beam's face, in the two window bays with no lantern.
- A tower: one blind hung from the second landing's front.
- A house: one blind over its upper windows.
`tools/awning-audit.mjs deeps` measured 157 awnings, 0 clipping and 0 loose (15 December).

---------------------------------------------------------------------------------------------------------------------------------
# d6, part 2 (16 December): the awning rebuilt as a real canvas awning (coordinator: on his card it read as a flag or a bedsheet)

## 1. Cause
- `def('awning')` was a 6 x 3.4 x 0.06 box hung straight down from a pole. Each bay's size was made by stretching it, which
  also made the timber 6 cm wide. Seen front-on it was a coloured sheet in front of the window.

## 2. What changed (Narrows.js only, plus tools/awning-audit.mjs)
- **The `awning` prop, rebuilt by `awningBuild`.** One size, built at true size and placed at the house's own uniform scale,
  never stretched. Sizes are exported in `AWNING`:
  - an iron rail 2.44 m long, 7 cm by 8 cm, half of it let into the wall;
  - an iron front bar 1.15 m out and 0.72 m down (about 32 degrees);
  - three iron arms (4 cm round): one along each edge and one down the middle, under the canvas;
  - two tie rods (2.6 cm round) from iron plates let into the wall 0.38 m over the rail, down to the bar through eyelets;
  - the canvas, sewn from six widths that alternate pale (sun-faded) and dark, so the stripes are sharp. It sags 9 cm in each
    of its two panels, has a top and an underside, wraps over the bar and drops as a scalloped valance (16 cm plus 8 cm
    scallops), one scallop to each width.
- **Surface and colour.** The canvas uses `s.surf('cloth')`. The house's tint is kept, multiplied by a dull canvas colour
  `CANVAS` (heavy, ash-dulled). It is sooted near the wall and paler toward the bar, the hem is darker, and the underside is
  at 0.42 so it reads as the shade side. `fireBake` warms the faces that look down from the fire below.
- **Motion.** The anim is now `awn:<bar foot>` (-0.745): the frame and canvas stand still, and only the valance under the bar
  is blown, outward only, as `LIFE.awn` does. The anim code moves everything below one height (`top`), so a still rail and
  arms with a moving canvas was not possible without new anim code outside Narrows.js. A fixed frame with a fluttering
  valance is how a framed awning behaves anyway.
- **A far version is written** (rail, bar, flat canvas and valance; 24 triangles). The engine does not use it for this batch
  (it is not heavy: `wantsFar`); the batch's reach of 520 m (Deeps.js) still applies.
- **Triangles.** Per awning: before 132 (beam 12 + brackets 24 + cloth box 96), after 304. In my build: 157 awnings before
  (about 20.7k triangles), 272 after (about 82.7k), because a house now has one awning per window. With the Deeps.js patch
  below: 328 awnings, about 99.7k. **Draws: unchanged** (the same prop, so the same batch and the same squares). Not timed on
  his card.
- **`AWNING_BAYS`** rows are now `[x, y, z]`: the rail's middle, its height, and the wall face it is let into. Width and drop
  are gone (one size).
  - **cliffhouse: two**, one per upper window, at x -3.0 and 0.85, rail at 11.2, z -2.469. The hem stops at 10.24, 0.24 m
    over the panes. At 11.0 the valance covered the top of the panes when seen from above on his card, so I raised it.
  - **cliffhall: two**, at -5.4 and 2.6 on the beam's foot, 5.85 (`_b`: 5.4 and -2.6).
  - **clifftower: one**, over the first landing's door, rail 3.22 at z -0.944, between the lintel and the first light's sill.
    The plates at x ±0.85 clear the sill and the shutter leaf (from x 1.08). `_b` uses the same row.
  - The table's comment says what each row clears.
- **New exports.** `AWNING` (the sizes) and `AWNING_SWEEP` (the box the whole awning sweeps, for Deeps.js's awning check).
  `AWNING_CLOTH` is kept only because Deeps.js imports it; it is [2.4, 1.0] meanwhile.

## 3. Stills on his card (my tab, now resting on idle.html), in `issues/reports/d6-stills/`
- Hall: `hall-before.jpg` / `hall-after3.jpg` (wide), `hall-after-close.jpg` (part 1's blind) / `hall-close-after3.jpg`.
- Tower: `tower-close.jpg` / `tower-close-after3.jpg` (same camera).
- Houses: `house1-before.jpg` / `house1-after.jpg` (the house at 440,57,-2659) and `house2-before.jpg` / `house2-after.jpg`
  (the house at 603,74,-2663).
- From the road: `road-before.jpg` / `road-after.jpg` (road point s≈6170 looking at the Bazaar wall).
- Intermediate stills (`hall-after2*.jpg`) are the plain-canvas try. Its canvas read flat and dark, which is why the widths
  were striped.
- My own judgement: every awning now reads as a framed canvas awning, with its rail, arms, tie rods and scalloped striped
  valance, over its window or door, and from below the windows show under it. From the road, at about 100 m, an awning is a
  small detail, no longer a coloured sheet.

## 4. Checks
- **Audit, rewritten** for the new shape. It reads `AWNING` from Narrows.js. Every triangle edge of the open parts (canvas,
  arms, bar, tie rods, valance at rest and blown full out, plus the lines the valance sweeps) is tested against every
  triangle near it, both ways. Held = the rail at both ends and the middle, and each plate, must be behind the first face found
  looking back from in front. A negative test (rows deliberately wrong) was caught: 46 clipping, 37 loose.
- **Results.** My build: 272 awnings, 0 clipping, 0 hanging from nothing. Mirrored `_b` builds, by a test-only copy of the
  audit: 120 would-be awnings, 0 and 0. A scratch copy (`/tmp/wawn-test`, not delivered) with the Deeps.js patch applied: 328
  awnings, 0 and 0.
- `check.mjs quick deeps`: all clear.
- Not verified: the valance in motion by eye, Firefox, frame time on his card.

## 5. Deeps.js changes needed (not made by me)
The exact patch is `issues/reports/d6-deeps-awnings.patch` (against w-awn's Deeps.js):
- (a) `HOUSE = /^cliff(house|hall|tower)(_b)?$/`, so awnings on `_b` builds are not taken down.
- (b) Import `AWNING_SWEEP` instead of `AWNING_CLOTH`, and build the awning check's sweep box and its rock samples from it.
  The old formula's box reaches only 0.61 m out from the wall, and the new awning reaches 1.22 m.
After it, `AWNING_CLOTH` can be deleted from Narrows.js.

## 6. Below the bar, not mine
- Narrows.js `cliffhouseNear`: the upper storey's two lime bands (`band(s, LIME, -1, 7.35 + 4.55, …)` and
  `band(s, LIME, -1, 7.35, …)`) pass the absolute y into `band`, which expects it from the storey's foot. Their boxes come out
  about 5 cm behind the leaning wall's face, so they are hidden.
