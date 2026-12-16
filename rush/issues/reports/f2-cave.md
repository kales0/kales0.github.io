# f2-cave: under Mirror Lake as an ice cave (helper w-cave, 16 December)

Working copy /home/claude/w-cave (base /home/claude/base-1216b/src). Build on his PC: agents/builds/w-cave.html (r=6 is the final).
My tab on his Chrome: 535457751, resting on idle.html.

## 1. Cause
- Depth: the route `Under the Ice` (layouts/frostbite.js) was an offset 7 m below the lake (y 1; lake y 8) because the world's
  frozen sea (render/Ground.js: a disc at y 0, FrontSide) would cover anything lower from above.
- "Artificial": world/Extras.js `underStep` drew two flat dark-navy glow walls and a flat end wall, and TrackMesh drew the
  route as a built road (flooded, rails) on the flat frozen sea.
- Physics limit found on the way: a car leaves a hole going straight on while the lake bends right (r ~178 m), so the
  deeper the drop the further out it lands: at 22 m and 112 m/s up to ~90 m out from the lake's middle line (beyond the
  lake's 44 m edge). The floor where cars land must be that wide.

## 2. What changed
- `src/track/layouts/frostbite.js`, route Under the Ice: `hidden: true` (not drawn as a road), no WATER flag, new offset:
  basin floor at y -14 under the hole (22 m drop, 1.18 s fall), 92 m wide (route centre lat -48, hw 46) to t 0.38;
  funnel down to -24 (32 m under the lake) by t 0.53; out past the lake's edge and up a 228 m climb (max ~16 deg on the
  inside of the left bend) to the lane alongside from t 0.85 (merge 0.86 as before). No road before t 0.165 (behind the
  back wall). Note text 'An ice cave · a little slower'. Unused WATER const removed.
- NEW `src/world/scenery/IceCave.js` (`iceCave` step): one loop per route sample swept along the route (floor = the route
  surface exactly; coves, walls and arch pushed by noise; a wall never hangs over the road below 4 m); capped at 7.85
  under the lake (that part left open: the lake's translucent ice is the ceiling), a snow/ice bank over the basin beyond
  the lake's edge (kept below the lake's rail out to 46.5 m), rock roof under the frozen sea, an open cut for the climb,
  the lane and its bank at the far shore. Back of the cave closed by a bulging cap; the tunnel mouth by a curved lintel.
  ~1450 icicles and ~90 stones merged in. Lit per vertex (`cave` attribute: sky light, ice glow), iceLook material
  (render/Ice.js), back faces = outside (snow, fully lit). Lake's sides: ice cliffs replacing underStep's walls.
  Frozen sea cut (mask texture) where the cave is open at y 0. Props kept off the frozen sea over it (S.occ).
- `src/world/scenery/Frostbite.js`: TWO lines (an import, and `iceCave,` in steps() before `this._lake`). The import
  could not share the call's line.
- Shared: `src/render/Ground.js`: `Ground.cut(tex, x0, z0, x1, z1)`; the discard is in ICE_FRAG only, off by default
  (only Frostbite uses ground 'ice'; Cinder/Narrows lava untouched). `src/world/Extras.js` underStep: skips routes that are
  `under` AND `hidden` (only Frostbite has an under-route).
- Draws: inside = 1 draw (`icecave`, only within 260 m, cut opened with it), outside = 1 (`icecave-outside`, always),
  sides = 1. Removed: the route's own road meshes and underStep's 3 walls. Measured on his card (drawsBy, same cameras,
  base build vs mine, one page each): over the hole 481.9 -> 476.6, inside the basin 233 -> 217, start line 391 -> 389.3.
  Cave geometry ~45k vertices / ~65k triangles in one draw. castShadow off (no shadow-pass draws).

## 3. Stills (his card, scale 0.5) in issues/reports/f2-cave-stills/
before-hole-close / after-hole-close (same camera: 7 m flat road vs the drop into the cave); before-cave-free,
before-driver (old flat tunnel); after-basin-to-hole, after-driver-funnel, after-driver-climb, after-mouth-from-cut,
after-lake-side-and-bank, after-far-inside-culled.

## 4. Checks
- check quick, all 8 circuits: all clear. lap-test frostbite boost + route:Under the Ice: both PASS; base vs mine
  boost 237.3/236.8 s, route plan 247.3/247.2 s (18.9/19.0 s on the route): the route's cost unchanged.
- Fall test on his card (in-page, autopilot driving): every hole x 3 entry lines x 30/60/90/115 m/s = 60 falls: all fell
  in, landed on the floor (route lateral -39..+24 of +-46), drove out to the circuit; none lost/respawned.
- NOT verified: Firefox; a human steering hard in the air (autopilot only); motion/flicker test; his eyes. The cut's edge
  is a 0.4-0.5 m mask (linear filtered) - not checked at grazing angles from above through the hole's rim.

## 5. Below the bar, not mine
- The main road's causeway side beyond the lake (flat navy TrackMesh belly) is what you see past the lane at the far shore.
- The bank over the basin reads as a smooth snow hill from far; no drifts/props on it (props are kept off it).

## 6. For docs/circuits/frostbite.md (ready to paste, replacing item 5's open text once he accepts)
UNDER THE ICE is an ice cave (world/scenery/IceCave.js; the route is `hidden`, the scenery draws it). The hole drops 22 m
into a basin 92 m wide (a car flies straight on while the lake bends, so it lands well out past the lake's edge: the
floor is as wide as anyone falls, tested at 30-115 m/s from every hole); a funnel takes it to 32 m under the lake, a
tunnel under the frozen sea climbs out past the lake's edge into a cut open to the sky and up beside the circuit at the
far shore. Under the lake the lake's own ice is the ceiling; past its edge a bank of ice and snow (kept below the rail)
and rock. The frozen sea (render/Ground.js) is cut away over the open parts while the cave is drawn (within 260 m).
Draws: inside 1 (near only), outside 1, the lake's sides 1.

## Round 2 (coordinator: the climb-out cut and the lake's cliffs read as a box; icicles as flat white slivers)
Build on his PC: agents/builds/w-cave.html?r=10 (final). Same files; only IceCave.js changed.
- THE CUT IS A GORGE. Outer wall: leans in over the road near the mouth (up to ~3.4 m over, at 4+ m height, fading over
  34 m) and bulges elsewhere (noise 2.6 m, was 1.3); ends in a rounded crest of snow 0.3-1.7 m over the frozen sea, its
  height and width undulating, with a snow lip 2-5 m wide running out under the sea's edge (no more flat cap at -0.02).
  Lake-side cliff leans out over the gorge (0.6-2.8 m) and bulges. Floor meets both walls in a cove (inner cove 2.2-3.4 m,
  was 0.3; tunnel inner cove 2-3.5 m, was 0.6). Slumped blocks at the wall foot (40% of rows, 1-3.6 m) and ledge blocks
  half in the walls above 4.5 m. Stones are now smooth 42-corner lumps (were 12-corner facets).
- THE LAKE'S ICE CLIFFS: eight levels (was five) with bulges/hollows +-3.6 m at 15 m scale, bands of ledges, along-face
  jitter, top still tucked under the lake's edge; a snow drift apron at the foot out on the sea; hollows baked darker blue
  and in shade, bulges pale, ledge tops snow, so the shape reads in the flat twilight.
- ICICLES: only where the ice faces down (normal y < -0.72: roofs, overhangs, the ledge under the lake's edge; none on
  walls), in clusters under wet patches (slow noise), one long one with 1-5 shorter round it, length by the room below
  (to ~7 m in the basin, short over the road in the tunnel). Each a 7-sided cone in 4 rings, root radius ~a tenth of its
  length plus 8 cm, its top sunk 0.55 m into the ice, a slight bend; bare-ice blue (iceLook), glow 0.34, paler tip.
  1315 icicles (was 1450 slivers). Cave mesh 54k vertices / 92k triangles, still one draw.
- Draws (drawsBy, same cameras): over the hole 470.0, in the basin 218.0, start 379.5 (round 1: 476.6 / 217 / 389.3;
  base 481.9 / 233 / 391). No new draws.
- check quick frostbite + cinder: all clear. Fall test on his card, 20 falls (5 holes x centre 30 & 115 m/s, outer edge
  115, inner edge 30): all in, landed (lateral -39..+24 of +-46), out; none lost.
- Stills (f2-cave-stills/): r2-before-mouth-from-cut / r2-after-mouth-from-cut; r2-before-lake-side-and-bank /
  r2-after-lake-side-and-bank; r2-before-basin-to-hole / r2-after-basin-to-hole (same cameras); r2-after-icicles-close,
  r2-after-lake-cliff-close (from 35 m), r2-after-*-v1 (intermediate).
- Still not verified: Firefox; human steering; motion. The lake cliff's relief reads only moderately at distance in the
  flat twilight light (it is there in the geometry, +-2-3.6 m; the colour baking carries most of it).
