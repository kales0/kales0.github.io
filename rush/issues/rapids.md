# Rapids (Jade Rapids / Monsoon) — fault list

Sources: /home/claude/sr-e/PROGRESS.md (lines 6, 9-23), NEXT.md items 2, 3, 4, 5.
How much was read: the whole main lap from the driver's seat, every 60 m, s 0-9000 ("Rapids main lap DONE"), on the baseline build (dist/base.html). No side route, no drone pass, no Medium pass, no zfight.
Merge state: sr-e's Monsoon.js is byte-identical to main (cmp, checked for this list).

## OPEN

| id | where | what is wrong | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| RAP-1 | s 6300-6540, the slot through the Leap's rock wall | "two huge flat grey faces like concrete boxes (worst)". | unknown | MODEL | L |
| RAP-2 | s 5520-6060, the gorge | "500 m of bare walls in big flat triangles, nothing on them but a few trees on the rim (worst 'cheap' stretch so far)". | unknown (terrain / gorge walls) | MODEL | L |
| RAP-3 | s 6540-6600 | "a tilted slab hangs in the sky top right (to identify)". | unknown | PLACE | S |
| RAP-4 | s 1920-2220, wall ride beside the Veil | "green round lumps stand in the falling water sheet (to identify)". | unknown | PLACE | S |
| RAP-5 | s 3480-3840, behind Skyfall | "the cliff behind Skyfall is big flat faceted triangles (terrain mesh: whose? check)". | unknown | MODEL | L |
| RAP-6 | s 6600-6660, the Leap lip | "the Leap lip a plain grey slab". | unknown | MODEL | M |
| RAP-7 | s 7620-7920 | "the spouts show's columns are smooth white cylinders (main's shows/, report)". | src/world/shows/spouts.js (main's) | MODEL | M |
| RAP-8 | s 660-900 | "banks s 660-900 faceted low-poly green". | unknown | MODEL | M |
| RAP-9 | s 4080-4200, above Skyfall | "bare flat banks, nothing near the road ~180 m (empty stretch)". | — | EMPTY | M |
| RAP-10 | s 360-600 | "wide open river, nothing near the road". | — | EMPTY | M |
| RAP-11 | s 7140-7380 | "wide river, banks low and far: empty stretch". | — | EMPTY | M |
| RAP-12 | s 5160-5340 | "sparse banks (bare faceted slope on the right), mild empty stretch". | — | EMPTY | S |
| RAP-13 | trestle at -1149 (as NEXT gives it) | NEXT item 3: "Rapids trestle at -1149 (52 % in a slope)": an audit finding never looked at in the world. | unknown | PLACE | S |
| RAP-14 | -481,36,-609 (in x_hoop) and -1654,417,1714 | NEXT item 3: "Rapids motion-audit meshes" not yet looked at in the world. | `x_hoop` (kit) for the first; unknown for the second | PLACE | S |
| RAP-15 | prop-local | NEXT item 2: faces still fighting, "small": `aqpier`. | `aqpier` src/world/scenery/Rapids.js:322 | OTHER | S |
| RAP-16 | prop-local | NEXT item 2: faces still fighting, "small": `lily`. | `lily` (placed src/world/VeilMountain.js:914; filler in Monsoon.js:680) | OTHER | S |
| RAP-17 | near karst | NEXT item 4: "near karst still a little smooth at 10 m". | unknown | MODEL | M |

Fine in the log: hoops; gorge wall s 1560-1740 ("plain but reads as rock"); loop and stilthouses; corkscrew; water halfpipe; fork gantry; view over the valley; totems. s 2520 "the car was reset to the grid (tool)".

## FIXED IN CODE, NOT YET VERIFIED

| id | fix (as logged) | where to look | what it should look like now |
|---|---|---|---|
| RAP-F1 | `riverstand` rebuilt at its ends (Monsoon.js def l.2794, stairs l.2806-2815): "16-tread stair on stringers with risers and a hand rail; end screens moved outside the stairs, raked to the tiers in 8 framed woven panels with caps, posts and mid rails; roof and back screen widened to meet them." Logged as "code, not yet built/seen". | s 120, 180 and s 8880-9000 (the riverstand ends, "seen on every approach to the line") | Stairs with treads and a rail, framed woven end panels raked to the tiers; not "flat yellow slabs with dark stair blocks". |
| RAP-F2 | Frame cost after the riverstand rebuild. | start line, High | Helper's baseline: "rapids 519 draws, 2181k/2175k (mean 2178k: no rise allowed)". NEXT item 5 gives "rapids 2128k triangles (the heaviest; do not raise)": the two figures disagree (2128k in NEXT vs 2175-2181k measured by the helper). Not re-measured after the rebuild. |

## FIXED AND VERIFIED

None.

## NOT YET LOOKED AT

- Side routes: The Shallows, The Sluice (layouts/rapids.js `routes()`).
- Drone pass; Medium pass.
- zfight on the rebuilt riverstand.
- The audit spots of NEXT item 3 (RAP-13, RAP-14).
