# Obsidian Deeps: the Bazaar (the market; part of `deeps.md`, read that first)

## Now

The market and the way in to it: what the owner settled there, what is open, how it is built. Split from `deeps.md` only for
size; the circuit's story, its rule and everything else are there, and the Cinderback is in `deeps-cinderback.md`. Edit in
place; nothing is appended by date.

WHAT IT IS: the canyon opens out to 160 m and the market fills it wall to wall for 760 m. The road widens into it over 375 m
from the end of the Firefall. Six wandering streets at ground level and, over the top, one straight terrace whose roof is a road
(the Rooftops). In the brief for the rebuild (recorded, not quoted) it was a cramped market of shops and stalls, no people or
animals, with several ways through and a ramp on to the roofs: easy to fall off, and the fastest way; colourful, alien, not
goofy; buildings with trim and fine detail, smoke, flickering signs, purple vines. On the lap it is at about 6380 m to 7140 m
(worked out from positions in the notes, not measured).

### Settled by the owner (his words; about THIS market)
- THE ROAD WIDENS EARLY: "could we widen the road here sooner so they have more time to plan a path". One even widening from the
  end of the Firefall, 375 m (`funnel`).
- THE STREETS: "the market paths are all straight lines, no curves or forks.. so the roof path is pointless, it should be the
  only direct line"; "and no boosts unless you go on the roof"; "no one said sharp, just make a even wider more full market,
  stop limiting yourself, have the low routes cross under the roof route, and the roof route has some arches acting as bridges".
  Six wandering streets; everything that is not street is built on; no straight way through at street level; no strips at street
  level.
- THE RAMP IS A ROOF: "the ramp in the village part needs to blend is more not be lit no signage.. more subtle that it is
  there.. and not centered to the track cause that is just more or less forcing places onto the bonus route"; "the ramp should
  appear to be a intentional part of the buildings"; "why does the ramp in the market look like a road, I was clear it should be
  part of the building it should look like a roof, also be a more extreme angle .. and even has dotted line, it is a building ..
  similarly, the tops should be roofs too.. not a road". The Rooftops route is not drawn as a road; the scenery tiles it (mesh
  `roof`); the way up is the terrace's last house, a lean-to whose tiled roof comes down to the street in 22 m. No rim, no edge
  lights, no sign, no lamp.
- NO FOLLOW LINE: "the follow line on the ground in the market should just be removed" (`TrackMesh._buildStuds` lays no studs
  where the road's half-width is over 55 m: only here).
- THE WAY UNDER THE ROOFS: "if you take left path through market (not roof) there is geometry blocking the exit at end". The
  roof goes over a street on a beam, and a strip of building beside the terrace must be 7 m thick to be built (no blades). The
  beam is a plain girder since 14 December: "this arch is just in the way of driving".
- A SHOP IN THE ROAD: "can you add 1 small shop here .. so it obscures the view of roof a little"; of the first: "it is in the
  wrong spot .. and looks nothing like the other buildings in the market". It stands at his mark and is ONE OF THE MARKET'S
  BUILDINGS (`BAZAAR.kiosk`, a chain like every other).
- TRUCKS: "wanna park some alien trucks and things in these spaces". `BAZAAR.lots`: two strips against the kerbs from 74 to 12 m
  before the market, each a wall to a car, with `hauler`, `tanker`, `trike` and `skiff` nose in.
- RUGS AND THE BIG SIGN: "can the market road get rugs, carpets, and other colourful things to fill it out more, nothing we
  would drive through, just stuff in the ground .. maybe a big colorful scifi neon sign hovering in the air as we drive in
  advertising the market, it would be in an alien language but could have a mascot squid on the sign with a hat .. all neon".
  Then: "the rugs you added should be more up against shop store fronts"; "I see many rugs in the middle of the road still and
  some are overlapping"; "exit ramp and a rug are clipping". Each rug lies at the door of a shop front that was actually built,
  a metre out; none overlap; none where a ramp or roof is within 9 m over it. How they LOOK is Open 1, below.
- THE SIGN (`neonsign`): "can the neon sign look a lot smoother and with more intentional rounded and angular curves like real
  neon signs .. like it is made from fluorescent glass tubes bent"; "the sign should be over the road approaching the market,
  not over the market"; "back of city sign could just be same as front". Bent tube (`neonKit`), hung 230 m before the market,
  both faces the same.
- SHOP SIGNS: "slightly smaller signs hovering above some of the shops .. alien language, same neon aesthetic .. fun logos for
  different business types .. each sign should have a multi-hue single color design so .. there is a sea of color"; "too many
  signs .. could do half as many and I am seeing a lot of repetitive signs"; "signs should be double sided"; "if it is the roof
  part we drive on ensure it is high enough so we don't hit it". Twenty-four props, `shopsign` 0 to 23 (eight trades, three
  colours each, no two the same), at most twenty-four hung, never two within 52 m, both faces drawn; 27 m up over a roof that is
  driven on. Each hovers on a lifter ring and bobs (`this.airWhy`: the float audit is told why).
- SHIPS OVER THE MARKET: "ships fly across the market then .. disappear into the rock face .. they should hover around, move
  slowly, you could have the odd 1 rise up into the sky or new ones come down, but they cannot go through rock". Five sleds each
  keep a stretch, 40 to 56 m over the streets, never more than 50 m off the road's middle, drifting at 5 to 6 m/s; about once a
  minute one goes straight up and one comes straight down.
- ROOF BOOST PADS: "don't look like boost pads ... we went over this when reviewing a space map, boost pads are a gamy thing and
  should be neon holograms not mechanical or inconsistent". The row of `roofgrille` props laid over every strip is gone (the
  prop is still defined, placed nowhere).
- Smaller: "this prop has overlapping shapes that are flickering" (`stall_1`'s bolts of cloth no longer touch); "this weirdly
  bare section of wall" (the straight terrace has fronts wherever no building stands against it); "market needs another ribbon
  or 2 in the upper air" (`_marketLines`: five lines wall to wall, 60 to 120 m up); "market entrance could benefit from a
  spotlight or 2", then "much closer to the entry sign .. in the gap between it and the buildings" (two rigs, 140 and 120 m
  before the market).

### Remade after his last words here (helpers' rounds, 12 to 14 December): his verdict is not recorded
- THE STREET'S FRONTS (`world/props/fronts.js`): every front recessed in dressed stone, with doors, shop counters, shutters and
  balconies; the terrace wall textured; the faces of wall props that look into the wall left out; far versions for vine,
  pennants, shade, pilaster and cornice. Signs and shades were taken out from under the roof domes; the shop signs were halved
  in triangles; `trike` and the stalls lost their fighting faces.

### Open, asked for by the owner (14 December; the leads are the assistant's)
1. and 2.: BUILT on 15 December, see "Changed on 15 December" below.
3. POLES IN THE ROAD near 6728 m (FIXED, NOT YET MERGED: the masts stood holding lines that were never strung; see
   `../../issues/wip-deeps-pipes-awnings-poles.md`): "just random poles in the middle of the road here wtf" (his still from 3394,29,-2082: two
   black posts on round feet in the open street by the round house). LEAD, by reading the code and by arithmetic, NOT run:
   `_bazaar` hangs two lines of cloth across streets C and D every 78 m and stands a `mast` (a dark iron pole in a stone
   footing) at each end, at the street's own edge, without asking `BAZAAR.free` whether that edge is a wall. About 345 m into
   the market street D has run into street B, so D's left-hand masts stand in the open road of B, two of them 7 m apart; by the
   notes' positions that is about 6728 m. Confirm with a still from his camera before removing anything. He had said of the
   Trident's sign: "I do not like this having poles in the middle of the road".
- Both times the browser closed on him he was flying the free camera here (the first "looking at some pipes along the wall"):
  `deeps.md`, Open 9.

### Changed on 15 December and not yet seen by him (stills on his card in Chrome, by the helper)
- THE RUGS are woven cloth lit by the street's light (`world/props/rugs.js`, laid by `_marketFloor`): a knotted pattern in
  wool dyes from this world's own colours, mirrored halves, fringes, worn bands, threadbare patches and dust; the weave fades
  out before it can shimmer. One mesh, one layer 5 cm over the road (the old layers a centimetre apart are what fought far off),
  nothing a car can feel. Where each rug lies is unchanged.
- THE FLOOR is the road's asphalt at its true size both ways, with nothing painted on it, and the lanes fade out on the way in
  (the shared mechanism: `../shared/road-pads-pipes.md`, "Open ground").

### Changed on 14 December and not yet seen by him on his card
- The roof's beam over the street is a plain girder (about 6700 m). The straight terrace's bare wall has fronts (about 6890 m).
  The row of grilles is off the roof's boost pads (6588 m).
- The big sign's back is its front turned about. The haulers' cab glass lies in its frame (code comment, his words: "these ships
  also have a issue causing the teal colored winsheilds to flicker buggy").
- Lit panes and tubes sit differently against what is behind them: the glow's polygon offset has no slope factor now (`glowMat`
  in `SceneryBase.js`, shared), after tube rims bled through the sign's board and shop letters came and went: "seeing highlights
  appear and disappear as I turn my cameras a little". RISK: a lit pane lying in a wall's face may fight it at a grazing view:
  look.

### How it is built (where to look)
- LAID OUT BY ITS STREETS (`BAZAAR` in `track/layouts/deeps.js`, a function; everything in the road's own measure: metres along
  from where the road is widest, metres across from its middle). `STREETS` A to F, each a line eased through control points so
  nothing is tighter than a 130 m radius; everything further than 8.5 m from a street's middle is built on. Streets fork (A and
  F at 230 m, C and E at 440 m) and run together (D into B at 400 m, A into B at 640 m). `BAZAAR.free(s, lat)` answers whether a
  place is street.
- WHAT IS DRAWN IS WHAT IS HIT: the built-on part is cut into `chains` (where a building's middle is and half how thick it is,
  every 4 m). The walls a car is stopped by (`b.wall(back, len, lat, half, { shape })`: an obstacle with `wall: true`;
  `Vehicle.step` slides a car along it, `AI.js` dodges its whole length) and the buildings the scenery draws are both made from
  them. The lots and the ramps' flanks are walls too.
- THE ROOFTOPS: one terrace is dead straight (`roofLat` -30, from 100 m to 690 m; the roofs 6.6 m over the street). The way up
  is its own end, a lean-to (`ramp: [78, 100]`); the last roof goes back down to the street over 30 m and a car at speed flies
  off it. Other houses standing against it are its walls (`BAZAAR.walled`); where a street runs along it there is nothing at its
  edge but the drop. Streets A and F go UNDER it and the roof crosses on a girder (mesh `roofbridge`). The route is `hidden` and
  `kind: 'roof'`; a car that drives on to the ramp's foot is on it (`Vehicle._locate`), and off its edge is back on the circuit,
  in the air.
- RIVALS take street B (`b.guide`) or A or C (`b.guideAlt`).
- THE BUILDINGS (`_bazaar`): each chain is ONE lofted skin along the road's curve; fronts, pilasters, cornices, windows, signs
  and lamps are instanced on it (`world/props/fronts.js`). Nothing below 4.5 m stands out from a wall more than `SHELF` (0.45
  m), because a car may be hard against it. Blocks end in round drums (`DRUM`) because that is how a wall's end turns a car.
  Along both edges of the floor, outside the road, a pavement with stalls, banners, `lampmast` and a `skiff` or two.
- THE FLOOR AND THE SIGNS (`_marketFloor`): the rugs (one mesh, marked so no audit counts it), the big sign (`neonsign`, moved
  by the scenery), the shop signs, and the trucks on the lots. `_marketLines` strings the five high lines.
- LIFE: chimneys smoke and stalls steam (`skyLife`); the sleds are flown by the show.
- COST: every kind of trim has a `reach` of a few hundred metres in its own definition and is cut into squares of `TOWN_CELL`
  (300 m); most of its props are `fillers`, thinned on low quality. Old counts (1.5 M triangles and 420 draws on medium on 9
  December; 2.48 M in 613 calls from the car at High on 11 December) are of different days and before the helpers' rounds:
  measure again (`tools/prop-cost.mjs deeps <s>`, `tools/tri-audit.mjs deeps <s>`; `../shared/performance.md`).

### Traps (tried and thrown out, and why)
- An arch, then a beam with haunches, where the roof crosses a street: a street goes under on the skew and passes each edge of
  the roof where an arch is lowest. A plain girder.
- The first shop in the road was a prop of its own (a red box with a dome) and stood in the wrong place. A building of the
  market is a chain.
- Rugs laid along the streets' edges: in the open parts the edge of a street is the middle of the road. Bands of tile across the
  streets: gone with them.
- `roadNear` answers yes everywhere in the market (it does not know the streets): test in the market's own measure
  (`BAZAAR.free`). The first rug test written with it left no rugs at all.
- Sixteen shop signs hung fifty times (too many, and repeated). Sleds crossing wall to wall at 46 m/s (out of the rock and into
  it). Lifter grilles let into the tiles over the roof's strips. A ramp drawn as a road with dashes.
- The float audit lists the shop signs, the big sign and the sleds: expected (they hover on lifters or are moved by a show).

### Not verified
- No note records anyone but the simulator's driver taking the Rooftops at speed. How the braided streets drive: the test driver
  takes twice as long through them as over the roofs, which may be too punishing; no rival took the Rooftops in four test races.
- Never seen in motion by the assistant: the signs bobbing, the sleds, the cloth, the big sign rocking. The shop signs' logos
  were looked at only at the size of a tour still.
- Counts from notes, not recounted: 332 rugs; five sleds; five high lines.
- On his card: everything in the section above headed Changed on 14 December.

### Known faults nobody has asked about (the assistant's list, NOT his tasks)
- THE STREET'S FRONTS: plinths and door reveals. What is wanted was never written down for the street; the question that reached
  him was worded as the cliff town's houses and his answer was "Rebuild to the bar" (`deeps.md`). Ask before working on the
  street's fronts.
- Dense lit detail in the street (lamps, signs, windows) flickered at 300 m to 900 m; the far resolve (`farAA` in
  `render/PostFX.js`) took the measure from 0.889 to 0.473 there. Not seen by him.
- `roofgrille` is still defined and is placed nowhere. `mast` has 0.18 m2 of fighting faces (12 December, not re-measured).
