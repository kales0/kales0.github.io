# What was built on 15 December (written by the coordinator; true, checked on the owner's card in Chrome)

Published as 1797313830-a3f0. Source: src/Game.js, src/render/PostFX.js, src/render/Graphics.js, src/world/ShowTools.js,
src/world/shows/avalanche.js.

## 1. Headlamps by day (all circuits): see issues/headlamps-by-brightness.md, which is the full account
Use that file for the section in shared/cars-and-driving.md and for a short mechanism entry in shared/rendering-and-shaders.md
(the meter). Per circuit, in each circuit's file, only what was MEASURED there: Cinder lights in the Magma Dive and the caves;
the Deeps is lit for nearly the whole lap; Frostbite, Rapids and Wake never light by day outside the avalanche.

## 2. The avalanche on Frostbite (circuits/frostbite.md), and the shared mechanism (shared/rendering-and-shaders.md)
His words, 14 December (all in docs/archive/log-2026-12-14.md): "'The fog is white' your explaination does not explain the
bright rings, why is the fog not more uniform if that was true?", "it is clearly much darker behind the car", "ok, and the
avalance darkens the tunnel, and if you extend that fog to the camera or something, it makes no sense for it to hard cut off
and make a line", "but like, make it fade", "I always read that scene has the car entered the tunnel, avalanch started, it
got darker, and the light part was the cars headlights", and of the whole stretch "while it is active the whiteout conditions
are preferred".

- CAUSE OF THE RING, proven on his card: two "veil" shells (spheres 9 m and 18 m round the camera) drawn by the whiteout. With
  their strength at 0 the hard ring across the road was gone. They also hid the flakes. THE SHELLS ARE REMOVED (`veil` is gone
  from the show's state; do not bring back any shell or sphere round the camera).
- WHAT REPLACED THEM, a shared mechanism any circuit can use: `gfx.air = { k, len, col }` and the function `air()` in the
  composite shader (render/PostFX.js; uniforms `uAir`, `uAirCol`, `uLampP`, `uLampD`). Snow in the air between the eye and
  each thing, by DEPTH: amount = k * (1 - exp(-distance / len)), with a slow unevenness sliding across so it reads as weather.
  It has no edge anywhere, so there is nothing to make a ring. The cockpit's own depth slice is left clear.
- THE LAMP'S BEAM IN THE SNOW: the same pass marches twelve steps along each line of sight (close together near the eye, each
  line started a different fraction of a step in) and adds the headlamp's light scattered back by the snow: a tight core in a
  wide soft skirt, brightening toward the lamp's colour and never past it. `gfx.lamp = { p, d, gain }`, set by Game.js from the
  real headlamp. Tried and thrown out on his card: eight even steps (rings in the glow); a cone with a rim (a white disc with
  an outline from the driver's seat); adding the light on plainly (the middle clipped to a flat white patch).
- THE CHUTE GOES DARK UNDER THE ROOF: a third fade, `shade` (beside `white` = fog and air, and `snow` = flakes), follows the
  roof of snow overhead. `Graphics.setShade(sun, sky)` turns the sun to a tenth and the sky's light to 45 %; the snow air there
  is about half as bright as in the open and bluer; the roof itself, seen from under, stays the brightest thing.
- VALUES, settled by eye on his card: air k 0.6, len 12 m, shade colour factors 0.5 / 0.44 / 0.34 off white, sun x0.1, sky
  x0.45, lamp gain 1.2; scene fog still +0.06 by day (exponential-squared, so almost none within 10 m).
- The three stretches of the show, the wisps, the timing and the flakes are as he set them on 14 December: unchanged.
- LOOKED AT on his card (Chrome, High and once at Low), stills at 2900 m (chase, cockpit, hood), 3400 m and 3880 m: no ring, the
  chute clearly darker than open air, the roof pale overhead, flakes streaking in the beam, a soft glow ahead of the car.
- NOT VERIFIED: in motion (stills only: the game rests between looks); in Firefox; at 200 % render scale; by the owner.
- A thing seen and left, his call (the avalanche's design is his): the falling clods read as smooth dark lumps in the snow air.
- A testing trap: the show re-arms only when the car is more than 60 samples before the chute or it has slept; teleporting
  back into the chute while the last run is still finishing gives no avalanche. Start from 1950 m and wait for the last to end.

## 3. Wake: the Stalwart's bow rebuilt (src/world/Stalwart.js; NOT YET PUBLISHED when this was written)
His words (14 December): "has this weird really thin part and it flickers as I move.. the top used to look smoother it is the
raised up front of the ship but it has liek weird jagged shapes now at the tip there"; "well used to as in dozens of revisions
ago so who knows what did it, just need it fixed".
- WHAT WAS WRONG (seen in cloud stills before the change): the hull is built on stations 3 m apart, and each strake came to the
  stem at whichever station was next, so the stem was a staircase of slivers and the last 3 m of each side was one flat facet
  (a pyramid for a nose, with a hook at its top); the bulwark round the raised door's forecastle was a single sheet with
  nothing behind it; the door's frames were single sheets that read as dark slivers from under it.
- WHAT IT IS NOW: forward of the cut (z 96, where the bow door parts from the hull) every waterline is drawn to ITS OWN stem in
  30 columns that close up toward the stem (`UU`, `onRow`), and the plates carry the curve's own normal (`Shell.smooth`,
  `skinN`, `planN`): a round nose, the white band wrapping it. The bulwark is 0.45 m thick with a cap, the door 1.5 m thick,
  both measured square to the skin all the way round the nose (`inner(z, y, d)`). The red inner skin's foot has columns of its
  own (at road level her stem is further aft than at the deck). Ring frames every 6 m are 0.25 m webs with a beam under the
  forecastle. The same was done for the hull's bow BELOW the road (it had the same staircase and a hooked point at the
  waterline), and the station-built plates forward of z 46 carry smooth normals.
- LOOKED AT: cloud stills, before and after, from thirteen cameras (tip close from four sides, the approach, the deck behind,
  under the door, the lower bow). `check quick wake`.
- NOT VERIFIED: on his card; in Firefox; in motion (the flicker he saw should have gone with the one-sheet bulwark and the
  slivers, but only stills were taken).
- Seen and left: the lamp at the door's tip is a ball of few sides (never near the road); the forecastle deck is plain grey.
