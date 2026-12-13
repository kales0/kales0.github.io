# Wake (Leviathan's Wake) — fault list

Sources: /home/claude/sr-e/PROGRESS.md (lines 6-7, 24-32), NEXT.md items 3, 4, HANDOFF 4bb (clouds).
How much was read: the driver's seat, every 60 m, s 0-7140 only (through the corkscrew and the Berg Ramp). The rest of the lap was NOT read: after the Berg Ramp the layout has Crevasse Field, The Crevasse, The Jawbone, The Blue Room and The Icebreaker (layouts/wake.js), none of which appears in the log. No side route, no drone pass, no Medium pass.
Merge state: sr-e's Wake.js is byte-identical to main (cmp, checked for this list).

## OPEN

| id | where | what is wrong | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| WAK-1 | s 1140 | "a plain flat red slab across the road (Breach II ramp? Extras: check)". Not identified. | unknown (helper suspected src/world/Extras.js) | OTHER | S |
| WAK-2 | the sky, from s 0 | "whole sky full of small cloud puffs (Clouds.js, main's: breaks 'larger wider clouds', 'at most half the sky') - report." Note: the helper's copy was of `e437`, which already had HANDOFF 4bb's cloud work (cells ×1.7, half-sky cap), so this was seen after that work. Clouds are WAITING FOR THE OWNER'S VERDICT. | src/render/Clouds.js (main's) | OTHER | M |
| WAK-3 | s 3720-4260 | "nothing beside the road at all (raised road, bare snow), the Blowholes' vents only far off: longest empty stretch of the two circuits." | — | EMPTY | M |
| WAK-4 | s 4320-5700 | "whole stretch empty beside the road (raised road on bare snow/ice; Thin Ice by nature); sea not seen near the road here". | — | EMPTY | L |
| WAK-5 | s 2160-2580 | "bare flat ice beside the road (empty, ~400 m)". | — | EMPTY | M |
| WAK-6 | s 3060-3300 | "empty". | — | EMPTY | M |
| WAK-7 | s 240-480 | "flat bare ice near the road (empty)". | — | EMPTY | M |
| WAK-8 | s 2040-2100 | "flat empty ice". | — | EMPTY | S |
| WAK-9 | s 5760-7140, corkscrew and Berg Ramp | "banks bare; nothing broken". | — | EMPTY | S |
| WAK-10 | quay | NEXT item 4: "Wake: quay furniture, whalers' gear" below the bar. | unknown | MODEL | M |
| WAK-11 | 146,10,-1475 | NEXT item 3: "whale/leviathan dives under the ice": not yet looked at in the world. | unknown | PLACE | S |

Not faults (in the log): s 3360-3540 The Pack: the cyan ellipse round each ice ridge is "x_ridge's own glow ring at its foot, a kit hazard marker by design (kits/wake.js 'ring'); judged OK". Start ribs, the Great Wave, the leviathan beside the road at s 2640: fine. s 1200-1380 and 2760-2820 "car mid-jump (tool)".

## FIXED IN CODE, NOT YET VERIFIED

| id | fix (as logged) | where to look | what it should look like now |
|---|---|---|---|
| WAK-F1 | "leviathan rollers (movers, not props) now push seaCalm points along their whole run" (Wake.js ~l.1790-1795). Logged "not yet built/seen". | the rollers in the sea (the log does not give an s; the leviathan beside the road is at s 2640) | The sea lies flat along each roller's run: no swell heaving through its back. |
| WAK-F2 | Frame cost after the change. | start line, High | Baseline "wake 365 draws, 1153k x2 (limit +2 % = 1176k)". Not re-measured. |

## FIXED AND VERIFIED

None.

## NOT YET LOOKED AT

- The lap after s 7140: Crevasse Field, The Crevasse, The Jawbone, The Blue Room, The Icebreaker, to the line.
- Side routes: The Brink, Black Ice (layouts/wake.js `routes()`).
- Drone pass; Medium pass.
- WAK-11's spot (146,10,-1475).
