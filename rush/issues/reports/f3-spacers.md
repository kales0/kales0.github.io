# f3: Starfall's astronauts and spacers were all human (DONE, not published)

Working copy: `/home/claude/w-spacers` (base `/home/claude/base-1216b/src`). The only file changed is `src/world/scenery/Starfall.js`. Crowd.js was not changed, and it does not need to be.
Build on his PC: `agents\builds\w-spacers.html` (r=3). My tab is back on idle.html. Nothing published; docs and NEXT.md were not touched.

## 1. Cause
`astroB` built only one suit, the human hardsuit. `def('astronaut')` and `def('spacer')` both used it, so every figure was that human:
- the 81 placed adrift (the two `_cloud('astronaut')` calls),
- the 60 at work on the buoys (`addBasis('spacer')`),
- the 10 movers round the cranes.

## 2. Change (Starfall.js only)

**How the suits are built**
- `astroB(s, g, far, work, kind)`. A `SUIT[kind]` table reshapes the human suit for each kind:
  - torso width, depth and height (tw / td / th);
  - limb thickness, arm length and leg length;
  - gloves, boots and colours.
- The right hand of every kind holds the cutter where the human's hand does (`reach` / `ik`).
- The cutter nozzle, the tether's far end, the buoy clip and the work lamp are the same for every kind. So `flameSpots('spacer')` and the buoy placement hold for all of them.
- At work, the case is clipped against each kind's own left thigh (or robe).

**The kinds**

| Kind | Share | What changes |
|---|---|---|
| Human | 0.30 | Unchanged. Its geometry is byte-identical to base (md5 of solid, glow and far for both props). |
| Grey | 0.14 | Narrow and tall; thin, long limbs; long fingers; a long neck collar; a tall dome helmet widest high up; a wide black visor; pale lilac suit. |
| Brute | 0.14 | Broad; thick limbs; a second pair of arms on a ring round the lower body. At work the lower right hand steadies the cutter from below and the lower left holds the tether; adrift both are out. Squat helmet, slit visor, tusked respirator with filters; olive suit. |
| Robed | 0.12 | Wine-red robe of hard shell from the hip ring to a hem of 4 lit jets, with gold bands and a lit front strip. Bell sleeves; tall dome helmet; its tentacle beard in 4 jointed sleeves down the chest. |
| Machine | 0.18 | No suit: chamfered yellow chassis, chest panel with status light, a spine in rings, actuator drums, struts under covers, shin rams, 3-finger grippers, mag-plate feet. Drum head with a lit visor band; red locator on a mast; small thruster unit on its back. |
| Snout | 0.12 | Short and squat; big round helmet; horns in sheaths; trunk in a ringed sleeve down to a chest port; sea-green suit. |

- Each kind is picked from those weights by a golden-ratio sequence, counted separately for each prop.
  - Placed adrift: human 24, grey 12, brute 12, robed 8, machine 15, snout 10.
  - At work: 17, 9, 9, 6, 11, 8 (same order).
  - The 10 movers: machine 2, robed 2, snout 2, human 3, grey 1, brute 0. The machine/robed/snout counts were read off directly; the human/grey/brute split comes from re-reading the logged sequence (two times 2 = robed, two times 3 = machine), not from a separate count.
- **Not outside** (the reasons are in the code comment above `SUIT`):
  - Slug: soft wet hide and no bones to brace on a line; it would need a tank, not a suit.
  - Bird: its arms are wings with no hands, so it cannot hold a cutter or a line.
  - Cart: it moves on wheels and there is nothing to roll on out here; the station's drones do that work.

**Keeping the draws the same**
- A new last step, `_suits`, does two things:
  - It writes each placed copy's kind into the blue channel of its tint (1 + kind).
  - It builds one shape holding all six kinds (near, glow and far, a kind at a time, with yields between). Each vertex is marked with its kind (`aFig`).
- The engine still cuts squares, makes far versions and coarsens using the human's shape. So the squares and draws are exactly as before (astronaut 10 squares / 30 meshes, spacer 11 / 33, base 254 = after 254).
- `afterScatter` then swaps the merged shape into those batches.
- `LIFE.sfsuit` and `LIFE.sfsuitspin` (spin followed by the fold) collapse every vertex of the other kinds to a point and take the tint back out of the colour. They are registered from Starfall.js on the exported `LIFE`.
- The movers (`_batchMake` / `_batchPlace`) work the same way through their own instanceColor.
- Spacer glows stay in the glow bake:
  - Folded, they had added about 6 draws at a spacer seen from the road (measured on his card).
  - So each spacer square's glow is now made as one world-space copy, using each copy's own kind's lights and the plain glow material, and `bakeGlow` takes it.
  - 3 squares that are alone in their bake cell are drawn by themselves instead of as a one-square bake: still 1 draw each.
- Alpha-to-coverage is turned off on the suit materials (they have no decals).

**Cost**
- Triangles per near copy submitted (the human is 2,386):

  | Human | Grey | Brute | Robed | Machine | Snout | All kinds merged |
  |---|---|---|---|---|---|---|
  | 2,386 | 2,544 | 3,426 | 2,986 | 2,806 | 2,856 | about 17,000 |

  - Far shape: 440 for the human, 3,082 with all kinds merged. Glow: about 2,270 merged.
  - Folded triangles are never drawn, but the prof tool counts them. At the grey spacer view the picture pass submits 1.07M before and 1.59M after.
- Draws on his card (same views, base = live index.html, which has the same scenery counts):

  | View | Before | After |
  |---|---|---|
  | Spacer by the road (all passes) | 248 | 247 |
  | The loop | 126 | 125 |
  | Robed buoy | 98 | 98 |
  | drawsBy, picture pass | 210 | 210 |

- Card time, measured in one page by swapping the human shape back in and out, three pairs of `prof(120)`:
  - Picture pass on the card: human 1.94 / 1.76 / 1.99 ms, all kinds 1.98 / 1.84 / 1.86 ms. No measurable difference.
  - Script time was the same.
  - The w-cave helper's tab was open in the group at the time.

## 3. Stills (`/home/claude/solstice-rush/issues/stills/`)
- `f3-after-lineup-a-card.jpg` and `f3-after-lineup-b-card.jpg`: his card, all six kinds at work, each with the cutter lit:
  - a: brute, grey, human;
  - b: snout, machine, robed.
- `f3-before-roadside-card.png` / `f3-after-roadside-grey-card.png`: his card, the same buoy seen from the road side (index 1232, about 18 m): before a human, after a grey.
- `f3-after-mover-robed-card.jpg`: his card, a robed one tumbling on its line by a crane, with its case and tether.
- `f3-cloud-spacer-closeups.png` and `f3-cloud-astronaut-row.png`: cloud lineups of every kind, front view, at work and adrift.
- From the driver's seat on the road the figures are a few pixels at 100 m or more; that was true before as well.

## 4. Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick starfall`: all clear.
- The human's geometry is byte-identical to base.
- NOT verified:
  - Firefox (the shader uses only `#ifdef`, `floor` and a division by a value of at least 1);
  - motion over a long run on his card;
  - his own eyes.

## 5. Things below the bar that were not mine to change
- The adrift human's tether runs to a case 1.4 m away whatever the kind (unchanged design).
- The human's own suit still has no visor rim; the new kinds have one.
- `__review` triangle counts include folded triangles, as they already did for the skaters and rivals.

## 6. Text for the documentation (ready to paste)
- starfall.md: "The people outside are the crowd's kinds (f3): human, grey, brute (four arms), robed (a robe of shell), machine (its own frame) and snout. Shares are .30 .14 .14 .12 .18 .12; machines take more of the outside work. Slug, bird and cart do not go out (no bones to brace / no hands / nothing to roll on). One builder, `astroB(…, kind)` with `SUIT[kind]`, `helmetOf`, `robe` and `machineBody`. Every kind holds the cutter at the same nozzle and is clipped to the same buoy point."
- performance.md, beside the skaters: "THE SUITS (Starfall): each placed batch is cut and built from the human's shape (the same squares and draws), then given one shape of all six kinds, which each copy folds by its tint's blue (`LIFE.sfsuit` / `sfsuitspin`). The spacers' glows are rebuilt per square in world space so the glow bake still takes them. Draws are the same as before on his card (picture pass 210 / 210); picture card time shows no measurable difference."
