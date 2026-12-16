# f1-frost: Frostbite, the shed roofs seen through the avalanche; the chairlift that ends at nothing

Working copy /home/claude/w-frost (base /home/claude/base-1216b/src). Build on his PC: agents/builds/w-frost.html (r=3).
Stills: issues/reports/f1-frost-stills/ (before = live index.html, after = w-frost.html, same cameras where paired).

## 1. The gallery roofs seen through the avalanche

CAUSE (code, then his card). The avalanche's roof of snow (shows/avalanche.js `setup`, the `sheet`) is laid at the pipe's
rim + 0.9 m, about 15 m over the chute floor (its under-layer 12.8 m). The galleries (`snowshed`, props/chute.js
SHED: eaves 19.6 m, ridge 23.4 m over the floor) stand 5 to 8 m ABOVE it: the slide ran through their bents, under their
roofs, and through every thin streak of the (transparent, depthWrite off) sheet the timber roof showed above it. Not a draw
order or depth fault: geometry. Frostbite.js `_chuteDress` still pushed `this.snowSheds` "so shows/avalanche.js lifts its
roof over this one", but since the old roof was put back on 14 December nothing read that list. Galleries at s = 2506,
3186 and 3866 m; the third lies where the roof thins (his design: wisp from 960 m before the end, thinning from 560 m),
so there it showed plainest.
Seen on his card, live build, free camera 60 m before a gallery at 1.6 m, avalanche held at T = 4 s: gallery 3, the
gallery's A-frame roof standing in clear view in the white with the sky over it (before-gallery3-freecam); gallery 1
(full body), the roof's purlins as dark lines inside the white (before-gallery1-freecam).

CHANGE (shows/avalanche.js only, setup, after the grid of nodes is laid): for each gallery the circuit lists in
`S.snowSheds`, both layers of the roof are lifted clear of the ridge and its snow (lower layer >= ridge + 1.3 m),
flat over the whole gallery and 9 m past its end bents and 7 m past its eaves, eased back to the slide's own height over
the next 16 m (along) and 14 m (across). Data from the circuit's own file; nothing by circuit name in the show. The
snow's look (shader, density, timing, whiteout, the three stretches) is untouched. Measured headless: the lower layer is
24.7 m over the floor everywhere over each gallery's footprint (ridge 23.4). Cost: none per frame (setup only; the same
mesh, the same one draw).
After (same cameras): the slide goes OVER each gallery as a hump of snow; the gallery is seen under it as a tunnel mouth,
not through it (after-gallery3-freecam, after-gallery1-freecam, after-gallery3-at-entry). This is the archive's second
option, "have them go under with the slide"; the galleries stay (they are what a chute like this has).
NOT VERIFIED: in motion at speed, in Firefox, by his eyes. Whether he wants the galleries' timber seen at all under the
slide is his call (taking them off the chute's length was the other option in the log of 14 December).

## 2. The chairlift that ends at nothing (and the top end too)

FOUND. Lower end tower at s ~8574 (43 m off the road, on the sea ice, ground 0); upper end at s ~9312 (62 m off, in the
village, ground 186.6, a metre or so of slope). BOTH were the same thing: a bull wheel on a 30 m tower over a horseshoe
platform 20 m up on steel stilts with a stair tower (before-lift-lower-from-road, before-lift-upper-from-road). So both
ends now terminate in a chalet.

CHANGE.
- New prop `liftchalet` (src/world/props/liftchalet.js, builder `liftChalet(s, g, far, P, G, rod)`), placed at both ends
  by `_lift`. A station built in the chalets' language at the size a lift's hall needs (25 x 25 m, ridge 24.6 m): a stone
  ground storey on a plinth (masonry surface), the hall over it in timber with dark corner posts and floor bands, lit
  windows (window + windowlit decals) with proud sills carrying snow, heads, and red shutters; a deep roof of boards on
  purlins whose ends stand out past the gables, brackets under the eaves, snow on both slopes, a roll on the ridge, a
  cornice over each eave; a chimney astride the ridge. The line runs in through an open portal in the gable (posts, lintel,
  lamps, a lit name board: stencil4 decal). Inside: the bull wheel on its own steel mast, a boarded deck round it at the
  cars' floor (the horseshoe pit cut out of it, yellow nosing, the warm strip under its lip), the sheave frame at the portal,
  collar ties, lamps over the deck. A door from the deck onto a landing under a snow-covered hood on the +x side and a
  timber stair down in two flights on posts; the front door at the back under a balcony, up two stone steps; snow banked
  against the walls. Far version from the same builder (`far`): 1850 triangles; near 5826 solid + 420 glow. The old two
  props were 1160 + 4196 near; the end towers' pylons are no longer placed. One kind, one batch.
- THE LINE (Frostbite.js `_lift`): the stations' wheels stand at 16.4 m (`LIFTCHALET.wheel`), not 30.4, so the boarding
  deck is 6.3 m up over a stone storey instead of 20 m up on stilts; the ends get no `liftpylon`; a point is added
  `LIFTCHALET.mouth` = 12 m out from each wheel at the wheel's height, where the sheave frame stands, so the cable runs in
  level through the portal (straight from the wheel it would have gone out through the roof); that 12 m run is held taut
  (sag 0.08). The brow pass (towers added where a span would bring cars into the snow) now uses the stations' real height
  and the level run. The mover, cables and sheaves follow `liftLine` as before.
- Frostbite.js also: the old `liftStation` builder, `ST`, `stationArc` and the defs `liftstation` / `liftframe` taken out
  and shelved in attic/2026-12-16-liftstation.js; `_apart` keeps strewn things 19 m (x1.1) off `liftchalet` (was 15 off
  `liftstation`); pines are cleared 22 m round the ends (was 17).
- CLEARANCES, measured headless by running the cars' mover for 600 s: in the halls the cars' centres stay within 5.0 m
  of the line (deck edge 7.05, car half-length 2.03), keel >= 6.25 over the foot (pit floor 5.1), grips <= 18.3 inside the
  footprint (lintel underside 18.9); keel 6.4 to 8.8 m over the ground in the first 7 m outside; nowhere on the line is a
  car's keel less than 5.96 m over the snow.
- Draws: same free cameras from the road, live vs mine: upper 416 vs 371, lower 361 vs 315 (other tabs open; counts, not
  timings; the car stood at the same s).

Seen on his card: after-lift-lower-from-road, -near, -back, -stair-side, -portal, -hall-inside (a car coming in through the
portal), after-lift-upper-from-road, -portal, after-lift-lower-330m (far).
NOT VERIFIED: Firefox; a car seen going round the wheel inside a hall (the stills caught one at the portal); the props
sheet (`__review.props`); night.

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick frostbite`: all clear (run on the final build).
- `node tools/lap-test.mjs frostbite boost`: PASS, 237.3 s, nothing threw, geometries/textures/heap steady.
- His card, w-frost.html: ready, no errors.

## Below the bar, not mine
- The floodlight gantries (`chutemast`) and the spectators' platforms still stand up through the avalanche's roof (as the
  code comments say); not looked at here.
- The pylon's 11 m arm and the sheave frame's beam reach 5.3 to 5.5 m out, where the cars' hangers pass (as at every tower).
- The name board's lettering is the decal sheet's invented alphabet (as everywhere).

## For the documentation (frostbite.md), ready to paste
- Open item 1, the shed roofs: DONE 16 December (f1-frost), pending his eyes. The avalanche's roof ran 15 m over the floor,
  through the galleries under their 19.6-23.4 m roofs; nothing read `snowSheds` after the old roof came back. Now
  shows/avalanche.js lifts both layers of the roof over every gallery the circuit lists in `S.snowSheds` (lower layer 24.7 m
  over the floor there), eased back beyond; the snow's look is unchanged. Galleries at s 2506, 3186, 3866.
- Open item 3, the chairlift: DONE 16 December (f1-frost), pending his eyes. Both ends (s ~8574 on the sea ice, s ~9312 in
  the village) are now `liftchalet` (props/liftchalet.js): a stone-and-timber station chalet, the wheel in its hall at
  16.4 m, the deck at 6.3 m, the cable in level through a portal over sheaves 12 m out (`LIFTCHALET`), a timber stair down.
  The old stilted platforms are in attic/2026-12-16-liftstation.js.

---------------------------------------------------------------------------------------------------------------------------
# ROUND 2 (coordinator: finish the two things listed as below the bar). Build on his PC: w-frost.html r=4.

## A. Things standing up through the avalanche's roof
MEASURED (headless, `/tmp/poke.js`: every vertex of every placement against the roof's two layers at that spot): before,
- `chutemast` 18 of 18 stood 14 to 16 m over the roof's upper layer, 17 of them where the roof's body or streamers are;
- `chutedeck` 3 of 3, 4 to 8 m over it (and the crowd on them);
- `lipfence` 192 of 210 pieces, 2 to 3.5 m over it (the fence is 2.4 m over the lip; the roof sits 0.9 m over the lip,
  less where its 16 m steps along the fall leave it lower); NOT on the coordinator's list, the same fault;
- `snowshed` after round 1, 0.3 to 0.7 m over the LOWER layer at the end bents (the floor was held level past them).
DECIDED PER THING:
- Gantries, platforms, lip fence: they cannot go UNDER the roof and still do their job (the gantries must reach over the lips to
  light the pipe, the platforms look into it over the lip, the fence fences the lip: the roof's under-layer lies at or below
  the lip), and lifting the roof 13 m over 18 gantries would be another avalanche (his call). So they are OFF THE SLIDE'S
  LINE: placed only where the slide's roof never is, the pipe's last 280 m (`SLIDE_CLEAR` in Frostbite.js; the show thins its
  roof from 560 m before the end and it is gone at 260). `_chuteDress` finds the pipe's end as the show does. Left: 1 gantry,
  1 platform, 16 fence pieces, all where there is no roof (measured: 0 in roof or streamers). Draws: same camera in the
  streamers, live 328 vs mine 296.
- Galleries: the show now carries the floor on past the end bents (25 m) and leaves 0.5 m more air: lower layer at least
  0.1 m clear everywhere, upper 2.3 m clear (measured).
- NOT CHANGED, for the coordinator: the seven ICE ARCHES over the chute (`_iceArch`, group 'chute') span the pipe 21 m up and
  their feet stand up through the roof's edges (the code says so; not measured here). They are the chute's signature; the
  slide passing under an ice arch may be what he wants, or may not: his call.
Stills (live index.html before, w-frost r=4 after, same cameras, slide held at T = 4 s):
before/after-r2-mast-in-wisps (s 3662: the gantry and its pennants over the pipe in the streamers; gone), before/after-r2-deck.

## B. The lift's arms and sheave beams against the cars' hangers
MEASURED (headless, `/tmp/hang.js`: the cars' and grips' every edge sampled every 8 cm, a whole cycle of all ten cars,
against the arm, the lugs, the gangway, the pins, the trains' beam, plates, guards and keepers; boxes in each prop's frame):
BEFORE: towers: hanger 0.00 m (touching the outer lug at 2 of 10 towers), grip 0.00 (through the beam's top); all 10 under
0.5 m. Station frames: 0.28 / 0.24. Sheave trains: grips through the guards/keepers/plates at 20 of 24. Two causes besides
the arm: the guards "over the cable" sat where the rope itself runs, and the trains were tilted but laid so that on the
steep towers the cable ran 0.2 m inside the sheaves and 0.8 m off the train's ends (the cable and cars went straight tower
to tower; see before-r2-tower-head: the cable passes over the top of the tilted train and into its lower end).
CHANGES (Frostbite.js, liftchalet.js):
- Tower arm 11 -> 9.3 m: it ends inboard of the train; ONE lug per side, inboard (k*4.6), shorter and narrower; the arm's
  snow to match; the far version too. Station frame's beam the same (10.6 -> 9.3), one lug a side.
- `liftsheave`: +x is now towards the tower (the outer train is turned half round); the pin runs from the outer plate in to
  the arm's lug, its nut on the outer plate; guards over the cable and all keeper posts gone; side plates lower (0.33 under
  the crowns) and shorter, beam shorter. Nothing of a train or arm is outboard of the cable above the pin.
- THE LINE LIES ON THE TRAINS: `liftLine` has two points per tower, the ends of its train on the line of the sheaves'
  crowns (0.94 over the pin, square to the tilted train); taut over the train (sag 0.01), sagging span to span between
  trains. Cable meshes and the cars both follow it. Where the cable bends UP at a train's end the grip bridges the bend
  (both ends on the cable, its middle lifted by at most a few cm) so it does not dig in; over a crest it rides as before.
AFTER: towers: hanger 0.73 m, grip 0.59 m (no tower under 0.5). Station frames: hanger 0.80, grip 0.64. Sheave trains:
nothing touches; grips ride over the sheaves' crowns on the cable (contact there is the design); the grip's body passes
8 cm outboard of the outer plate and the hanger 14 cm (as a real grip passes its sheave train). Cars' keels at least 6.0 m
over the station pits' floor... (pit floor 5.1: 0.9 m) and 6.02 m over the snow anywhere; grips under the portal lintel
(18.17 vs 18.9).
Stills: before/after-r2-tower-head (s 8800 tower, foot 133 m, same camera): the cable now on the crowns, the arm ending
behind the train.

## Checks (round 2, final build)
- `check.mjs quick frostbite`: all clear. `lap-test.mjs frostbite boost`: PASS (237.3 s, nothing threw, steady).
- His card: w-frost r=4 ready, no errors. Tab rested on idle.html.
NOT VERIFIED: Firefox; the cars' motion over a crest/valley tower watched live (the bridge lift is computed, not seen);
the tail's remaining gantry/platform/fence seen as the roof thins away (they are past it).

## For frostbite.md (adds to round 1's text)
- The chute's floodlight gantries, spectators' platforms and lip fence stand only in the pipe's last 280 m, where the slide's
  roof has thinned away (`SLIDE_CLEAR`, `_chuteDress`): every one of them stood 2-16 m up through the slide (measured 16 Dec).
  The ice arches still stand over it (open: his call).
- The lift: arms end inboard of the trains (9.3 m), one lug a side; trains open on the outside; the cable and cars follow the
  trains' crown line (two line points a tower). Measured clear: hangers 0.73 m from any arm, grips 0.59.
