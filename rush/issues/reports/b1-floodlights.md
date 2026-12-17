# b1 — Frostbite: the chute's floodlight gantries back all the way down (17 December)

BOTTOM LINE: all 18 floodlight gantries, 3 spectators' platforms (with their crowd) and 210 lip-fence pieces stand again along
the whole avalanche chute, at the same places and in the same design as before 16 December. The `SLIDE_CLEAR` cut is gone.
Nothing needed moving: with no avalanche running, none stands in the road, clips the pipe or an ice arch, or floats.

## 1. Cause
16 December (f1-frost, round 2) `_chuteDress` placed these only in the pipe's last 280 m (`SLIDE_CLEAR`), because they stand
2-16 m up through the avalanche's roof. The owner wants them back; his later word: the avalanche is meant to block the view
for a while, and the tunnel still needs its set dressing even if it can't be seen during the avalanche.

## 2. Change (one file: src/world/scenery/Frostbite.js)
- `SLIDE_CLEAR` and `clearOfSlide` taken out. The fence, gantry and platform loops are as they were before 16 December
  (same spacing: gantries at +20/+64/+106 samples in each 340 m stretch, a platform at +135 in every other stretch, fence
  every 10 m). The comments say why. The stretches that had galleries stay empty (galleries stay removed).
- Prop designs (props/chute.js) and shows/avalanche.js untouched.
- Placed (headless): mast 18, deck 3, fence 210 (before: 1, 1, 16). Each gantry is 43-44 m along the run from the nearest
  ice arch (122+ m for the rest); platforms 147-152 m.
- COST (headless, same free cameras, base vs this): seat at s 2380: 225 -> 236 draws (2.00 -> 2.13 M tri); seat s 2560:
  351 -> 364; side 331 -> 341; high chase-like 354 -> 365. So about +10-13 draws where the chute is in view. That puts back
  the draws they cost before the 16 December cut.

## 3. Stills (issues/stills/b1-floodlights/, cameras in cameras.txt)
- before-noslide.png / after-noslide.png: same 7 cameras, no avalanche. 4 from the seat (s 2380, 2560, 3400, 4000),
  2 from the side, 1 high behind (like a chase camera). Before: bare lips and sky. After: gantries with banner and pennants,
  fence and lamps on both lips.
- after-close.png: one gantry from both sides and from above (it is 44 m short of the arch; from above it looks framed by
  the arch, but that's perspective), and the platform from both sides.
- after-slide-seat.png: driving in from 1950 m through the avalanche. The whiteout hides everything: no gantry part, lamp or
  fence shows through it from the seat.
- after-slide-side.png, after-slide-close.png: the slide held at T = 6 s (released mid-chute), seen from outside cameras with
  the player outside it, so there's no fog. What shows above the white:
  - Gantry masts, heads, floodlights and banner rise about 12 m clear of the roof. They read as a structure the slide
    flows under, not a part poking out.
  - The fence's top 1-1.5 m (slats and its lamp cages) shows as a half-buried fence along both lips. On the uphill side it
    is plainly a fence in the snow; on the downhill side it is a thin brown line.
  - The platforms' deck sits just over the white, with the crowd standing on it.
  None of this is visible from inside the slide (the fog closes in), only from a camera outside it while it runs.

## 4. Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick frostbite`: all clear (final build).
- lap-test not run: no show, route, physics or frame-loop change.
- NOT VERIFIED: his card (no shader or material change, so no new compile risk, but not loaded there); Firefox; motion
  from the cinematic chase cameras during the slide; his eyes.

## 5. Below the bar, not mine to change
- For him to judge: during the slide, from outside cameras only, the lip fence's top and the platforms' crowd stand at the
  white's surface (see above). Hiding them would mean lowering the fence below its job, or changing the show (his).
- The ice arches' feet still stand through the roof's edges (unchanged; already listed as open).

## 6. For docs/circuits/frostbite.md, ready to paste
- Open item 1, replace the sentence about gantries/platforms/fence with: "The floodlight gantries (`chutemast`, 18), spectators'
  platforms (`chutedeck`, 3, with their crowd) and the lip snow fence (`lipfence`, 210 pieces) stand all the way down the chute
  again (17 December, b1). He wants them ('I love my floodlights, they are a major feature of the map'). The avalanche goes over
  and through them and its whiteout hides them while it passes; they are placed for how they look when it is not running.
  `SLIDE_CLEAR` is gone. Draws: about +11 where the chute is in view (as before 16 December)."
- Known faults list: the item "The floodlight gantries over the chute ... Nobody has asked whether they sit right with a chute
  that is not to be lit" can go: he has said he loves them.
- The chute's lap order (line ~245): "three floodlight gantries (`chutemast`), then a spectators' deck (`chutedeck`) in every
  other stretch (the galleries of the others were removed)".
