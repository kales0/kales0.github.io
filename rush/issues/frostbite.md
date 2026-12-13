# Frostbite — fault list

Sources: /home/claude/sr-g/PROGRESS.md section 1b (lines 37-53) and line 6, NEXT.md items 4, 5.
How much was read: the whole main lap from the driver's seat, High, first person, every 60 m, s 0-10680 (sheets review/drive-frostbite-fp-00..22 in sr-g). One chase still of the mammoth (sr-g/tmpg/mam-chase.png) of the first rebuild. No side route, no drone pass, no Medium pass.

**MERGE WARNING (found while writing this list):** main's src/world/kits/frostbite.js is NOT sr-g's. It is 219 lines against sr-g's 365, all the difference is inside the `x_mammoth` def, and main's def is the OLD one ("six legs, ice growing out of its back, tusks that glow": `s.ball` body, cylinder legs, cone spikes on the back). Main's file is stamped 08:43, five minutes after the other merged files (08:38). So the mammoth rebuild is not in main; it is listed under OPEN (FRO-1), with the helper's version in /home/claude/sr-g/src/world/kits/frostbite.js.

## OPEN

| id | where | what is wrong | prop / method, file | KIND | SIZE |
|---|---|---|---|---|---|
| FRO-1 | s 7200-7500, Mirror Lake crossing (the four mammoth hazards, head-on from the car) | `x_mammoth` "read as balls on posts". sr-g rebuilt it twice (hump/haunch, hair skirt, legs, skull, trunk, glowing tusks, ice crystals, tail; then the cone hair, which "read as SPIKES", replaced by a `drape` helper) but that code is only in sr-g's copy: main still has the old model (see the warning above). The second rebuild was never seen: the chase-shot "first try timed out at 900 s". | `x_mammoth` src/world/kits/frostbite.js:19-40 (old, in main); rebuilt version /home/claude/sr-g/src/world/kits/frostbite.js:19-185 | MODEL | L (the model exists in sr-g: copying it in and verifying is M) |
| FRO-2 | s 5760/5820, Mirror Lake | "a PLAIN BLUE BOX across the road ahead (identify: track ramp? mine?)". Not identified. | unknown | OTHER | S |
| FRO-3 | s 8700-9000, Powder Rollers | "EMPTY (only hoops; snow both sides ~300 m)". | — | EMPTY | M |
| FRO-4 | s 4920-5040, Crevasse approach | "EMPTY: only snow either side ~150 m". | — | EMPTY | M |
| FRO-5 | s 9300-9540 | "open snowfield, village far (~150 m+ with nothing near)". | — | EMPTY | M |
| FRO-6 | s 5220 right | "a magenta-lit dome on legs (observatory?) - check." Not checked. | unknown (helper's guess `observatory`, src/world/scenery/Frostbite.js:1789, placed l.3606) | LIGHT | S |

Fine in the log: start, lodge, garlands; Summit Spiral (s 480-900: "empty snow slopes but it is the spiral (fine)"); Aurora Tube and ice arches; Blackice Bend / Avalanche Chute; chute half-pipe with sleigh stands; Serac Sweep gate flags; icepiers, Crevasse jump, Mirror Lake hoops; ice palace s 7560-7800 "good"; Glacier Loop, lift pylons, liftstation; Timber Slalom, village.

## FIXED IN CODE, NOT YET VERIFIED

| id | fix | where to look | what it should look like now |
|---|---|---|---|
| FRO-F1 | Frame cost: none measured after any change. | start line, High | Baseline 481 draws / 1439k. Limits: "frostbite draws <=481, tris <=1468k". If the sr-g mammoth is brought in, measure. |

(The mammoth rebuild would belong here, but it is not in main: see FRO-1.)

## FIXED AND VERIFIED

None.

## NOT YET LOOKED AT

- Side routes: Under the Ice, The Low Road, The Slot (layouts/frostbite.js `routes()`).
- Drone pass; Medium pass.
- The mammoth's second rebuild in motion (chase-shot never finished).
- NEXT item 4: "Frostbite: nothing named after round 9."
