# Round 15 review: a second pair of eyes on round 14 (helper "review")

Looked at ONLY the published game (http://localhost/kales0.github.io/rush/index.html) on the owner's card. No code changed.
Each item: circuit, s or camera, what is wrong, how sure, a one-line cure if obvious. "Fine" items say what was looked at.

## SOLSTICE (published index.html, High, noon; round-13 build NOT on the PC (agents/builds/w-test-r13.html 404), so judged on its own)

S1. CROWD, chase camera (cam 8 m behind / 3 m up the road line), start stands s 14960-60 and the barge stand s 7060-7072 (stills 4 m apart). FINE.
    A/B in one frame: crowd dealt with fov 8 (every seat a full figure out to ~600 m), dealing frozen, then the same camera at fov 60 against the true
    dealing (plain at 20 px, speck at 8 px): the far stands (100-300 m) look the same in both; specks read as people (heads, clothes colours, arms up).
    Near stand at 20-60 m: no visible full<->plain change between stills 4 m apart. No stand lost its crowd at any angle I tried (frustum test is per
    450 m square, sphere = all its seats + 3 m). Sure: fairly (stills are JPEG and the chase still has fringing at the edges).
S2. FAR VERSIONS of the light batches on this circuit (found in the page: batches with a far geometry that are not heavy): floodlight, house, lamp,
    hoverstand, crownpylon, floatrock, seastack, seatwin, skylantern; plus block, towercap, junk (round-14 far work). Near beside far:
    floodlight, crownpylon, floatrock, seastack, junk, house, skylantern: same outline, steps, colours, lights. FINE.
    hoverstand far: the four roof masts lose their stays (thin, invisible at ~220 m). FINE. lamp far: the lantern is a lit block (6 m prop, swap at 120 m: a few px). FINE.
    seatwin far: the GREEN CAP of the taller peak is gone (white tip) where near has grass on both peaks; at ~350 m a 58 m stack's cap is ~6-8 px: a driver
      could see the tip go white. Low importance, sure (seen side by side). Cure: keep the cap colour on the far peak's top faces.
    towercap far: the three roof fans (decals) gone, units plain; block far: the facade sign and pale trim gone. Both swap at >230 m: not seen. FINE.
S3. POP as the car approaches: seat sheets s 2000-2160 (20 m apart), 3440-3500 (city), cam stills at seat height s 14780/14800/14820 (Sky Ladder
    cleft and gantries). Nothing popped that I could see; NOTE the seat stills carry heavy motion blur (owner's), which hides small pops. Sure: moderately.
S4. DECALS: block (s 15007, from 60 m): windows, AC units, frames read as real at 60 m; the penthouse box on the roof is bare grey, no window or door
    (geometry, not a decal fault). container (s 11199, from 10 m): stencil on the end, ribs, red band read fine; sits on the ground. FINE.
S5. NEW / REBUILT (props alone, front, behind, below):
    - monolith: FOUR SHARDS HANG IN THE AIR beside the shaft, not touching it, and a cyan spike hangs under its foot. If meant as hovering shards it is a
      choice, but it is exactly "parts floating / disconnected" in the owner's words. Sure it is so built; whether it is wanted: ASK. 
    - balloon (hot-air): envelope fine; the basket is a plain brown cube on four threads (from the side), a bare box against "basic polygonal shapes are
      not acceptable". Cure: wicker texture/`planks`-like decal and a rim, burner frame.
    - pod lantern: the lobed bulb is good; a small flat cyan HEXAGON sits beside the stalk on a hair-thin twig: from the front it reads as a floating
      chip. Low.
    - flag, airship, hoverbuoy, gantry: whole, no wrong faces, nothing floating. FINE.
    - Sky Ladder gantries and cleft walls in place (s 14780-14820, seat height): gantries read (beam, lit strip, braced legs); cleft walls layered and
      textured. FINE. The road in the cleft is nearly black-blue at noon (shade), a strong drop from the open road: owner's call on land shading.
    - A thin dark line straight across the road at a fixed distance ahead in chase stills (s 7060 and s 14960, about 25 m ahead): looks like a shadow
      cascade edge or a crease in the road. Low, not traced.
S6. NIGHTFALL (tod=dusk), seat sheet x9 and cam stills s 1500 (sea, shore), 3450 (city), 12990 (bay road): sea and shore line drawn in front of/behind
    the right things, no foam through land; city windows lit and steady; headlamp pool lies on the road ahead of the nose in every seat still. The
    seat stills are mostly speed lines at 290-400 km/h (owner's). FINE (reversed depth: nothing drawn through anything here).
S7. q=medium (2.45 M tris, 791 calls) and q=low (1.77 M, 754): seat sheets s 60-14800 x9 each, errs empty: nothing broken that High lacks. One Low
    still at s 3460 came out washed pale grey all over; taken again (3440/3460/3480) it was normal: the first frame after a long jump, exposure
    settling. FINE.

## CINDER (High, its own sky)

C1. CROWD, chase camera at s 9990 (start stands both sides, 20-300 m), A/B as S1 (all full figures frozen vs true dealing): the same at a look; the
    specks of the far stands read as people. FINE. NOTE (not a tier fault, the same in both): Cinder's crowd near the camera is drawn very PALE,
    near white, with little of its clothes colour; colours only show past ~80 m. Owner's crowd colours were not changed in r14, so likely older.
C2. FAR VERSIONS (light batches with a far: anvilstand, forge, banner, smelter, crane, columns), near beside far:
    - forge (x1, 118 m, swap ~700 m): the far version's FOUR CHIMNEY TOPS ARE LIT (bright caps) where the near chimneys end dark/open. At 700 m
      four lit dots come on at the tops as the forge goes far and go out as the car nears. Sure (zoomed side by side). Cure: draw the far chimney
      tops in the solid colour as the near ones, or give the near ones the same glow. The far's coal hopper (left) is a funnel on an arm where the near
      is a round bin on legs: not seen at 700 m. 
    - anvilstand, banner, smelter, crane: same outline, steps, colours and lamps. FINE. columns far loses the darker broken blocks at the foot: FINE at 130 m.
C3. A THIN STRAIGHT LINE ACROSS THE ROAD, fixed to the road (moves with it as the camera moves 4 m), pale-and-dark, kerb to kerb, at s ~10000 (two
    in view, ~20 m and ~40 m ahead); the same kind seen on Solstice (S5 last line). The SAME WITH #zrev OFF (`feature('zrev', false)`), so not the
    reversed buffer. Looks like a seam between two road pieces (or a cross-section left out on the straight, r14 "within 4 mm": a T-junction crack).
    Sure it is there; cause not traced. Cure: look at TrackMesh straight-road cross-section skipping (r14 road change) for T-junctions.
C4. DECALS: forge roof windows (lit strips along the roof) read at ~90 m; anvilstand front from 30 m: crowd, lamps, roof all right. Doors not seen
    from the road side. FINE as far as seen.
C5. NEW: skull (props sheet + in place from 25 m, s 4032): a smooth rounded mass with one horn and a row of teeth; up close the bone is a plain
    pale surface with crack lines. Reads as "a big skull" from the road, but is a basic shape close up (already in 4bh NOT DONE). lavapool alone: a
    flat stone ring with a yellow dot (the lava is drawn by Lava.js, not in the prop sheet); in place they are 24-62 m off the road inside the Crystal
    Cave and are not seen from the seat (seat sheet s 5530-6250: lava falls, crystals, no pools in view). Could not judge the pools' banks from a
    driver's view: free cameras land in the cave rock. NOT JUDGED.
C6. q=medium (1.85 M, 654 calls) and q=low (1.23 M, 590), seat sheets x9, errs empty: nothing broken that High lacks (Low: thinner crowd, as meant). FINE.

## STARFALL (High)

F1. CROWD, chase camera s 10720 (start galleries behind the field, 20-250 m), A/B as S1, with two renders a camera so no blur: the two stills are
    indistinguishable (zoomed). Specks behind the field read as a coloured crowd. Saucer stand (s 840) from 60 m: crowd seen through the dome. FINE.
F2. FAR VERSIONS (light batches: tankd, holo, ringpanel, spoke, dome, module, spacer, keel, debris, astronaut, sat, beacon), near beside far:
    all keep outline, steps, colours and lamps. Small losses, none a driver sees at the swap distance: spoke far is an octagon where near is rounder
    (8 m prop, 120 m swap: ~2-3 px of corner); module far loses the nose hatch cross and the band's window decals; beacon far loses its whip
    antenna and its lamp cage becomes a lit oval (4 m prop, 120 m). FINE.
F3. ARM at s 2424 (prop `crane`, x20 on the circuit): alone front and behind, and in place from the road 60 m before it: body, tank, jointed
    yellow boom, head at the spar, spar of truss. Reads as a working machine; nothing floating; nothing through the barrier. FINE.
F4. DECALS: ringpanel windows (lit, framed) read from the road; dome and saucer field: crowd seen through, honeycomb right. SOLAR BACKS at s ~2400
    seen from the road: plain dark teal slabs; the stiffener decals are all but invisible in that light, so the backs read as bare boards. Low-medium.
    Cure: give the back decal more contrast (or a lighter frame line). Convoy containers (prop `freighter`): at sheet size they read as plain
    coloured cubes; the fine corrugation is not visible past ~30 m (the owner may want the old posts back: 4bh says so already).
F5. REVERSED DEPTH: saucer stand dome, gallery fields, a flying freighter's plasma beams and hull from 60 m: drawn in the right order, no jet
    through the hull, no field hiding the crowd. Comet not found in view. FINE as far as seen.
F6. q=medium (1.53 M, 531 calls) and q=low (0.94 M, 493), seat sheets x9, errs empty. Rainbow streaks at the edges of the s 3600 seat stills (both
    qualities) are not in a still camera at the same place: motion blur/fringing of the hoop rings (owner's effects). FINE.

## FROSTBITE (High)

B1. CROWD, chase camera s 10660 (start stands both sides), A/B as S1, three renders a camera: identical but for the JPEG. FINE.
    NOTE for anyone taking stills: the FIRST still after a long camera jump carries strong RGB fringing for two renders (seen on Starfall and here);
    take a third before judging.
B2. FAR VERSIONS (light batches: trestle, lodgestand, chalet, snowman, lantern; plus icepalace), near beside far:
    - chalet (x54, 16 m, swap ~120 m): THE FAR VERSION'S FRONT WALL IS RED where the near is brown timber with only the door red (zoomed side by side).
      At 120 m a 16 m house is ~80 px wide on his screen: a driver can see houses turn from brown to red-fronted as they pass the swap line. Sure.
      Cure: in the chalet's far builder give the front wall the timber colour and keep red for the door only.
    - snowman far loses twig fingers and buttons, lantern far the knob on top, trestle far draws its two cables as one: none seen at 120 m. FINE.
    - lodgestand, icepalace: same outline/steps/colours/lights. FINE.
B3. NEW: fishing camps (s 6480-7120, drone sheet + chase still): four camps of red/blue/yellow huts off the raised ice road, smoke, people;
    from the chase camera on the raised road they are low beside it and small, but there. FINE. (`props`/`find` report fishhut x0: the Remote
    tools do not see them; they are in the world.) Lamp masts with lanterns and festoons along the raised stretch: FINE.
    snowshed (alone, front and behind): one bent of two thin posts with knee braces that cross the post at mid-height like a broken "K", the roof a
    single thin board strip, each foot on a small snow block; as a model alone it reads spindly and not quite joined. NOT seen in place (the gallery
    sits on the avalanche chute; I did not find its s). NEEDS A LOOK from the road.
B4. DECALS: lodge (s 120, from 45 m): windows lit, shutters red/blue each side, dormers lit; read as real at 45 m. FINE.
B5. Ice (road on the lake, s 6480-7120): clear cracked ice over dark water, kerbs and festoons drawn in front of it, open-water hole at s 7120 with a
    clean edge. Nothing drawn through. FINE.
B6. q=medium (0.98 M, 299 calls) and q=low (0.54 M, 249), seat sheets x9, errs empty: FINE.

## DEEPS (High)

D1. FAR VERSIONS (light batches: viahead, forgestand, adobe, clifftower, hoodoo, crystal_0/1; slab not shown), near beside far: same outline,
    steps, colours, lit windows. adobe far loses the two rows of dark beam ends (vigas) along its walls: ~2 px at 120 m. FINE.
D2. NEW / REBUILT (props alone): viapier (a raked strut between two footing pads: correct for a raked pier), cablestation (lit house on a frame with
    wheel, cable, mast lamps: reads as working machinery), cinderpost / crystalpost (grid posts: placed, 10 each, 16-17 m off the road at s 8),
    wallpipe, rooftank, cliffhouse, cliffhall, front_arch, front_shutter, clifftower, hoist: whole, no faces the wrong way, nothing floating.
    The wallpipe's open end shows its hollow inside, fine where it enters a wall. FINE.
    In place (drone sheet s 100, 140, 8305, 8449, 9745, 10553, 10600, 12500, 40): start gate, the grid posts lit, the road over the Drop, lava
    rivers with banks, cliff houses and halls with lit windows. The piers under the deck over the Drop were NOT seen from the drone at 8305/8449
    (my free camera at the first `viapier` landed inside the shaft's lava wall). NEEDS A LOOK from below/beside at s ~96-150 of the Drop.
D3. DECALS: cliff houses / halls / towers windows (lit, framed) read from the drone at 70 m and in seat stills s 6000-7830; shop fronts alone
    (front_arch, front_shutter) read as stone and timber. FINE as seen.
D4. REVERSED DEPTH: lava rivers and banks (s 9745-10600), shaft walls: nothing drawn through anything. FINE.
D5. q=medium (2.77 M, 754 calls) and q=low (2.31 M, 711), seat sheets x9, errs empty.
    LOW ONLY, second time today (also Solstice S7): one still of the nine comes out WASHED PALE all over (Deeps Low s 1500; Medium at the same s is
    normal). Both times on Low and after a jump. If it is exposure starting from a wrong value after a teleport, a driver would see it as a pale
    flash after every RESPAWN on Low. Sure it happens in stills; whether in play: NEEDS A LOOK (respawn on Low, watch the first frames).

## WAKE (High)

W1. FAR VERSIONS (light batches: quaystand, ribarch, vertebra, bonepile, floeberg; plus whalecamp), near beside far: same outline, steps,
    colours. whalecamp far keeps two of its four strings of lamps (34 m camp, swap ~200 m: the strings are ~1 px there); bonepile far sits on a flat
    diamond of ice where near has rounded floes. FINE.
W2. NEW (props alone + drone sheet s 1150-1280, 2400, 5000-6400):
    - whale (prop `whale`, 254 TRIANGLES for a 66 m creature): from the side it is a few flat facets, a long tusk, and two flipper SLABS standing off
      the body like boards. From the drone at s 1150-1190 it reads as a dark whale shape in the green water, but close it is a basic polygon
      shape; `whaleback` (982 t) beside it is far better. Sure. Cure: build it like `whaleback` (or reuse whaleback's body), flippers as tapered fins.
    - bergslab (x1, 177 m, s ~2400): a stepped ice PYRAMID, terraces even all round: reads as man-made from the drone. Low-medium; ask.
    - blowhole (dark pool in an ice ring), blowrim (ring of ice shards), floeberg, farberg, piergirder: FINE.
    - Under the deck at s 528 (pier girder): girder on a pier cap with two raking braces, crosshead under the deck: reads functional. FINE.
W3. REVERSED DEPTH: sea, the shore's foam and shallows (s 1150-1280), ice floes, bergs through haze: drawn in order, foam on the waterline. FINE.
    The pale straight strip beside the road at s 5000-6400 (4bh NOT DONE) is still there (drone s 5000, 6400).
W4. q=medium (0.97 M, 373 calls) and q=low (0.67 M, 339), seat sheets x9, errs empty. Medium s 1200 came out WASHED PALE (the second still of the
    sheet, after the first long jump): so the pale still of S7/D5 is NOT Low-only; it is the first still after a long jump at Medium or Low (3 of
    ~14 sheets). Likely exposure re-adapting after a teleport; worth checking a respawn. Low.

## RAPIDS (High)

R1. FAR VERSIONS (light batches built/hut/rock: riverstand, sampan, stilthouse, karst; plus pagoda), near beside far: riverstand, sampan,
    stilthouse, karst keep outline, steps, colours, lamps. FINE.
    pagoda far (55 m, swap ~330 m): the window decals with frames become plain PALE panels, and the top tier's wall reads white where the near is red
    with framed windows: the far pagoda is noticeably lighter/whiter. Medium-low (at 330 m it is ~50 px tall). Cure: far window panels in the
    near's lit-window tone on the red wall, not pale cream.
R2. Rivers and the water road (seat sheet s 1130-7400): water drawn under kerbs and banks, nothing through it. The tan/pink rail faces at Skyfall
    s 4100 (4bh NOT DONE) still there. Tufts not seen from the seat at these places. FINE / known.
R3. q=medium (1.24 M, 406 calls) and q=low (0.75 M, 353), seat sheets x9, errs empty: FINE.
(Not done on Rapids: the Veil close up, pagoda windows in place, tufts close: out of time.)

## DREADNOUGHT (High)

N1. FAR VERSIONS (light batches: fighter, frigate, roadpod; plus conveyor, spacerock heavy): fighter, frigate, roadpod keep outline, steps,
    colours, lamps. conveyor far (17 m, swap 120 m): the belt frame, its posts and the yellow handrail are gone, a flat plank strip remains:
    ~1-2 px rail at 120 m. FINE.
N2. NEW / REBUILT (alone, front and behind): derrick (red lattice on a platform with winch house and ramp: reads functional), conveyor house/belt
    on its beam with rail, deckstand back (now braced bays with stair), lighttower (generator trailer, mast, lamps), ports (hatch decals on the
    strip), bridge (decks, plates, mast): whole, no faces the wrong way, nothing floating. FINE.
    Drone sheet s 300-9000: quarry faces pale and bedded with scarps (5050, 7500), derricks and light towers on the empty stretch; the quarry's dark
    east side at s 4300 (known). FINE / known.
N3. q=medium (0.92 M, 295 calls) and q=low (0.57 M, 259), seat sheets x9, errs empty: FINE.
N4. The pale-washed first still after a jump appeared here AT HIGH too (drone sheet, first tile s 300). So S7/D5/W4 are one thing: the first frame
    after a long camera jump is drawn pale (exposure re-adapting), at every quality. Only matters to a driver if a RESPAWN shows it. Low.

## NOT LOOKED AT (out of tool budget; ~190 calls used)
- Crowd in live motion with `run(true)`: the game holds its last still in a background tab, so live stills are not possible here; I emulated motion
  by stepping the camera 4 m between stills (S1) and by the freeze A/B (S1, C1, F1, B1). 
- Item 3 not seen close: Solstice towercap/house/huts/junk in place, Deeps wallpipe/rooftank in place, Starfall sat, Wake Stalwart containers and
  lantern chains, Dreadnought carrier jambs, Cinder anvilstand doors, Rapids tufts and pagoda in place.
- Item 4 not seen: Rapids' Veil close, glass pipes and flumes, cars' exhaust, Starfall comet, shadows at grazing angles in detail, headlamp pool on
  anything but Solstice at dusk.
- Item 5 not seen in place: Deeps piers under the deck over the Drop (D2), Frostbite snowshed (B3), Solstice crownpylon leg ends.

## SUMMARY OF FAULTS FOUND (most visible first)
1. C3 / S5: thin straight line across the road, fixed to the road, kerb to kerb (Cinder s ~10000, Solstice straights), not the reversed buffer:
   probably a T-junction crack where the r14 straight-road change leaves out a cross-section. Look at TrackMesh.
2. B2: Frostbite chalet far version has a RED front wall (near: brown, red door): houses change colour at 120 m.
3. C2: Cinder forge far version's chimney tops are LIT; near tops dark: four lights switch on/off at ~700 m.
4. W2: Wake whale is 254 triangles: flat facets and slab flippers: below the bar close up.
5. S5: Solstice monolith's four shards float free beside the shaft (owner's "parts floating"): ask whether wanted. Balloon basket is a bare cube.
6. R1: Rapids pagoda far version is lighter (pale window panels, white top tier).
7. F4: Starfall solar backs read as bare dark boards from the road (stiffener decals too faint).
8. S2: Solstice seatwin far loses the green cap of its taller peak.
9. N4: first frame after a long camera jump drawn pale at any quality (check a respawn).
10. B3: Frostbite snowshed bent looks spindly/not joined alone; not seen in place.
Crowd (item 1): no visible change at the 20 px or 8 px lines on Solstice, Cinder, Starfall, Frostbite; specks read as people. Cinder's near crowd
is very pale (not a tier fault).
