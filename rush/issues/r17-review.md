# Round 17 review: a second pair of eyes on round 16 (helper "review")

Looked at ONLY the published game (http://localhost/kales0.github.io/rush/index.html, round 16 `1797215209-03a4`) on the owner's card
(his Chrome, tab of my own). No code changed. Each item: circuit, s or camera, what is wrong, how sure, a one-line cure if obvious.
"Fine" items say what was looked at. Seat stills carry the owner's speed lines and motion blur at 300-400 km/h: thin parts and
small pops are partly hidden by them.

SUMMARY (most important first; the numbered items below have the detail)
- ANY FIRE DRAWN ADDITIVELY SHOWS THROUGH THE SOLID THINGS IN FRONT OF IT AND CUTS OFF IN A FLAT LINE AT ITS ROOT: Cinder `brazier`
  (soft fire over the bowl's lip, CI1) and Frostbite `bonfire` (the shows' particle fire over the front logs, FR1). Sure, seen at 5 m.
  Soft fire tips are grainy close up (CI2).
- FAR VERSIONS: Frostbite `trestlehead` far is HEAVIER than its near (144 against 112 triangles, FR8); Solstice `crane` far saves
  nothing (1,364 / 1,376, SO6); Solstice `tree` far crowns are square cards (SO4); Solstice `balloonbunch` tether has a gap in near
  and far (SO5); Starfall `spacer` has a cube floating over its helmet (SF4). Every 4bj far-version cure checked holds.
- r16 MODELS BELOW THE BAR: the great ice arch is an even round tube (FR3); the mammoth's coat reads as a fringe of planks from the seat
  (FR4); Deeps' monolith seam reads as a painted crack (DE4); Cinder vertebrae still spools (CI6); Wake bonepile still low-poly (WA4).
  Fine: Solstice pier joins (but plain, SO2), tree crowns from the seat (SO3), Wake bergslab reads sawn (WA3), Frostbite lantern ropes (FR5).
- HANDOFF 4bj IS WRONG THAT FROSTBITE (AND DEEPS) USE SOFT FIRE: neither scenery calls `softFlames` (FR1, DE6).
- DREADNOUGHT s 4600: an asteroid inside a ship's engine bell (DN3, medium).
- CAMERA CUTS: no false cut in 40 s of ordinary driving; one cut on a respawn, one on a view switch (ALL1, by a counter, not by eye).
- BAKED GLOWS / FAR ROAD / CROWD: no visible change on Starfall, Rapids, Deeps at two places each (SF3, RA3, DE3).
- LOW on Starfall, Rapids, Deeps, Dreadnought and Cinder: nothing missing or hanging (SF2, RA2, DE2, DN2, CI4).
- Starfall and Dreadnought have ONE sky each (themed `orbit`, `armada`): no other time of day exists to look at.
- FIVE WEAKEST THINGS a circuit: the W-lists at the end of each section.

## All circuits

ALL1. CAMERA CUTS (Cinder, Low; a counter wrapped round `gfx.post.cut` in the page, the race left to run on its own): 40 s of
      ordinary driving (about 4 km with jumps, loops and the cave) gave NO cut; forcing a respawn (`race.respawning`) gave exactly
      one; switching the view to chase gave exactly one. So the detector neither misses these nor fires falsely in a corner or a
      landing in that stretch. NOT SEEN BY EYE: the first frame after a respawn or a switch (a screenshot cannot be timed to it);
      the start's first seat still (s 200) on Cinder is still pale in the seat sheet (that is a review jump, not a game cut).
ALL2. RIVALS CLOSE UP IN MOTION: Solstice (night), Wake, Dreadnought, chase view in the first seconds of a race left to run: every
      rival whole, wheels on, lights lit (DN6, WA7). At speed they are smeared by motion blur; their shadows could not be judged
      (night / blur). The chase camera trailed far behind in the first second on Wake and Dreadnought: I switched the view by
      setting `rig.view` directly, which may be the cause; not a finding.

## Cinder (High, ashfall; up(): calls 594, errs empty)

CI1. SOFT FIRE SHOWS THROUGH WHAT IS IN FRONT OF IT, AND ENDS IN A HARD FLAT LINE AT ITS ROOT. `brazier` at s 1344 (world cam 5 m
     off, bowl height: `cam({pos:[293,285,-713], look:[286,285.5,-708]})`, zoom on the bowl): the flame's bright foot is drawn OVER
     the bowl's front lip (the red rim is hidden behind the light in the middle and visible either side), and the light stops in a
     straight horizontal edge across the dark bowl below the rim. Cause, from world/props/softflame.js: the fire is additive with
     depth test on its BOX only (box ~1.9 r each side), the ray never stops at the scene's depth, and the sample box starts at
     y = -0.05 (`c0`) where the core is at its brightest, so anything inside the box (a bowl's lip, a basin's rim, a torch's cup)
     cannot hide the fire and its root is cut flat. SURE (seen, and the shader says so). Will show on every burner with a raised
     rim seen from level or below: braziers, forge bays, slabstand lamps, Deeps' gate torches. Cure: fade the light in from the
     root (`k *= smoothstep(-0.05, 0.15, y)` or so) AND either root each spot a little below its rim with the fade, or clip the ray
     at the scene depth (a depth texture is already made for the post chain).
CI2. SOFT FIRE TIPS ARE GRAINY. Same brazier at 5 m: the tongues' upper halves dissolve into a speckle of single bright pixels
     (the per-pixel jitter of the 20-step march, `jit`, changes every frame). From the seat at speed it is not seen; stopped at a
     brazier it reads as noise, not as smoke or flame. MEDIUM sure it matters (only close, only stopped). Cure: blue-noise or a
     jitter fixed per pixel, or more steps in the top third when large on screen.
CI3. SOFT FIRE ON THE RIB ARCHES OVER THE ROAD, s 6950-7050 (seat `at(7000)`, zoom upper half): the flames on the arch tips read as
     round puffs of orange cloud (cotton-ball fireballs) more than as flames licking up from a burner; the burner itself is not
     visible from the seat (the flame sits on the bone's point). Reads as fire from a distance, as smoke-clouds when near. MEDIUM.
     The start gate's tower flames (cam 64 m in front of the gate at seat height) and the brazier flame read well as flames.
CI4. FINE: the brazier's flame sits IN its bowl (not floating) at 5 m; the gate's two tower flames sit on their towers; no square
     card edge seen on any flame (seat sheets 200-9950, three cams). AT q=low (seat sheet over the burners: 7000, 1344, 9751, 120, 2160, 4700, 5420, 376, 9999, and the brazier cam): the rib arches
     at s 7000 carry NO flames at Low (their burners are dropped with them: nothing hangs), the brazier flame still sits in its bowl.
     FINE.
CI5. FAR VERSIONS, near beside far (`props([...],'far')`): geode (crystals kept with their rock: r16 cure holds), brazier (far
     loses the coal lumps and keeps a lit bowl face, keeps all four legs and the ring brace), idol (outline, lights kept), smelter
     (ladder, pipes, lit mouth kept), forge (four chimneys, lit windows kept), columns. FINE.
CI6. VERTEBRAE ON THE RIBS (`ribs`, s 3392-3416, props front/behind/below): the vertebra is still three turned drums with flanges and
     two pins; it reads as a machined spool or a hub, not as bone (no centrum waist, no processes, no foramen). SURE it reads so on
     the props sheet; from the seat the ribs pass close (d 13 m) at 380 km/h. Cure: one vertebra shape (a waisted centrum, a neural
     arch with a spine and two transverse processes) in place of the drums.
CI7. SKULL (`skull`, the one seen from the seat at s ~7100-7150 right, `at(7100)` zoom right half; and alone front/behind/below):
     smooth pale-peach dome with two big round sockets and a row of fangs: from the road it reads as a cartoon pig-skull / toy, one
     flat colour, no weathering, no texture breakup. Back and underside (r16's work) are present: a smooth dome and a jaw with teeth.
     SURE it is below the bar from the seat (it fills a fifth of the view at s 7100). Cure: a bone texture with staining, grime in the
     sutures and sockets darker at depth; break up the dome's silhouette.
CI8. CAVE (s 5400-6200, seat `at(5420)`, `at(5900)`): walls carry the r16 relief (fine crack lines and knuckles): the walls are no
     longer flat concrete. FINE. BUT THE CRYSTALS (`geode`, 553 copies) are 5-sided prisms with a flat-shaded pastel face each
     (lilac, ice blue, peach, cream), every cluster the same few long prisms fanned out: from the seat they read as candy / low-poly
     toys stuck on the wall; their dark base caps show as brown lids. SURE. (See W-list.)
CI9. CRATER MIST (s 4900-5100, seat sheet every 100 m): the car climbs through a pink haze; it reads as atmosphere, no hard edge, no
     band, no card seen. FINE.
CI10. `slabstand` (props front/behind/below; placed s 5104, 7295, d 57-65 m): a grandstand on a floating rock whose underside is a
     coarse blob of a dozen big flat facets. Seen from the road below it at s 7295. MEDIUM (the stand is 40 m, the rock fills
     half of it). Cure: the cragged rock the cave walls now have, or a few more breaks.

W-LIST, THE FIVE WEAKEST THINGS A DRIVER SEES ON CINDER (seat sheets every 400 m, 200-9950, three sheets):
  W1. Cave crystals `geode`, s 5400-6200, seat: flat-shaded prism fans in candy pastels (CI8). They lack: any inner depth (a
      darker core, a refraction tint), varied crystal habits (stubby, needle, broken tips), dust and rock crust at the base.
  W2. The skull `skull` beside the road at s ~7100, seat: smooth cartoon dome, one flat colour (CI7). Lacks bone texture, staining,
      chips, a broken silhouette.
  W3. The crowd in the start grandstands (s 9950-200, seat and chase): pastel little figures in flat colours all in rows; at the
      start the first frame is also washed pale (s 200). Lacks: muted clothing palette, variation of pose and height, the shade of
      the roof over them.
  W4. `brazier` (66 copies, s 1344, 9751 …): four square posts, an octagon ring and a funnel bowl of flat dark red; a stand of
      sticks. Lacks: iron texture, rivets/bands, a foot plate, soot on the bowl.
  W5. Rib vertebrae `ribs` s 3392-3416 (CI6) and the floating-rock underside of `slabstand` (CI10).

## Solstice (High; default nightfall and tod=noon; up(): calls 609, errs empty)

SO1. SEAT LAP AT NIGHTFALL, stills every 400 m from s 200 to 14600 (five sheets). Nothing missing, floating or holed seen; the
     ringed planet, sky lanterns, floating isles and city read. Night and the speed lines hide most detail: a lap at noon is what
     shows the models (below). FINE with that caveat.
SO2. THE PIER UNDER THE LANDING AT s 3538 (world cams 90 m and 180 m off at noon; seat `at(3480)`): one plain grey round column
     with a flared head under the landing's nose and a small foot in the plaza. It does reach both (no gap, nothing floating).
     But it is the plainest thing in the city round it: a smooth banded cylinder, no bracing, no bearing, no texture, no dirt;
     at 110 m tall it is a big clean tube among detailed towers. From the seat it is not seen (the car is above it). MEDIUM
     that it matters (seen from the drone / chase and from the road at s ~3300 before the jump). Cure: the road's own pier kit
     (the trestle / pier head used elsewhere) at this height, or concrete texture, a bearing cap and two cross-braces.
SO3. TREE CROWNS (`tree`, s 2024-2056; seat `at(2040)` at noon, world cam inside a crown, props sheet): from the seat at noon the
     crowns read as soft open clusters, no edge-on streaks seen; at night they are silhouettes, no streaks (seat sheet). FINE from
     the seat. Inside / under a crown (cam 13 m) the big flat faceted lobes of the old core still show as tan slabs (only seen
     when stopped under a tree: LOW).
SO4. FAR VERSION OF `tree` (`props(['tree'],'far')`): the far crown is a heap of SQUARE CARDS with straight edges and corners;
     the near crown's leafy outline becomes boxy. SURE on the sheet; MEDIUM at its swap distance (8 m tree, a few dozen px).
     Cure: cut the far cards with the same `leafcard` alpha as the near ones, or round the far lobes.
SO5. `balloonbunch` (near and far, zoomed): THE TETHER HAS A GAP: the string from the knot stops about a metre short of the
     line rising from the weight; both versions. A disconnected part. SURE on the sheet; LOW from the road (12 m prop).
     Cure: one string from knot to weight.
SO6. FAR VERSIONS of the 4bj list: `crane` far keeps the hook cable and the load hangs from it (cured), but far is 1,364
     triangles against near 1,376: no saving at all (worth a look, not a fault). `balloonbunch` far keeps the string (but SO5).
     `skylantern` far loses its ribs (3 m: fine); `cypress`, `tentacle` (keeps its lit tip, loses the suckers): fine.
SO7. SKY LANTERNS' SOFT FIRE (`skylantern`, s 7312; cams 5 m off level and from below at noon): from below the burner block and a
     small flame sit in the lantern's mouth on its cross-wires: fine. At nightfall (seat sheet 7000-7800) the lanterns read as
     lit paper. FINE. The paper itself is an 8-sided flat-shaded lathe: no paper texture, no translucency gradient (LOW).
SO8. CHROMATIC FRINGES ON THE CITY'S WINDOW GRIDS at noon (world cams near s 3538, and the seat `at(3480)`): the towers' window
     grids show red/cyan colour fringes along every mullion near the screen's edges. This is the post chain's chromatic
     aberration on a high-contrast grid; it reads as a cheap lens. MEDIUM (it may be a look the owner chose; not in his list).
SO9. SEAT LAP AT NOON (tod=noon, two sheets: 600-14200): nothing floating, missing or holed; no shadow ending in a line. FINE.

W-LIST, THE FIVE WEAKEST THINGS A DRIVER SEES ON SOLSTICE (seat at noon and nightfall):
  W1. The mushroom garden, s 7800-9400 (`mushroom`, `jelly`, `coral`, `pod`; seat `at(8000)` noon): smooth candy-pink caps on
      plain white stalks, a purple jelly dome, lollipop corals: one flat colour each, no gills, no spotting texture, no
      translucency, no wet sheen. Reads as a toy garden. (Whimsy may be meant; the finish is what is missing.)
  W2. Floating isles (`floatrock` and the big hanging cones, everywhere, most at s 12600-13400 and 1400): grey inverted cones with
      horizontal strata rings and a blue jet; every one the same top-heavy cone. Lacks: roots, hanging soil, broken rock, moss,
      a varied silhouette.
  W3. The city towers, s 3000-4600 (`block`, `towercap` and the high rises; world cams round s 3538): boxes with a window grid
      and a flat roof; repeated without setbacks, ledges or roof plant. With the chromatic fringe (SO8) they read as a
      pattern on boxes.
  W4. The red mesa blocks, s 12600-14200 (seat `at(12600)` left; the rust-striped walls through the arch at s 13800): flat-topped
      brown blocks with vertical grooves and square corners; no erosion, talus or ledges.
  W5. The 110 m pier at s 3538 (SO2): a plain smooth column.

## Frostbite (High, aurora; up(): calls 386, errs empty)

FR1. SOFT FIRE SHOWS THROUGH THE LOGS IN FRONT OF IT: `bonfire` at s 6529 (pos [1294,0,3148]; cams 5 m off at 2 m up, and 3.5 m
     off at 0.6 m): the front logs of the teepee are washed with the flame's light over their whole face, the flame is drawn on top
     of wood that is nearer the eye than the fire. SURE it is seen. NOTE THE CAUSE IS NOT softflame.js: Frostbite.js never calls
     `softFlames` (no `_fires`; HANDOFF 4bj's "used on ... Frostbite" is wrong); the bonfire's flame is the shows' PARTICLE fire
     (world/Shows.js `flameTick`, registered by `skyLife` / `_hoopFlames`, per the comment in the `bonfire` builder), whose
     sprites are drawn over the logs. Cure: depth-test those sprites (and soften them against depth), or start them above the logs' crossing. From the seat (d 56 m) it reads only as a bright fire: LOW from the road, plain at 5 m.
FR2. BONFIRE STONES AND HUT SHADOWS STAIR-STEPPED at 5-6 m (same cams, zoom): the ring stones carry jagged dark staircase lines
     across their faces (self-shadow texels), and the fish huts' shadows on the snow have blocky stepped edges. The review camera was
     far from the car; the shadow cascades may follow the car, not the camera: NOT CONFIRMED from the seat. MEDIUM-LOW. If it is
     the ice material's new shadows (r16): a normal-offset / slope bias for ice.
FR3. THE GREAT ICE ARCH AFTER THE SLOT (s 4850-5350: seat every 50 m; drone 5170; two cams at ground level 210 m off either side;
     one from 260 m straight above). Frames the sky from the seat (4950-5150): yes. Icicles clear of both decks: yes (above, and
     from the seat at 5150 they hang well over the road). It spans both roads, the lower road passes clear of the west foot.
     Feet: the east foot stands in the ice with a thin pale ring, no drift; the west foot sits on a big flat angular wedge of a drift
     (a few large planar facets). BELOW THE BAR as a shape: the arch is ONE SMOOTH ROUND TUBE of even thickness with a vein texture,
     a glossy white sausage bent over the road; nothing of a glacier arch's break, strata, overhangs or meltwater runnels. SURE it
     reads so from the drone and the side; from the seat it reads as a pale band with icicles (fine). Cure: vary the section along
     the span (thicker feet, a thinner crown, flat shear faces), a few big fracture planes, and drifts banked round both feet.
FR4. MAMMOTH COAT (seat `at(7440)`, zoom; the mover is not on the props sheet: "missing"): from the seat the coat reads as a fringe
     of separate vertical flat hanks with sawtooth ends, like a grass skirt or a row of planks, light visible between the hanks;
     the head, trunk and the lit tusks read. MEDIUM-SURE (seat at 70 m, blurred by speed). NOT LOOKED AT: from above, behind,
     walking (no camera on the mover). Cure: hanks that overlap and taper, a continuous underlayer of hide behind them.
FR5. LANTERN ROPES WITH PENNANTS (seat 6600, 7000, 7400): a thin dark rope, round lanterns and small triangular pennants across
     the road between two masts: light, not heavy, the rope is seen to the masts. FINE.
FR6. ICE PALACE ON ITS PLATFORM (`icepalace` s 8121, cam 125 m off 25 m up): sits on its stepped round platform, lancet windows
     with lit glass, crenellations; no striping or swimming shadow seen on the ice; seracs/icespikes in front fine. FINE.
FR7. ICE TAKING SHADOWS, from the seat (sheets 200-10600 at 400 m, the Slot): no ice too dark, no stripes, no crawling seen at
     speed. FINE from the seat (FR2 is the only doubt).
FR8. FAR VERSIONS, near beside far: `trestlehead` far keeps every other stiffener (the lattice reads: r16 cure holds) BUT THE FAR
     IS HEAVIER THAN THE NEAR (sheet label: near 112 triangles, far 144): a far version that costs more. SURE (label). Cure: drop the
     hand-made far, or make it from the near one's own parts. `lantern` (post, bracket, lit lamp kept), `pine`, `icepalace` (spires,
     platform kept; 19,072 to 5,160), `fishhut` (loses the gear on the ice, keeps stove pipe and lit windows): FINE.

W-LIST, THE FIVE WEAKEST THINGS A DRIVER SEES ON FROSTBITE:
  W1. The great ice arch (FR3), s 4900-5300: an even round tube.
  W2. The mammoth's coat (FR4), s 7400: a fringe of flat hanks.
  W3. `bonfire` / `fishhut` camps by the lake (s 6500-6650): stones are 20-face low-poly balls, the logs square-sectioned beams,
      coals yellow cubes (props sheet front/behind/above): lacks bark, charring, ash, a round log section.
  W4. `chalet` (170 copies, the village s 9400-10600): a box hut with a slab roof and a flat red door: lacks eaves detail, log
      ends, window frames, snow load that follows the roof.
  W5. `snowman` (92 copies, along the village): stacked low-poly balls with a top hat; reads as a toy (it is meant whimsical, but
      the facets show).

## Wake (High, midnightsun; up(): calls 393, errs empty)

WA1. SEAT LAP every 400 m 200-10200 (three sheets) plus s 7744: nothing floating, missing or holed; ice floor, piers, ribarches,
     the chute and the hulk read. FINE.
WA2. CANYON WALLS AT s 7744 (seat `at(7760)`, zoom left wall): the ice wall carries thin dark slanting lines at an even spacing
     (about one every 4-5 m of wall) from the rim down, each with a small notch at the top. Either the shadows of posts on the rim
     falling down the wall (plausible: the sun is low) or the wall's facet seams darkened by the new ice shadows. A reload with
     `#iceshadow=0` put the car in a different place in its jump, so the two stills do not compare (without: crack veins, no
     slanting lines). NOT SETTLED. MEDIUM-LOW. Next: `abFeature`-style A/B in one page (there is no switch for ice shadows in
     `feature()`: worth adding).
WA3. `bergslab` at s ~2464 (cam 170 m off on the road side, zoom; props near/far): a flat-topped berg, the road face cut in broad
     terraces with sawn blocks on the lower one and a zig-zag stair to a lookout deck on top. It reads as a quarried berg (sawn):
     the sledge is too small to read at that distance. Man-made by design. FINE as built; still the owner's to judge (4bi: ASK).
WA4. `bonepile` (s 2880, cam 16 m off; props near/far): r16's vertebra and tapering ribs are there. The vertebra is a flat
     eight-sided disc with square-cut processes, the rib ends are cut square, and it lies on a pale low-poly lump (a dozen
     facets). Better than round 15's; still reads low-poly at 10-15 m. MEDIUM. Cure: round the centrum, point the processes, a
     bone texture.
WA5. WHALERS' CAMP SOFT FIRE (`whalecamp` s 2192, cams 27 m and 11 m off): the stove's flame is small and sits at the hut's stove
     pipe; it reads as a lamp-sized fire at 27 m, nothing hangs where no burner is. FINE. The hut itself is a featureless grey box
     and the sledge loads plain white blocks (see W3).
WA6. FAR VERSIONS (near beside far): `ribarch` / `campgate` (lantern hangers kept: r16 cure holds), `floestand` (all five lamp
     posts kept), `bonepile`, `whalecamp` (ropes and pennants kept), `bergslab`: FINE.
WA7. RIVALS AT THE START, chase view while the race runs (two screenshots 2 s apart): one rival alongside and one passing, wheels on,
     lights lit; both heavily smeared by the motion blur, so "whole" cannot be judged; their shadows are lost in the blur.
     PARTLY SEEN. The chase camera trailed the car by ~40 m in the first second (the start's own camera move, I think).

W-LIST, THE FIVE WEAKEST THINGS A DRIVER SEES ON WAKE:
  W1. `bonepile` (148 copies, by the road all round): low-poly bones on a faceted lump (WA4).
  W2. The ice floor / floe edges everywhere (seat 600-1000, 3000-3400): big flat planes with a vein texture and straight cut
      edges at the water; the floe edges are vertical walls of even height. Lacks: pressure ridges near the road, snow drifts,
      broken edge blocks.
  W3. `whalecamp` (s 2192, 3152): the hut a plain grey box, the sledge loads blank white blocks (cams in WA5).
  W4. The canyon walls at s 7700-7900: tall even walls of one ice texture; the doubt in WA2.
  W5. The hulk / whaleback "monster" at s ~2600 (seat sheet, right): smooth dark body with rows of white teeth: reads as a
      cartoon creature. (May be meant; the finish is plain.)

## Dreadnought (High and Low, armada: its only sky; up(): High calls 297, Low 203, errs empty at both)

DN1. SEAT LAP AT HIGH every 400 m, 100-10050 (three sheets; this covers the brief's "every 800 m at every time of day": the
     scenery's sky `armada` is themed, so there is no other time of day). Nothing missing or floating seen; asteroid field, the
     tube, the hoops, the dreadnought's hull, the grandstands read. FINE.
DN2. LOW (q=low): one seat sheet and one drone sheet at s 400 … 9000: same scenery, thinner asteroid field, no hole, no missing road
     piece, no flame or light left hanging. FINE. (Drone 3800 is inside rock: the drone camera, not a fault.)
DN3. SHIP'S EXHAUST AT s 4600 (seat `at(4600)`, zoom on the stern above the road): of the four engine bells two throw long blue
     beams (soft, not polygons: fine) and two are dark; AN ASTEROID SITS INSIDE THE LOWER RIGHT BELL, overlapping the ship's
     stern (a drifting rock passing through the hull, or placed in it). MEDIUM (one still; a mover may be passing). Cure: keep
     drifting rocks out of the ships' bounds.
DN4. s 5400 (seat): a tall dark ribbed tube with a gold ring at its end stands over the road ahead with a red arc by it (the
     near-list there: `beacon`, `boulder`, `spacerock`; the tube is not a batched prop). Reads as a corrugated hose stood on end.
     LOW-MEDIUM; not identified.
DN5. FAR VERSIONS: `surveymast` far keeps its guys (r16 cure holds), `beacon`, `spacerock`, `haultruck` (grille and load kept),
     `turret` (barrels, deck kept, 6,222 to 828): FINE.
DN6. RIVALS CLOSE UP IN MOTION (race left to run, chase view, two screenshots in the first two seconds): the player and three
     rivals in the pack under the gate: every rival whole, four wheels on, tail lights and the bubble car's pink lights lit; a
     fourth passing at the left edge is smeared but whole with its lit wheel rings. Their shadows on the dark road cannot be told
     from the road at night. FINE as far as seen; shadows NOT JUDGED.

W-LIST, THE FIVE WEAKEST THINGS A DRIVER SEES ON DREADNOUGHT:
  W1. The asteroid ground, s 4600-7800 (seat and drone): a smooth grey plain of soft dunes with a faint texture, big flat craters;
      fills half the view for 3 km. Lacks: boulders and regolith detail near the road, crater rims with ejecta, sharp light.
  W2. `spacerock` / the asteroid field (501 copies, everywhere): potato lumps of one shape and colour; from the seat they read as
      the same rock again and again. Lacks variety of shape (shards, flat slabs, rubble piles) and of tone.
  W3. The tube at s 5400 (DN4): a corrugated hose.
  W4. The crowd in the start grandstands (s 10050-200): rows of small pastel figures with heavy colour fringes at the screen's
      edge (chromatic aberration on the pale figures).
  W5. The ship sterns over the road (s 4600, DN3): plain bells, two of four dark, a rock in one.

## Starfall (High and Low, orbit: its only sky; up(): High calls 390, Low 301, errs empty at both)

SF1. SEAT LAP AT HIGH every 400 m (two sheets of nine at 800 m steps, 200-11400, interleaved: 200, 600 … ): nothing missing or
     floating; station, galleries with their fields, ring, hydro tube, sunfields, lattice, freighter convoy read. s 1000 and 2200
     are washed pale grey: a pad's flash (known not-fault). FINE. (Starfall has only the `orbit` sky: themed.)
SF2. LOW: one seat sheet and one drone sheet at 200 … 10600: nothing missing, no field or light left hanging. FINE. The drone at
     s 200 sits inside the bay's lilac ceiling light at High and at Low alike (the drone camera, not a driver's view).
SF3. BAKED GLOWS / FAR ROAD / CROWD: `abFeature` at s 200 and s 6600 for glowBake, roadRuns, crowdBatch: on/off no larger than
     on/on everywhere except glowBake at s 200, where 0.0001 % of pixels (one or two) differ by up to 130 against 36 on/on.
     Nothing to see. FINE.
SF4. FAR VERSIONS: `astronaut` far keeps helmet, tether and lamp on the body (r16 cure holds); `spacer` far keeps neck ring,
     hands, cutter. BUT ON BOTH NEAR AND FAR `spacer` A SMALL PALE CUBE HANGS IN THE AIR ABOVE THE HELMET (the locator on its whip:
     the whip is under a pixel even on the props sheet, so the beacon reads as a floating cube). LOW (3 m figure). Cure: a thicker
     whip, or the beacon on the backpack. `freighter`, `sat`, `dish`: FINE.
SF5. SOFT FIRE: Starfall has 60 soft flames (`_fires.list`); none was found close to the road in the seat sheets (none seen lit
     against anything). NOT LOOKED AT CLOSE.

W-LIST, THE FIVE WEAKEST THINGS A DRIVER SEES ON STARFALL:
  W1. `spacer` / `astronaut` figures (s ~5800 by the convoy, and on the lattice): boxy limbs and torso, a cube head lamp; read as
      toy robots at 10-20 m. Lack: suit folds, rounded joints, a helmet visor with reflection.
  W2. The drifting asteroids (everywhere, heaviest 3000-9000): grey-white potato lumps all alike, some lit flat white.
  W3. The lattice frames at s 4200-5000 (drone 5000): open box frames of thin square tubes with no joints, plates or bracing
      detail; at a distance a wire grid.
  W4. The tank depots (`tank`, floating, s 5800 left, 9000): yellow cylinders with plain caps: the owner's own words of the deck
      depots fit these too ("placed by dice, not by purpose").
  W5. The sunfields' panels (s 4200 right, drone 3000): flat blue grids with no frame depth from the seat.

## Rapids (High and Low; up(): High calls 399, Low 244, errs empty at both)

RA1. SEAT LAP AT HIGH every 400 m, 200-8900 (two and a half sheets, plus s 1130, the heavy place): nothing missing, floating or
     holed; the river, gorge, karsts, stilt houses, pagodas, fish nets and the loop read. s 600 is washed pale (a pad's flash).
     FINE.
RA2. LOW: one seat sheet and one drone sheet at 400 … 8900: nothing missing; thinner trees and reeds, the water and walls the same.
     FINE.
RA3. BAKED GLOWS / FAR ROAD / CROWD: `abFeature` at s 1130 and 6600 for glowBake, roadRuns, crowdBatch: on/off below on/on in all
     six (share over tolerance 0.0001-0.0056 % against 0.0016-0.02 %). FINE.
RA4. FAR VERSIONS: `fishnet` far keeps a coarse net, the poles, the hut on stilts (r16 cure holds); `weirstake` far keeps the
     lantern on its bracket but loses the two lashings on the stake (fine at 4 m); `pagoda` (all tiers, finial light), `palm`: FINE.

W-LIST, THE FIVE WEAKEST THINGS A DRIVER SEES ON RAPIDS:
  W1. The land beside the river (drone 400, 1130, 6600; seat 3000, 6600): big flat-shaded green facets, one green, a faint mow
      stripe; at the seat's height it fills the lower third of the view. Lacks: grass texture breakup, soil at the banks, rocks.
  W2. `kapok` / the umbrella trees (everywhere, s 1130, 3000, 5000, 7400): a straight trunk under a flat lumpy disc of one green;
      read as lollipops / bonsai. Lack: branch structure, leaf cards at the edge (Solstice's `leafCards()` idea), shade inside.
  W3. `palm` (1,379 copies): a curved stick with seven flat bent green blades, bright lime, faceted: a toy palm.
  W4. The water spouts at s 7800 (seat): two tall white opaque columns standing out of the river, hard-edged; they read as plaster
      pillars, not water. (Not fire or smoke, but the same rule of thumb: spray as solid polygons.)
  W5. The gorge walls at s 5800-6200 (seat): stacked horizontal slabs, regular, one grey; read as a stone retaining wall more than
      a gorge.

## Deeps (High and Low; up(): High calls 678, Low 505, errs empty at both)

DE1. SEAT LAP AT HIGH every 400 m 200-7000, then 7400-12400 at 400-800 m (three sheets): nothing missing or floating; the shaft
     walls (owner's call), lava, the cliff town, the wheel, pours, monoliths read. s 2200 washed pale (a pad's flash). FINE.
DE2. LOW: one seat sheet and one drone sheet at 200 … 12033: nothing missing; the pale street at s 6200 is the known sun-without-
     shadows. FINE.
DE3. BAKED GLOWS / FAR ROAD / CROWD: `abFeature` at s 200 and 6200: the share over tolerance is below on/on for all three switches,
     but for glowBake the largest single difference is higher off/on than on/on (220 against 143 at s 200; 213 against 132 at
     s 6200): a handful of pixels, most likely one window's light changing with the bake's per-vertex seed. LOW; worth one look at
     the brightest window rows with the bake on and off from the seat at s 6200-7400.
DE4. MONOLITH SEAM (`monolith`, s 12033, cam 14 m off on the road side; props sheet): the seam is a thin pale zig-zag line down a
     dark shaft, from 14 m and on the sheet it READS AS A PAINTED CRACK (a scribble of light), not as a crystal vein: no width, no
     depth, no facets. SURE. The bowls with shards and the yellow crystal collar read. Cure: a sunken groove with a few small lit
     crystal facets standing in it (geometry, it stands off its face), wider at the bottom.
DE5. `balcony` (rail, cloth, door), `shade` (four ropes to the wall), `hoist` (rope to the load) on the props sheet: each is held
     by what should hold it; `hoist` and `monolith` have no far version now (drawn near at every distance: no pop). FINE.
DE6. SOFT FIRE ON DEEPS: Narrows.js / Deeps.js never call `softFlames` (no `_fires`), so "Deeps' gate torches" in the brief are not
     soft fire; the torches at the gate seen from the drone (s 200, Low) are lit fire in bowls drawn some other way (shows' fire, I
     think). NOT LOOKED AT CLOSE. (No `flameGeo` call is left anywhere in src: no polygon flame remains.)

W-LIST, THE FIVE WEAKEST THINGS A DRIVER SEES ON DEEPS:
  W1. The monolith seam (DE4), s 12033 and the other 41 copies along the mesa.
  W2. The cliff-town houses (s 6200-7800, seat): pale cubes with a lit window band and a flat roof, stacked; read as toy blocks
      from the seat. Lack: door reveals, cornices, weathering (4bi: "ASK what is wanted").
  W3. The mesa's crystal clumps (s 12033 cam, s 1000 seat): fans of bright prisms in candy colours, flat-shaded, like Cinder's
      (CI8).
  W4. The giant arch with round knobs at s 1400 (drone; seat 1400): a smooth red tube studded with spheres; cartoon.
  W5. The black-and-white boulders on the mesa (s 12033 cam, right): dark rocks with white spots like cow hide; read as toys.
