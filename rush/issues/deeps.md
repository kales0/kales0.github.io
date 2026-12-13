# Deeps — fault list

Sources: /home/claude/sr-d/PROGRESS.md (lines 8, 24-26), NEXT.md items 2, 4, 5, 6.
How much was read: NONE of the lap from the driver's seat. Helper r11-d spent its whole run on Solstice; for Deeps it only measured the baseline frame cost, ran zfight, and fixed and re-checked the `foundry`. This list is therefore very thin: it holds only small fighting faces.
Merge state: sr-d's Deeps.js is byte-identical to main (cmp, checked for this list).

## OPEN

| id | where | what is wrong | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| DEE-1 | prop-local | zfight: "trike 2 lit/lit 0.02". | `trike` src/world/scenery/Deeps.js:2394 | OTHER | S |
| DEE-2 | prop-local | zfight: "stall 2 lit/lit 0.01". | `stall` src/world/Props.js:2837 (shared with Narrows) | OTHER | S |
| DEE-3 | prop-local | zfight: "floodrig 4 lit/lit 0.01". | `floodrig` src/world/scenery/Deeps.js:1511 | OTHER | S |
| DEE-4 | prop-local | zfight: "chute 0.01". | `chute` src/world/scenery/Deeps.js:522 | OTHER | S |

(After the foundry fix the log says: "only tank 0.00, deeps stall/trike/floodrig/chute <=0.02 left".)

## FIXED IN CODE, NOT YET VERIFIED

| id | fix | where to look | what it should look like now |
|---|---|---|---|
| DEE-F1 | Frame cost after the foundry change. | start line, High | Baseline "deeps 539 draws 1938k/1938k (limit +2% = 1977k)". Not re-measured after the change (the change only moves faces a few cm, so no rise is expected, but it was not measured). |

## FIXED AND VERIFIED

| id | fix | how verified |
|---|---|---|
| DEE-V1 | `foundry` (Deeps.js, def l.3482, placed l.7330): its 2 lit/lit pairs were "the rail posts flush with the tapping floor's front edge (0.009 m2 each)": rail now 15 cm in from the edges (comment l.3579). | zfight "clean on foundry". |
| DEE-V2 | `foundry` arches: "the 0.69 m2 'worst' is lit/glow: the arches' glowing lunettes lay IN the wall face, and the dark opening and furnace glow were INSIDE the wall box (z -2.35..-2.05 vs face -2)" (prop-local -17,16,-2 facing +z): "opening dark fill 4 cm proud, furnace glow 4 cm in front of it" (comment l.3514). | Still from the canyon side, sr-d/scratch/fdy1-look.png: "five furnace mouths glow in dark arched openings (before: brick with lit lunettes)". Seen in the helper's copy before the merge. |

## NOT YET LOOKED AT

- The whole main lap from the driver's seat (every 60 m), at any hour. NEXT item 4: "Deeps: nothing named; a fresh sheet after the lighting change."
- All five side routes: The High Road, High Road Leap, The Cut, The Causeway, The Rooftops (layouts/deeps.js `routes()`).
- Drone pass; Medium pass.
- Waiting for the owner's verdict (NEXT item 6): "the Deeps cliff town at distance".
