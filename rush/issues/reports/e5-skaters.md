# e5: the skaters are all human (Frostbite, frostbite.md item 4)

Working copy `/home/claude/w-skaters` (base `/home/claude/base-1216/src`). Done. Not published, docs/NEXT.md not touched.

## 1. Cause
`SceneryBase._gliders` made ONE InstancedMesh of ONE geometry, `Crowd.js skater()` = `human(false, { arms: 1.15, stride: 0.42 })`.
So every skater on Mirror Lake (110 of them) was the human.

## 2. Change
- `src/world/Crowd.js`
  - Every kind's builder (`human grey brute robed machine slug snout bird cart`) takes an optional skating pose `sk`. Without
    it each is made exactly as before: the crowd's near, far and tiny shapes of all nine kinds were compared array by array
    (position, normal, colour, aSurf, index) with the base: IDENTICAL.
  - `fig().arm` pose may be `[out, back, sweep]` (out from straight down, swung back about the shoulder, swept back level);
    a plain number still works as before. `fig().leg` takes `splay` (the pushing leg out to its side); a splayed leg is made
    as long as it must be to reach its boot on the ice.
  - `bend(geo, sk)`: everything above the hip turned forward by `lean`, eased in over `span` (a back that bends, no crack).
  - `skaters()` (replaces `skater`): all nine kinds, each with the crowd's own share and sizes (now one `KIND` table that
    `crowdKinds` also reads). Poses: human bent at the hips, push stride, arms out swinging against the stride; grey tall and
    stiff, long arms level and a little forward; brute in a speed skater's crouch, upper hands behind its back, lower arms out;
    robed upright, gliding, sleeves spread and swept back; machine striding on its foot plates, arms straight out level; slug
    sliding on its foot, all of it leaning in, short arms out; snout short legs in a long push, arms wide; bird leaning far
    forward, wings out and swept back, bare feet in the stride; cart on its wheels, neck leaned forward, grabbers out wide.
- `src/world/SceneryBase.js` `_gliders` (figure code only; `_weather` untouched): ONE InstancedMesh whose shape holds all nine
  skater figures (attribute `aFig`); each copy carries its kind (`iFig`) and folds the other eight to a point in the vertex
  shader, as the rivals' batches drop the other designs. Each copy is its kind's own size (scale in its matrix); the glide
  path is divided by that scale, so all glide as far as before. Named `skaters`.
  (A BatchedMesh was tried first: it looks the same, but docs/shared/performance.md records that ANGLE on Direct3D 11, his
  Chrome, has no multi-draw, so it would be issued one copy at a time. Replaced.)
- `src/world/scenery/Frostbite.js`: NOT changed (placement needed nothing).
- Mix on Mirror Lake (110): human 29, grey 12, brute 13, robed 14, machine 12, slug 10, snout 9, bird 8, cart 3.

Cost: before 1 draw, 110 x 223 = 24,530 triangles. After 1 draw, 21,319 triangles drawn; 184,910 submitted (163,591 folded
to points, never rasterised; `prof`'s triangle count reads high by those, as with the rivals). On his card, one page, skaters
on/off alternated four times over the lake (150 frames each): picture pass card time +0.00 to +0.07 ms (pairs 0.15 first,
0.00, 0.07, 0.02), wall time within noise. Another helper's tab (w-mammoth) was open in the group.

## 3. Stills (`/home/claude/solstice-rush/issues/stills/`)
- `e5-before-close.png` / `e5-after-close.png` (+ `e5-after-close-crop.png`): his card, the same skaters at the same frozen
  moment (shader clock 100) from 20 m: all human before; after, a snout, a bird, a cart and humans in that group.
- `e5-before-road.png` / `e5-after-road.png`: his card, from the road (sample 3550, 2.9 m up, fov 40): at 110-150 m the
  skaters are a few pixels in both; the kinds cannot be told apart from the road at this distance (they could not before either).
- `e5-after-lineup-card.jpg`: his card, one of each kind set in a row (clock frozen at 0): cart, bird, snout, slug, machine,
  robed, brute, grey, human, each in its pose.
- `e5-lineup-1..3.png`: cloud lineups used while posing.

## 4. Checks
- `node tools/check.mjs quick frostbite solstice`: all clear.
- Crowd geometry byte-identical to base (script compare).
- NOT verified: Firefox; motion over time on his card (only frozen stills and a running prof); his eyes.

## 5. Every other figure-maker (people doing things), all circuits
- Stands, chute decks (Frostbite `CHUTEDECK_SEATS`), rope bridges (Narrows, Deeps), Solstice's parade quay, the admiral's barge
  and carrier stands (Broadside), Starfall's stands: all are crowd seats (`this.crowd.push` / `seats`), drawn from all nine
  kinds by share. NOT humans only.
- Frostbite skaters: were humans only. FIXED here.
- Starfall `astronaut` (adrift, `_cloud` and the `_mover` at 5924) and `spacer` (at work on the buoys, 5645), both
  `astroB` in scenery/Starfall.js 4014-4428: HUMANS ONLY (one human hardsuit). Not my file. Change to make (Starfall's owner):
  give `astroB` a `kind` argument and three more suits on the same builder, registered as `astronaut_g/_b/_m` and
  `spacer_g/_b/_m` (near and far, as now): `g` a grey's suit: torso and limbs x0.75 thick, legs and arms x1.2 long, the helmet
  a tall dome x1.3 high with the visor wide and black; `b` a brute's suit: torso x1.3 wide, a SECOND PAIR OF ARMS from the hip
  ring (the same limb builder, shoulders 0.22 of the figure lower), a tusked respirator under the visor; `m` a machine: no
  suit and no pack, the crowd machine's frame (chassis in a team colour, visor band, mast with its lamp) at the spacer's size,
  its cutter in the same hand so `flameSpots('spacer')` is shared. Placement: in `_cloud('astronaut', ...)` (5340, 5674),
  the mover (5924) and the buoys' `addBasis('spacer', ...)` (5645), pick the prop by rng with weights human 0.5, g 0.2, b 0.2,
  m 0.1. Cost: each new prop is one more batch (draw) where it appears; to keep the draws as now, merge the four suits into
  one prop and fold the others by an instance attribute, as `_gliders` does here.
- Solstice hot-air balloons (Props.js ~4037): the pilot is one box of shoulders over the basket rim, no head. Not species-
  readable either way; below the bar as a person (a box). Not mine (Props.js).
- Narrows gliders (props/glider.js 110-113): the pilot is a helmet sphere and a shoulder box under the canopy. Species-neutral.
- Deeps freight sleds (props/sled.js), Frostbite gondolas, Interceptor (a lamp only), Dreadnought's barge pilot: no figure.
- Cinder idols: carved statues, not people doing things.

## 6. Text for the documentation (ready to paste)
- frostbite.md item 4: DONE (e5). The skaters are every kind of the crowd, by its shares (of 110: human 29, grey 12, brute 13,
  robed 14, machine 12, slug 10, snout 9, bird 8, cart 3), each in its own skating pose (`Crowd.js skaters()`, poses listed
  there). One draw, as before: `SceneryBase._gliders` holds all nine figures in one instanced shape and each copy folds away
  the eight that are not its own.
- performance.md, beside THE RIVALS: "THE SKATERS (Frostbite) are one InstancedMesh holding all nine kinds' figures, each
  copy folding the other eight to a point (`SceneryBase._gliders`): 1 draw, 21 k triangles drawn of 185 k submitted; on his
  card +0.00-0.07 ms of picture card time over the lake. A BatchedMesh was not used: no multi-draw on ANGLE D3D11."
- Open, not mine: Starfall's astronauts and spacers are humans only (the change above).
