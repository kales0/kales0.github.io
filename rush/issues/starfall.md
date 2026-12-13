# Starfall — fault list

Sources: /home/claude/sr-h/PROGRESS.md (lines 4-21, 29, 31-32), NEXT.md item 1 a-f, items 2, 3, 4, 5, HANDOFF 4bc.
How much was read: the whole main lap from the driver's seat, High, first person, every 60 m (s 0-10620+, "STARFALL SEAT LAP DONE"), both side routes (The Girder s 4470-5190, The Twin s 7560-8520), and the drone pass every 250 m (sfd-0..10250). The Medium pass was run (tools/h-rest.sh) but the log never says its sheets were read.
Merge state: sr-h's Starfall.js and kits/starfall.js are byte-identical to main (cmp, checked for this list). Verifications below were made in sr-h's copy before the merge.

## OPEN

| id | where | what is wrong | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| STA-1 | s 10380-10440, right of the road before the bay | "big dark plain blocks right of the road" = "kit x_crate at scale 5.8 (containers 4.5 x 7.8 m, plain dark sides from the road)". The casting fix (STA-V7) addressed fighting faces; the plain sides were not changed and not re-shot from the seat. | `x_crate` src/world/kits/starfall.js:142 | MODEL | M |
| STA-2 | s 5340-5760 beside the road ahead | "a row of 3-4 white-hot balls of light" = "course buoys' (beacon) lamps, white tint, both rows overlapping in perspective". Identified, not changed. | `beacon` src/world/scenery/Starfall.js:1613 (placed ~l.4157) | LIGHT | S |
| STA-3 | s 1500-1860 (Zero-G Tube) | NEXT 1f: "a white-hot glare blob on the road ahead from the car's own lamp". Main's 4bc fix explained s 3000 only (the landing's face); nothing in the logs says s 1500-1860 was fixed or re-seen (sr-h: s 0-1860 "nothing new of mine"). | unknown (the car's headlamp, src/Game.js:281) | LIGHT | M |
| STA-4 | The Spindle, at distance | "Spindle tower reads plain at distance (white can with orange bands) - check close." Never checked close. | `_spindle` src/world/scenery/Starfall.js:3946 | MODEL | M |
| STA-5 | s 840-960, the Docking Ring | NEXT 1e: "the Ring drum's outside is dark slabs (low priority)". Not addressed in the log (only 1d, the drum's free ends, was fixed). | `_ring` / `ringpanel` src/world/scenery/Starfall.js:1936 (which part makes the outside: unknown) | MODEL | M |
| STA-6 | prop-local (kit, unit scale) | Fighting faces left after the casting fix: "x_crate lit/lit 31 -> 26, x_hauler 10 -> 2, x_shuttle 16. The rest: faces inside the container skins (post/casting inner faces), down-facing bottoms on the pallet, and radiator ribs/belly plates 7-9 mm apart in UNIT space = 6-8 cm in the world (x_crate x5.8, x_shuttle x9): over the 3 cm rule; the tool's 1 cm test is in unit space for these." So possibly none are real; not cleared. | `x_crate`, `x_shuttle`, `x_hauler` src/world/kits/starfall.js | OTHER | S |

Not faults (in the log): s 5400-5460 violet glare blob = "the 'plasma' prop" (drone), nothing to fix; s 10140 "flat pale-cyan wall" = "the seat camera inside the crate (a tool artifact: in play the car hits it). Resolved"; ring panels seen from inside at drone 500-1000 = "drone clipping only"; Sunfields near-row arrays "their backs dark but gridded"; s 8340-8640 "a little bare but rocks/sats near".

## FIXED IN CODE, NOT YET VERIFIED

| id | fix | where to look | what it should look like now |
|---|---|---|---|
| STA-F1 | `x_hauler` casting fix (castings 0.15 wide, top 4.5 cm proud of the roof, bottom 2.5 cm over the rails). zfight 10 -> 2. | wherever the kit places `x_hauler` | "(x_hauler not on the sheet: not built at start.)": never seen on a sheet. |
| STA-F2 | Medium quality on the new props (asteroidL far, solar, ringend, lattice). | every 150 m (Medium pass was run) | NEXT item 3: "Medium on Starfall/Dreadnought flying craft" — sheets never read. |

## FIXED AND VERIFIED (in sr-h's copy, before the merge)

| id | fix | how verified |
|---|---|---|
| STA-V1 | (a) Gravity Lattice (`_lattice` Starfall.js:3891): "no cube within 45 m of any road's edge (roadNear), one in two within 110 m, sampled wider (±150/±100, 7 tries)", rebalanced after s 4860-4980 came out empty. | Re-shot from the seat: "lattice s 4440-5160 now a clear corridor framed by cubes further off (reads; road and bend visible)"; drone "lattice clear corridor". |
| STA-V2 | (b) Sunfields (`_sunfields` l.3826, `_solarClear` l.3884): k=±1 rows beside the road (mast root 30 m off the edge, middle 10-16 m down), stiffeners, a lamp under each blanket's far corner, `solar` shadows off. | Seat: "arrays now stand beside the road as walls of cells (s 2640-3660)"; re-shot "Sunfields 2640/3060 arrays beside the road confirmed"; FAR sheet "solar near/far same". |
| STA-V3 | (c) `asteroidL` (scale >2; 1620 faces near / 720 far, 16 craters; l.2469-2474); crater floors darker/rims brighter in craterRock. | FAR sheet: "asteroidL near 1620 t shows craters, far 720 t same outline; asteroid unchanged". |
| STA-V4 | (c) the grey lumps at s 2040 were `deeprock` (80 faces) 270 m from the road: now tried until >= 1 km from any road. | Re-shot: "s 2040 the deeprock lumps gone". |
| STA-V5 | (d) new `ringend` bulkhead closing both free ends of the Ring drum at the gate (l.1997, placed l.3770); NEXT 1d "s 1020 a plain dark box face with a hazard band". | Close stills "read (column, deck frames, red/amber lamps, cap beacon)" (review/drive/ringend-1.png); ONLY sheet; zfight clean. |
| STA-V6 | `x_spout`: "two tapering strands of hotter plasma wound five turns round the stream (it read as a smooth rod)" (kits/starfall.js:504); NEXT item 4 "the spout's jet (a smooth column)". | ONLY sheet: "x_spout strands show as white spiral bands up the stream". Not seen from the seat. |
| STA-V7 | `x_crate` castings stand proud (31 -> 26 lit/lit). | ONLY sheet review/drive/only-kit.jpg: "x_crate castings stand proud, reads". |
| STA-V8 | Main's (HANDOFF 4bc): Zero-G Tube pads on glass get a dark plate (NEXT 1f "teal chevron sign panels cut across the tube's rings", s 1440-1920); landing faces lean back (s 3000 white-hot blob). | Main: "Seen at s 3000/3010 at night: a dark prow with a thin line." sr-h: "tube's teal panels are main's, fixed there". |
| STA-V9 | Frame cost. | "starfall 348 draws 868k (was 349 / 1024k: -15 %, solar shadows off and fewer lattice cubes pay for asteroidL)". Limit was 1044k. |

## NOT YET LOOKED AT

- Medium pass sheets (run, not read).
- NEXT item 4: "the frigate close up (only seen from 2-5 km)".
- `x_hauler` on any sheet.
- `x_crate` stack at s 10380-10440 from the seat after the casting change.
