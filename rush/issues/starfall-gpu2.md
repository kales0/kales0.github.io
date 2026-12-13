# Starfall: GPU review 2 (after round 12), driver's seat, High, owner's Chrome

Circuit loaded: up() ready, length 10761 m, errs [] (none), props 1867, draws 480, tris 2.93 M, calls 614.
STATUS: V, A, B, C and D done. The FINAL RANKED LIST is at the bottom.

## Part V: do round 12's fixes hold?

- STA-1 `x_crate` ends (s 10391, cam close): HOLDS. Both ends ribbed, painted band, amber/red lamps; reads as containers even in the dark.
- STA-4 / the Spindle as one tower (`spindle`, props/spindle.js, at 2517,618,-117; seen from cam 100 m off, from the seat s 5460, drone 5560, props front/behind/below): HOLDS. One stacked tower of cans with collars, lit ports, running lights; nothing interpenetrating.
- STAR-G2 Gravity Lattice as frames (seat 4500, 4860, 4900; props `girder`/`girder_p`): HOLDS as frames of cubes (scaffolding runs, not a tangle of loose wire cubes). Each cube alone is still a plain square truss box with X-braces (see part C), acceptable at the distance it is seen.
- STAR-G7 `holo` signs with projectors (seat 9400, props front/behind/below): HOLDS. Framed sign with posts, projector heads, scan lines, lit strips; no longer a flat slab.
- STAR-G4 rounder asteroids (seat 1920/1980; props `asteroid`, `deeprock`): HOLDS. Smooth rounded rocks with surface detail, no big facets.
- STA-5 `ringpanel` windows (seat 780; props): HOLDS. Rows of framed cabin windows, some dark, marker lamps.
- STAR-G17 tanks with straps (`tank`/`tankd`, seat 7560/7600/7625, props): HOLDS (straps, polar caps, mast, skid). Still three plain yellow spheres per cluster, floating in open space (designed).
- STAR-G16 dome edges / saucer emitter (seat 1200; props `saucer` below): HOLDS. No flat green discs; dome rims read as lamp strakes; saucer underside has ribs and an emitter ring.
- STAR-G3 convoy = container freighters with soft exhaust (shows/convoy.js, props/convoyship.js; seat 5460 with zoom, drone 5560 with the show running): HOLDS. Long spine of coloured containers, engine block, three soft tinted blue plumes (no polygon cones, no white discs).
- Plume.js exhaust as a soft volume (seen on the convoy, drone 5560): HOLDS.
- STAR-G1 tube pads on glass (TrackMesh M8; seat 1440, 1680, 1920): HOLDS. No teal sheets across the tube.
- Pipe hoops / gates as trussed segmented arches (TrackMesh; seat 2690 zoomed, 3360): HOLDS. Segmented yellow arch with collars and dark deck-clamped feet; the 3360 gate ring reads as a fitted ring with emitters.
- STAR-G15 `x_gantry` legs at the road edge (Extras.js; drone 7632, cam close): HOLDS. Beam spans the road on lattice legs standing at the road edges; signs on the beam.
- `x_shuttle`, `x_hauler` (fights settled; props front/behind/below): HOLDS. Read as modelled; no holes or floating parts seen.
- Road roughness floor 0.3 (no white smears, M9; seat 1440-1920): HOLDS mostly. No white smear sheets; the headlamp pool on the road ahead is soft. But see A: the road surface right of the car still shows a grainy silver sheen in the dark at s 10391 (cam), not sure if it is the same thing.
- STAR-G18 `debris` (props): PARTLY. From behind it reads (plated, banded, port); from the front it is still a bent slab with a ladder and a rod, 402 tris.
- STAR-G6 near rocks at s 8700-9120: see part A (seat 8900 still looked thin near the road).
- Landing ends, flyover undersides: see part A/C (looked for on the lap).

## Part A: seat lap, a still every 60 m (s 0-10740, settled, pump=1)

Findings with s (rough rank):
- A1 s 2100, 2220, 2400-2460, 7140, 7260, 9420, 9600 (boost pads): the pads read from the seat as big flat saturated teal sheets with a chevron, glowing evenly, filling the lower third of the frame as the car runs over them. Not the boost flash (that is a whole-frame wash); this is the pad face itself. TrackMesh pads.
- A2 s 1260-1920 (Zero-G Tube walls), 4080, 9960-10500 (home straight apron): a hard silver streaky / grainy sheen on the road and tube walls on the sun side, brightest at 1380, 1800-1920 and on the wide apron 10260-10500. Reads like brushed glitter, not asphalt or plating. (STA-3/STAR-G14 seen again; still there after the roughness floor.)
- A3 s 2160-2580, 3900-4080, 9960-10620: the sun is a hard white-hot disc with a halo in most frames (STAR-G9 seen again, not changed in round 12).
- A4 s 8220-8940 (after The Twin, before the holo field): empty. Road with barrier only; asteroids only far overhead, nothing near the road for about 700 m. STAR-G6 "near rocks" do not show from the seat here.
- A5 s 2220-2460: empty near the road (only far asteroids) for about 250 m between the tube exit and the Sunfields.
- A6 s 4440-5160 (Gravity Lattice): the frames read as scaffolding, but many cubes carry glowing orange / pink / teal edge strips, so at 150-300 m (5040-5160 right side) they read as neon wireframe boxes again. Answer to STA-R4: yes, from 200 m it still reads as lines.
- A7 s 4740-5040 (left barrier along the lattice straight): the barrier wall is a long flat pale-grey slab with no detail, very bright against the dark; reads as untextured.
- A8 s 5880 (right), 6360 (left): big flat dark-blue slabs with diagonal teal light slashes beside the road (the Ring/structure seen at the loop approach): flat panels with stripes, reads as a prototype. Not sure which prop (see C).
- A9 s 2940, 3420, 3840 (Sunfields, centre of the road ahead): a pale structure across/over the road with a strong white bloom on top; from 300 m reads as a white-hot blob on a bar. Not sure what (see C).
- A10 s 960-1020 (top of the drum climb): a large object passes very close over the left of the car (white smeared panel at 960, yellow-and-grey plated block at 1020 filling the top-left). Not sure if it is too close to the road (see C).
- A11 s 8760: the whole frame and the car go noticeably darker than 8700/8820 (a dark patch). Not sure of the cause.
- A12 every frame: the car's nose insets (owner's call, not listed).

Seen and fine: 0-120 pit lane and gantry; 180-900 drum climb (windows, panels); 1080-1200 domes; 2640-3780 hoops/gates/Sunfields arrays; 5400-5880 convoy, holo, Spindle; 5940-6540 loop approach; 7020-7080 big asteroid; 7380-8160 tanks, Twin spiral tube; 9000-9660 holo signs; 10560-10740 pit entry.

## Part B: drone pass, a still every 250 m

- Drone 500, 750, 1000, 6000, 6500: camera inside the drum / loop geometry (drone clipping, not a fault).
- Drone 7250: whole-frame grey wash over a boost pad (the game's boost flash, not a fault).
- B1 (correction to A4) drone 8500-8900: near rocks DO stand round the road here (big asteroids 30-80 m off), but they sit below and beside the deck, out of the driver's eye line; from the seat at 8220-8940 the road still reads empty. So STAR-G6's fix exists but does not show where it matters.
- B2 drone 4500-5250: the lattice frames are white tube-truss cubes; a stack hangs below the road edge at 4750 on nothing (space: allowed by the story), others float above. Reads as scaffolding from here; fine from above.
- B3 drone 9250-9500, 2250-2500: boost pads seen from above are large bright teal chevron fields; confirms A1.
- B4 drone 2750-3750: the Sunfields arrays are huge flat dark panels with a grid; from the drone they read as flat cards (backs plain). From the seat they are dark and acceptable.
- Drone LOOKED FINE: 0-250 pit, 1250-2000 (tube from outside, domes, tanks), 3000 gate ring with its hanging pod, 5500-5750 convoy/holo/spindle, 6250 loop entry, 6750-7000 plasma hoops (known R2), 7500-8250 Twin and spiral tube, 9000-10750.

## Part C: every prop alone (front, behind; flyers/hangers also from below), then closer looks

All 45 props on the props sheets (0, 12, 24, 36 from the front and from behind 180; module, sat, hub, shuttle, freighter, capital, moonlet, keel, x_head, beacon, spacer, deckrib, spindle, girder_p, holo, tankd, x_crate, asteroid, debris, ringpanel, saucer, x_shuttle, x_hauler also from below -0.3). No face the wrong way, no see-through part, no floating part seen on any of them.

Props that read as prototype or plain:
- `x_spout` (x12, 2316 t, Extras/kit; pairs at s 2936-3896, 68 m off): a pink twisted column with three flat cyan rings on a yellow plinth; the column is a solid glowing polygon shape (a "plasma spout" as a lit mesh, not a soft effect). From the seat they are the pink spiked lines either side at 3300-3360.
- `x_boardpost` (x2, 436 t, Extras.js, s 7632): thin square tubes in a tripod with a flat disc on top; still bare (STAR-G18 not changed).
- `saucer` back (x4): the grandstand's back is one plain grey box wall with steps; front and underside are good.
- `shuttle` (x4) and `freighter` (x2) from behind: engine mouths are flat evenly glowing cyan discs (no bell depth). Seen at 100+ m only.
- `portal` (x3, s 8-136, the pit straight): a thin bent beam with a pink panel; simple, but it is a light frame over the pit lane.
- `ringend` (x2) a plain square column; `spoke` a flat disc with blocks (both known R5, not listed again).
- `girder`/`girder_a`/`girder_b`/`girder_p`: clean square tube-truss cubes with X braces; good alone; the problem is how they read in place (A6).
- `deeprock` (180 t) a faceted lump: only ever 1 km+ away, fine there.
- `dome` trees are round green balls on sticks (small detail, seen only from the drone).

Closer looks at suspects (settled stills, at/drone/cam):
- A9 identified: the pale bar with a white-hot top at s 2940, 3420, 3840 is a `keel` (tank hung on a truss with a top beam) standing in the Sunfields jump gaps; the car flies past it (car in the air at 3870). Not in the way; its top beam's face catches the sun and blows out white from the approach.
- A8 identified: the flat dark-blue slabs with teal strips at s 5880 and 6360 are the outside/underside of the loop's deck (drone 6370): a panelled band with one cyan stripe; no girders or lamps visible on that face. TrackMesh.
- A1 close (s 7120): the pad is a dark grating with a thin pink frame, but the chevron itself is a huge flat evenly lit teal shape; from the seat that shape is what you see.
- NEW C1 (s 7120, chase view on the pad): the player car's boost flames are two solid pale-blue cones (polygon cones, open-ended, flat-shaded) behind the car. `ConeGeometry` flames in src/render/CarModel.js l.474/578-591. Seen whenever the car boosts in the chase view (every circuit).
- A7 close (s 4820): the barrier is riveted grey panels; acceptable close; only from the seat at speed does it read as a flat pale slab (low priority).
- A10 (s 950-1020): with the camera in chase mode the frames show the car on the drum's banked deck; nothing passes through it. Withdrawn (the s 960/1020 seat smears were the drum structure close above the deck).
- A11 (s 8740-8780): the road and car are darker here than either side (the road edge lamps stop?); not sure of the cause. Low priority.
- Note on the tool: from about s 6340 on, `at`/`sheet` started giving chase-camera frames instead of the seat (the game's own view cycling?), so the last closer looks are from behind the car.

## Part D: FINAL RANKED LIST (most noticeable to a player driving fast first)

STARFALL-H1. s 2100, 2220, 2400-2460, 7120-7260, 9420, 9600 (boost pads, also drone 2250-2500, 9250-9500). The pad's chevron is a huge flat evenly glowing saturated teal shape that fills the lower third of the frame as the car runs over it; the grating and frame round it are lost. Reads as a glowing decal, not a fitted pad. Pads, src/render/TrackMesh.js. KIND MODEL. SIZE M. WHOSE: shared, src/render/TrackMesh.js.
STARFALL-H2. s 1260-1920 (Zero-G Tube walls), 4080, 9960-10500 (home-straight apron), road beside the car at 1010 and 10391. A hard silver streaky/grainy glitter on the road and tube walls on the sun side; on the apron it reads like brushed metal glitter, not a surface. (STA-3/STAR-G14 seen again; the roughness floor did not remove it.) src/render/RoadDetail.js / RoadPaint.js (road), TrackMesh.js (tube walls), not sure which term. KIND LIGHT. SIZE M. WHOSE: shared.
STARFALL-H3. Every boost, chase view (seen s 7120). The player car's boost flames are two solid pale-blue polygon cones behind the car, against the owner's "no exhaust as polygons". `flame` ConeGeometry, src/render/CarModel.js l.474, l.577-591, l.733-735. KIND MODEL. SIZE M. WHOSE: shared, src/render/CarModel.js (all circuits; Plume.js already has a soft volume that could serve).
STARFALL-H4. s 8220-8940 (after The Twin, before the holo field). Empty from the seat for ~700 m: road and barrier, asteroids only far overhead. The drone shows near rocks there (8500-8900) but they sit below/beside the deck, out of the driver's eye line, so STAR-G6's fix does not show where it matters. Starfall.js (near-rock placement for G6, `_deep`/`_everywhere`, not sure which). KIND EMPTY. SIZE M. WHOSE: circuit (src/world/scenery/Starfall.js).
STARFALL-H5. s 4440-5160 (Gravity Lattice; worst 5040-5160 right side). Many lattice cubes carry glowing orange/pink/teal edge strips, so at 150-300 m they read as neon wireframe boxes again; close and from the drone they read as scaffolding. (Answers STA-R4: yes, still lines from 200 m.) `_lattice` and props `girder`/`girder_a`/`girder_b`/`girder_p`, Starfall.js ~l.4010. KIND MODEL. SIZE M. WHOSE: circuit.
STARFALL-H6. s 2160-2580, 3900-4080, 9960-10620 (most frames facing the sun). The sun is a hard white-hot disc with a halo. (STAR-G9 seen again, not touched in round 12.) Sky / sun sprite, src/render/Sky.js (not sure). KIND LIGHT. SIZE S. WHOSE: shared.
STARFALL-H7. s 5880 (right), 6360 (left), approach to the loop. The outside/underside of the loop's deck shows as big flat dark-blue panelled slabs with one cyan diagonal stripe; no girders or lamps on that face, reads as a plain panel. Flyover/loop underside, src/render/TrackMesh.js. KIND MODEL. SIZE M. WHOSE: shared, TrackMesh.js.
STARFALL-H8. s 2936-3896 (pairs 68 m either side of the Sunfields jumps). `x_spout`: a solid pink twisted glowing column with three flat cyan rings on a plinth, a "plasma" effect made as a lit mesh. From the seat: pink spiked lines either side (3300-3360). Model in src/world/kits/starfall.js (x_spout), placed by src/world/Extras.js l.690-699. KIND MODEL. SIZE M. WHOSE: circuit kit (kits/starfall.js) + Extras.js placement.
STARFALL-H9. s 2220-2460 (tube exit to Sunfields). Empty near the road ~250 m (only far asteroids). Starfall.js. KIND EMPTY. SIZE S. WHOSE: circuit.
STARFALL-H10. s 2940, 3420, 3840 (Sunfields jump gaps, centre of view on approach). The `keel`'s top beam catches the sun and blows out to a white-hot bar with bloom straight ahead of the driver. `keel` Starfall.js l.828 (keelB). KIND LIGHT. SIZE S. WHOSE: circuit.
STARFALL-H11. s 4740-5040 (left barrier along the lattice straight). From the seat at speed the barrier reads as one long flat pale slab, too bright against the dark (close up it is riveted panels and fine). Barrier, TrackMesh.js (not sure). KIND LIGHT. SIZE S. WHOSE: shared.
STARFALL-H12. s 7632 (The Twin gantry). `x_boardpost`: bare square tubes in a tripod with a flat disc; still prototype-grade (STAR-G18). src/world/Extras.js l.204/421/431. KIND MODEL. SIZE S. WHOSE: shared, Extras.js.
STARFALL-H13. Props seen from behind at distance: `saucer` grandstand back is one plain grey box wall; `shuttle`/`freighter` engine mouths are flat evenly glowing cyan discs. Starfall.js (`saucer`, `ferryB` l.2987, `freighter`). KIND MODEL. SIZE S. WHOSE: circuit.
STARFALL-H14. s 8740-8780. The road and car go noticeably darker than either side. Not sure of the cause (lamps or spill gap). unknown. KIND LIGHT. SIZE S. WHOSE: unknown (probably TrackMesh `roadSpill`).

Round-12 fixes, in short: HOLD 14 (STA-1 crate ends, Spindle, lattice as frames, holo, asteroids, ringpanel windows, tanks/straps, domes/saucer, convoy freighters, Plume exhaust, tube pads, hoops/gates, x_gantry, x_shuttle/x_hauler); PARTLY 3 (`debris` front still a slab; G6 near rocks out of sight from the seat; road roughness: no smears but glitter remains); NOT JUDGED CLOSELY: landing ends (the Sunfields landing deck at 3900 reads clean from the seat; no close look).

LOOKED FINE: s 0-180 pit lane, gantry, pit buildings; 180-900 drum climb; 1080-1200 domes; 2640-3780 hoops, gates, Sunfields arrays (seat); 5400-5880 convoy, holo, Spindle; 5940-6540 loop approach and loop; 7020-7080; 7380-8160 tanks, The Twin, spiral tube; 9000-9660 holo field; 10560-10740 pit entry. Drone 0-250, 1250-2000, 3000, 5500-5750, 6250, 7500-8250, 9000-10750.
NOT LOOKED AT: the side branches (The Girder, the other arm of The Twin) from the seat; night/other light (the circuit has one light); Medium quality; the convoy ships' exhaust from the seat at full gain (seen from the drone only); landing ends close up; the last closer looks after s 6340 came out in chase view, not the seat.
ALREADY LISTED BY THE FIXERS AND SEEN AGAIN (not ranked): STA-R2 plasma hoops s 6600-6960 (plain yellow glowing hoops, confirmed); STA-R5 spoke/ringend; car nose insets (owner's call).
