# Dreadnought (night circuit)

## Now

This section is the truth for this circuit. Rewrite it in place whenever the circuit is worked on (rule in `docs/README.md`).
It was written on 14 December from that day's work and the owner's list; the notes below it have NOT yet been distilled into it.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Broadside Belt"; names and details have moved since, so confirm with the owner before leaning on it, then rewrite this paragraph.
- World: High Orbit, the fleet.
- Look: red and gold nebulae, gunmetal, cream and signal red.
- Signature: off a carrier's catapult, down a battleship's gun deck while she fires, once round the outside of her hull, out of her bow gun onto a cratered asteroid.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### Open, asked for by the owner
- Nothing recorded on 14 December.

### Changed on 14 December
- Nothing specific to this circuit.

## Notes from the old log that mention this circuit, oldest first

Sorted here by a script from the dated log. A later note overrides an earlier one. Fold each into "Now" and delete it from here when this circuit is next worked on.

### 2026-12-07-and-before · 4d-4 — the batch after `1796605268-d158`

- Dreadnought Run's gun deck: the turrets stood 14 m along from the rings that are the things you hit (the stagger was on the wrong side: in `Broadside._guns`, `X` is the road's LEFT). The scenery moved; the collision and the line through did not.


### 2026-12-07-and-before · 4d-6 — after `1796613661-73c0`

- **Dreadnought Run**: its own `carrier` ends at the catapult (Broadside's ran on under the flight with a prow that stood up into it). Fork signs use the `sign` glow anim, which fades them out between 420 and 760 m (in space they were bright squares drifting across the planet).


### 2026-12-09 · 4n · The circuits' pictures are staged shots, and how each was taken is on record (9 December 2026)

- Published as `1796799260-aa84` (over `1796799054-adeb`): Frostbite Peaks back to the Glacier Loop picture; Dreadnought Run pictured along the hull (Keelhaul).


### 2026-12-11 · 4ai · The driving tests drive the whole game; the shop in the road; the Cinderback's eyes (11 December 2026)

- FOR A PERSON TO JUDGE (lap-test says where a car was lost; these are races among seven rivals with a driver that does not look where the others are, on circuits not touched today, and none of them is a fault of the game): Cinder, after The Cutback (sample 3654, 87 s) and after Leap of Faith (sample 1648, 37 s); Dreadnought, the second lap at sample 3310 (185 s), twice; Starfall, weaving, sample 4471 (222 s). The node race-test loses the car once in four on Dreadnought too, and never on Cinder driving the middle.


### 2026-12-12 · 4as. Part 6 on every circuit: positions, motion, and the props that were still weak (12 December)

- **Starfall / Dreadnought**: everything placed loose in Starfall claims its room (no dome in a module, no satellite in an
  array); bay deck and ribs, x_crate/x_hauler, Broadside beacon, bridge; rocks keep clear of beacons and rigs.


### 2026-12-12 · 4au. Round 7 merged on six circuits; the owner softens "not earth" (12 December)

- **Starfall / Dreadnought** (log: review/progress-r7-starfall-dreadnought.md): drives (seven gimballed chambers in a finned
  shroud), turret, casemate, x_turret, bridge under armour plates, crane clamped to the truss it builds, cratered rocks
  (`craterRock`, shared; `deeprock` for the far belt), the shuttle is a station ferry (+ `shuttlefly`), the fighter a
  fleet craft, hardsuit astronaut. Placement: a drive plume ran 8 m under the road (drive lowered); beacons, rigs, dishes,
  satellites and modules keep their lines clear of road; fighters out of the crowd stands; a glowAnim stopped the glow
  moving with its body on x_head, x_hauler, x_drone (removed).


### 2026-12-12 · 4av. Rapids and Wake round 7, Starfall and Dreadnought round 8 (12 December, late)

- **Starfall / Dreadnought** (review/progress-r8-starfall-dreadnought.md): the freighter convoy flew through the ferries'
  pattern (raised); parked shuttles out of the bay wall; fighters spaced on the deck. The `fighter` is an original space
  interceptor (+ `fighterfly`), astronauts life-sized (they were 5–9 m giants) with round limbs, pack and tether; holo,
  capital, saucer, ports, the carrier (air fields across the hangar mouths, lifts, catapult housings, arrestor emitters,
  deck-edge armour and lights); kit `x_shuttle` is the ferry at a tenth size (was an Earth orbiter).


### 2026-12-13 · 4az. CHECKPOINT: rounds 8/9 of the last three helpers merged; everything verified on a quiet machine (13 December)

- **Starfall / Dreadnought round 10** (review/progress-r10-starfall-dreadnought.md): the DRIVER'S EYE tour was only begun
  (Starfall s 0–5400 read; no fixes): its ranked findings are in the list of what remains, below and in NEXT.md.
  `tools/tour.mjs`: a frame whose s falls in a jump gap puts the car in mid-air and every later frame of that page is black
  (gaps: starfall s 2886–3037, 3337–3488, 3788–3938; dreadnought s 440–611, 3089–3360, 7898–8100): skip them, new page every 36.


### 2026-12-13 · 4bf. ROUND 12 (13 December): every circuit read and fixed ON THE OWNER'S GRAPHICS CARD. Published `1797159666-4567`.

- DREADNOUGHT: the rock smooth-shaded, Crater Rim wall, regolith colours; the auger as a screw conveyor (props/auger.js); a
  spoil conveyor line s 6239-7487 (props/conveyor.js); `bridge` tower rebuilt (props/bridge.js); turrets' rear and side faces;
  deckstand roof; Borehole lining rings.

- Dreadnought: rock top still one broad smooth surface from the Keelhaul; conveyor head/tail houses simple; frigate bell
  interiors cream-white (`frigateB`, Dreadnought.js); G14, F4, G15 not settled.


### 2026-12-13 · 4bg. ROUND 13 (13 December, afternoon): a second independent review of every circuit, then fixes. Built on 4bf.

- ROAD (render/TrackMesh.js, RoadDetail.js; Game.js headlight only): `roadSpill` tops up LIGHT not brightness (stones keep
  contrast; want = 0.06*spill + 0.028); pads are outlined chevrons at half light (no cyan/teal slabs); glitter faded with
  distance; the ploughed lane on ice is at most 11 m each side with snow banks, edge lines and marker lamps; a flume's outside
  is a plated shell with hoops; pipe glass nearly clear with a frost band; launch gates calmer; landings have trussed edge
  girders, approach lamps and a lit threshold; inside a pipe the road takes light from the pipe (`PIPE.value[3]`, 0.09 after
  the coordinator lowered it from 0.16: it washed Dreadnought's Borehole); THE HEADLAMP is a dipped beam (a mask over the
  SpotLight, range 64 m, levelled in the air) so landings ahead are no longer lit to a white slab; near pool unchanged.

- DREADNOUGHT: THE CRATER RIM WALL OF ROUND 12 HAD BEEN MIRRORED (it crossed the road): fixed and bedded; stragglers beside
  the road; Tractor Beam rings as emitter drones; bells with recessed chambers; Borehole bore; spoil heap; and a first pass at
  the rock top (props/rockface.js crater rims, a quarry face with benches; props/quarry.js machines): UNFINISHED, see below.

- DREADNOUGHT quarry and crater rims: built, loads, seen once from above: reads dark, benches like a few wide flat cuts, a
  strewn boulder inside the cut; scarps not placed; machines not seen alone; never seen from the Keelhaul seat. Either finish
  it or switch off the `_face` step in Dreadnought.js. Also: conveyor houses, turret gunhouse, deckstand back, s 6480-7500
  empty from the seat, G14/F4/G15/H7 looks, bell liner seams.

CHECKS ON THE PUBLISHED ROUND-13 BUILD (`1797174501-a313`, 3200102 bytes; over `1797159666-4567`): cloud `check.mjs quick`
all clear on 8 circuits; `lap-test.mjs <id> boost` PASS on all 8 (nothing threw; geometries, textures and heap level from
start to end); on the owner's card `up()` errs empty on all 8 at High. Looked at on the card in the final build: Dreadnought's
Borehole (road mid grey, headlamp pool visible), Wake's Blue Room (road dark blue-grey), Solstice at nightfall (dark road, warm
pool, coloured edge lines). NOT run on the final build: zfight / inside-out / fingerprint tools, q=medium.


### 2026-12-13 · AFTER ROUND 13, THE SAME DAY (the owner's own findings, fixed by the coordinator)

- STARFALL'S STATION FERRY (props `shuttle`, `shuttlefly`: `ferrySec`/`ferrySkin`/`ferryB` in scenery/Starfall.js). The owner
  of the old one: "too.. simple, blocky, childish.. not sleek .. back fins would do nothing in space .. no elegant curves (I do
  like edges but they are all straight) .. engines not scifi enough, not emitting good light or trails .. round engines
  suggest chemical engines but these people are more advanced". REBUILT as one lifting body: ten chine lines, each a curve,
  through 31 stations (smooth along a strip, a hard edge across a chine: `ferrySkin` gives each strip its own normals); a
  leaf-shaped wing flowing out of the flanks; nothing standing up (no fins, radiators or nacelles); canopy band, spine,
  docking ring, light-line on the wing's edge; THE DRIVE is a slot with emitter vanes in the stern and a seam in each wing's
  trailing edge, and in flight three flat ribbons of light (Plume.js slots, added to each mover). Seen flying from two sides
  and parked on its gear. Starfall start line 3.37 ms. (What he said of that ferry is about that ferry: it is NOT a taste to apply to every other craft.)
  The other ships (Starfall's freighters and convoy, Solstice's interceptors, the Dreadnought's fleet) have NOT been reworked
  to this standard.


### 2026-12-14 · 4bj. ROUND 16 (14 December): a review of round 15 and its cures, soft fire everywhere, fewer draws again, engine leftovers. Built on 4bi. Published `1797215209-03a4` (over `1797203824-5c4a`).

- The mammoth's leg hair is still the old pleated locks. Dreadnought's faceshovel: its bucket is joined to nothing, but no
  driver can see it (s 3896, 145 m off, behind rock or a tube from every road position tried), left.


### 2026-12-14 · 4bk. ROUND 17 (13 December, late; 14 December UTC): what a "card-bound" frame really is, fewer draws and state changes, fire that obeys depth, a review of round 16 and each circuit's weakest things. Built on 4bj. Published `1797222637-7b95` (over `1797215209-03a4`).

- the cockpit drawn first in its own nearer depth slice (`noNoseFirst`; shows as the `pre` pass in `prof`). No gain on his
  card (alternated four times at Dreadnought's start: 4.05 against 4.09 ms), kept for cards bound by pixels.

- `Geo._settle` thickens thin parts flush with a neighbour (94 of 1,939 thin parts on Dreadnought grow over 25 %, up to
  2.6x): a trial mode that moves the thin part whole grows none; switch `#settle=0|1|2` (default 1 = today). Making 2 the
  default touches every model: needs a props sheet a circuit before and after.
