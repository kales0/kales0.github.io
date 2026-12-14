FILES
src/world/Geo.js
src/world/PropDef.js
src/world/Surface.js
src/world/SceneryBase.js
src/world/Scatter.js
src/render/SurfaceTex.js
src/render/DecalTex.js
tools/decal-audit.mjs

# DECALS READY v4 (helper "decal", round 14)

CHANGED SINCE v3: src/world/Geo.js, src/world/PropDef.js, src/world/Scatter.js (THE FAR GLOW). (v3's SurfaceTex.js,
DecalTex.js, SceneryBase.js stand as they were in v3.)
- A prop's far version may now have its OWN GLOW (`P.lodGlow`), drawn with the far solid in place of the near glow
  (Scatter: a 'farglow' InstancedMesh sharing the glow's matrices and tints; visible exactly when the far solid is).
- Automatic far version (`withLod`): its glow keeps EVERY glow part (lights are not dropped by size, as a lamp is seen much
  further than its size says) and every glow decal; round lights made with many sides are rebuilt coarser (Geo `coarser`:
  balls keep at least 8 sides round and 5 up, drums and lathes 6; a shape that was moved or turned before it was passed is
  left alone). Kept only if lighter than the near glow, else the near glow is drawn as before.
- Hand-made far builders: `far: (s, g) => …` may fill `g` (same coarsening). One that leaves g empty (every one written
  `far: (s) => …` today) keeps the near glow, as before: NOTHING CHANGES UNTIL A BUILDER PASSES g.
- WHAT IT SAVES, HONESTLY: little by itself. The lights that cost (Solstice coral 4x3 balls, pods 7x4, mushroom spots 5x3)
  already have few sides; my first two tries coarsened balls to 3 and to 5 sides and the pods' round green lamps became
  diamonds and gems, seen at 200 m at nightfall (pair against index.html): reverted to the 8-side floor. With that floor
  the Solstice start line is unchanged (median 4.27 M mine vs 4.26 M index: the start show's swing). Props that do get a
  far glow: warship 1396 -> 388 tris a copy, mushroom 148 -> 134 (lathe), stall 52 -> 32, buoy 32 -> 24. Starfall: none
  (no change, errs empty). Seen on the card: Solstice nightfall and noon, same camera 300-600 m into the mushroom/coral/
  pod forest, mine and index.html: the same picture.
- FOR THE REAL SAVING the prop's author must make its far glow lighter where it cannot be seen: in Props.js
  `far: (s) => mushroom(s, new Geo(), true)` -> `far: (s, g) => mushroom(s, g, true)` (likewise coral, pod; and farFrom's
  `(s) =>` / `fn(s, new Geo())` -> `(s, g) =>` / `fn(s, g || new Geo())`), and in the builder, when `far`, leave out glow
  parts hidden inside or behind (the mushroom's gill light under its cap, the spots on the far side of a crown), or give
  a cluster of tiny lamps fewer, larger ones. I tested these four one-line changes in my copy: they work (errs empty) but
  save nothing until the builders drop hidden lights. Not done by me: Props.js is not my file.



CHANGED SINCE v2: src/render/SurfaceTex.js, src/render/DecalTex.js, src/world/SceneryBase.js (three lines): how far a
decal is pulled toward the eye now follows the depth buffer: with the REVERSED float buffer (the fx helper's, now the
default) 4 mm + 2 cm a km; with `#zrev=0` the old 4 mm + 4 x d^2/10^7 m. It follows `setDepthMode` (review A/B) too.
Seen on the card, reversed and old in the same session: window decals at 1.5 m grazing (a pier in front hides them,
the glow pane sits over its frame), 30 m, 500 m, 2 km: the same in both, no fighting; Medium and Low reversed: fine.

# (v2 header kept below)


CHANGED SINCE v1: src/world/Surface.js (8 new cell names at the end of DECAL_NAMES) and src/render/DecalTex.js (the 8 new
cells, planks grain and fan guard redrawn, lettering less worn). Nothing else. (Cell numbers 0-20 are unchanged.)

Proven on the owner's card (w-decal.html, Solstice `block`, see the end). No prop looks different until someone calls
`decal`; on a circuit with no decals the sheet is never made and the start line is unchanged (Cinder: 3.82 M tris / 1004
calls both, time(120) 4.21 ms main vs 4.04 ms mine: noise).

## THE CALL

    s.decal(cell, w, h, x, y, z, { n, up, rot, rep, col, lift })      // in the solid geometry (lit)
    g.decal(cell, w, h, x, y, z, { n, up, rot, rep, col, lift })      // in the glow geometry: cell tone x col is the light

- `cell`: a name from the list below (or its number). An unknown name throws.
- `w`, `h`: metres across and up. Centre at x, y, z ON THE FACE (the lift is added for you).
- `n`: the way it faces, default [0, 0, 1]. Give the face's outward normal in the prop's own space.
- `up`: the cell's upward direction, default [0, 1, 0] ([0, 0, 1] when n is ±y). It is laid into the face for you.
- `rot`: radians about n (positive turns the cell anticlockwise as you look at it).
- `rep`: [across, up] times the cell is tiled over the quad (default [1, 1]). KEEP EACH REPEAT THE CELL'S OWN SHAPE:
  w / rep[0] : h / rep[1] should equal the cell's aspect (1 : 1 for nearly all; stencil4 is 4 : 1) or circles go oval.
- `col`: the tint, a hex number or [r, g, b] (default white). In every cell 0.5 of tone is `col` EXACTLY, so give a decal that
  lies on a painted face THAT FACE'S COLOUR and its flat parts are the face; seams, gaps and shadows come out darker,
  lit edges lighter. For glass, lettering, stripes: the colour you want.
- `lift`: metres off the face, default 0.02. Leave it. For a `g.decal` laid over an `s.decal` at the same place use 0.03.
- `window` (glow only): `g.decal('windowlit', …)` is given its own window number like a glow box pane (lit / dim / dark /
  screen-blue varies window to window). `window: false` turns that off (a shop front that must always be lit); `window: true`
  gives it to another cell.
- Returns `this` (chainable).

What it is: two triangles in the prop's own geometry (same draw call, same instanced batch, same material, every far
version), a per-vertex `aDecal` (u, v, cell, 0). Cut-out (coverage < 0.5 is not drawn; alpha-to-coverage smooths the edge on
High/Medium; far off the coverage becomes its mean, so a far stencil or lattice is a tint, no sparkle). Drawn pulled toward
the eye by 4 depth steps + 4 mm (never fights its face: checked at 5 m, 100 m, 500 m, 2 km; never shows through a part more
than a few cm in front up close). Casts no shadow; receives shadow like its face. Not a part: `_shade` and `_settle` ignore
it (and when `_settle` grows the face it lies on out, the decal goes out with it). The automatic far version KEEPS every
decal (they are what makes a far version look detailed), a hand-made `far:` builder may call `s.decal` too. Lowest quality:
decals stay, their relief goes. Glow decals are in `glowMat` (and its animated copies), lit decals in `propMat`, its
animated copies and every world material that uses `applySurface` (Solstice floodlit, Deeps lamplit…). NOT in materials
that do not call `applySurface` (render/Ice.js `iceLook`): do not put decals on props drawn with `mat: 'ice'`.
A prop drawn by hand outside Scatter (`new Mesh(P.solid, …)` in a scenery file) should pass the mesh through
`decalMesh(mesh)` (render/DecalTex.js) so its decals cast no shadow; `_mover` already does.

## THE CELLS (render/DecalTex.js; names in world/Surface.js DECAL_NAMES; add new ones at the END only)

| cell | what it shows | real size of one repeat | cut-out |
|---|---|---|---|
| louvre | 8 tilted slats in a raised frame, dark duct between, shade under the head | 0.6 m (cabinet) to 1.5 m (plant room) square | no |
| grille | perforated plate, staggered round holes, in a frame | 0.5 to 1.2 m square | no |
| ribs | pressed vertical ribbing, 6 ribs a cell, tiles both ways | 0.6 to 1.2 m a cell (container side: rep [len/0.9, h/0.9]) | no |
| rivets | lap joint: lit bevel of the upper plate, its shadow line, 2 rivet heads a cell above it | 0.1 to 0.2 m a cell; strip rep [len/h, 1] | yes |
| boltring | round blind flange, 8 hex bolts on washers, boss, seam | 0.3 to 1 m across | round |
| hatch | door in frame: seam, 2 hinges left, pressed panel, handle right with shadow | 0.6 m square hatch; 0.8 x 1.8 m door (stretching OK) | no |
| panel | plate with pressed border, slotted screw in each corner, dark edge seam | 0.5 to 2 m | no |
| fan | round vent: housing, 7 swept blades, hub, ring guard + 4 spokes | 0.4 to 1.2 m across | round |
| window | frame, mullion + transom, 4 panes dark glass with faint sky, putty line | 1.2 x 1.4 m (stretch for others; rep [3,1] for a shop front) | no |
| windowlit | the same window's PANES ONLY, for `g.decal` over a `window` | same as window | yes (frame) |
| planks | 5 boards a cell along u, own tone and grain, gaps, nail heads | 0.75 m a cell (15 cm boards) | no |
| hazard | diagonal stripes, 2 colour + 2 near-black a cell, worn | 0.4 m a cell (10 cm stripes); `col` yellow/red/white | no |
| chevron | 2 arrowheads pointing +u (across), light on near-black | 0.6 m a cell | no |
| stencil1 | 3 big figures (a hull number), invented alphabet | 0.5 to 3 m square | yes |
| stencil2 | 2 lines of small figures (6 and 4) | 0.3 to 1 m square | yes |
| stencil3 | label: box outline, line of 4 figures, bar under | 0.2 to 0.6 m square | yes |
| stencil4 | one line of 6 figures FOR A 4:1 QUAD (w = 4 h) | 0.6 x 0.15 m to 4 x 1 m | yes |
| seam | panel line (groove + lit lip), a screw every half cell | 0.15 m a cell; rep [len/h, 1] | yes |
| ladder | 2 round rails + 1 rung a repeat | 0.5 m wide, 0.3 m a rung; rep [1, rungs] | yes |
| lattice | truss bay: chords, end posts (half each edge), X diagonals, gussets | a bay as wide as high; rep [bays, 1] | yes |
| grasstuft | (Rapids) 9 blades from one root, 2 paler (straw), darker at root | 1.0 m wide x 0.9 m tall; `col` the green | yes |
| solarcells | (Starfall) one PV module: 0.5 m wafers, pale busbar down each column, faint wafer lines, 0.25 m dark border; glossy | made for 8 x 6.5 m; rep [n, m] = grid of modules; `col` the blue-violet | no |
| chain | (Wake) hanging chain side-on: one link face-on, one edge-on a repeat, round iron | made for 0.12 x 0.72 m; rep [1, n] = 2n links; `col` tarred iron | yes |
| helipad | (Solstice) painted landing ring with 4 bars at its quarters | made for 7 m across | yes (inside and out) |
| helih | (Solstice) the H, to lay in a helipad in its own colour (cells are one tint each) | 3 m square decal = 2.4 m tall H, lift 0.03 over the ring's deck | yes |
| crackglow | (Cinder, for `g.decal`) meandering glowing crack with 4 branches, white-hot core, dim fringe; tiles along u | about 1 m a cell; rep [n, 1] along a crack; `col` the orange, e.g. [1.4, 0.55, 0.15] | yes |
| ashlar | (Deeps) one course of dressed stone, 2 blocks a cell, sunk dark joints, tooled faces | made for 1.2 x 0.42 m; rep [n, 1]; a second course: another decal moved 0.3 m along | no |
| stud | (road) one hex bolt head on a washer, dark ring at its foot | 3 to 8 cm across | round |
| lamp | (road, for `g.decal`) small round lamp: hot middle, lens fading out, dark rim | 5 to 30 cm across; `col` the light | round |

Neutral greys: `col` tints. Relief depth and metal of each cell are in DecalTex.js (D_DEPTH, D_METAL).
The sheet: 29 cells x 256 px, 10.1 MB with mipmaps, made a cell at a time on timers once the first prop with a decal is made
(21 cells measured 157-400 ms of arithmetic in all on the owner's PC with other tabs busy, never more than one cell, a few ms, at a stretch); a circuit without decals never
makes it.

No new tiling SURFACES (none asked for yet). A two-colour mark (the gold H in a white ring) is two decals, the upper with lift 0.03.

## DO / DON'T (from the proof)

- DO lay windows as `s.decal('window', …, { col: <frame colour> })` + `g.decal('windowlit', …, { col: <light>, lift: 0.03 })`
  on the wall face: frame, mullions and putty for 4 triangles where a glow box pane was 12 and had no frame. Dark windows show
  the solid window's glass. Looks better than the glow box at 3 m and the same at 30-500 m.
- DO put lit lettering on a fascia with `g.decal('stencil4', 3.6, 0.3, …, { rep: [3, 1] })` (each repeat 1.2 x 0.3 = 4:1).
- DO give a decal on a painted face that face's colour (0.5 tone = col).
- DON'T use a decal for anything that shows its edge against the sky or the road (rails, a ladder standing free of a wall,
  a balcony, a cornice, an awning): it is flat, and from the side it is a line, and from behind it is nothing (single-sided).
  Keep those as geometry (I kept the block's balconies, cornice, sill courses, tank ladder).
- DON'T lay a decal on a part the automatic far version leaves out (a small part): the decal is kept and would float.
  Lay it on the big face behind.
- DON'T stretch round cells (rivets, boltring, fan, seam screws): keep each repeat square.
- DON'T use lift under 0.01 or over 0.05.
- Two decals overlapping in the same plane at the same lift fight each other: give the upper one 0.01 more lift.

## WORKED EXAMPLE (Solstice `block`, Props.js; 2408 -> 1478 triangles, 41 placed)

Before (glow boxes, 12 triangles each, no frames):

    for (let i = -3; i <= 3; i++) for (const z of [-11.03, 11.03]) g.box(1.9, 1.7, 0.08, i * 3.5, y, z, WIN);
    s.box(0.7, 0.45, 0.04, x, y + 0.1, -11.84, P.dsteel);             // air unit grille plate
    s.surf('metal').box(1.0, 2.1, 0.1, 6, 23.38, 5.22, P.navy);        // lift-head door

After (4 triangles a window, with frame, mullion, transom and putty; the box's face is 11.0 out):

    for (let i = -3; i <= 3; i++)
      for (const k of [-1, 1]) {
        s.decal('window', 1.9, 1.7, i * 3.5, y + 0.85, k * 11, { n: [0, 0, k], col: 0xd9d4c8 });
        g.decal('windowlit', 1.9, 1.7, i * 3.5, y + 0.85, k * 11, { n: [0, 0, k], col: WIN, lift: 0.03 });
      }
    s.decal('fan', 0.5, 0.5, x, y + 0.33, -11.825, { n: [0, 0, -1], col: P.steel, lift: 0.01 });
    s.decal('hatch', 1.0, 2.1, 6, 24.43, 5.2, { col: P.navy });       // centre y = foot + h/2

(Note `s.box` stands on its y, a decal is CENTRED: add h/2.)

## Added in round 17: `frond`, `frondDry` (cells 35, 36)
A coconut-palm frond as a cut-out, lit card, 4:1, root at u = 0, ONE face (lay a second decal with `n` reversed for the underside): `s.decal('frond', 5, 1.25, x, y, z, { n: [0, 1, 0], up: [0, 0, 1], col: <leaf green> })`; `frondDry` the same with a brown `col`. Far off they fade to a tint of their cover (0.31 / 0.22) as `leafcard` does. Used by Rapids' palm (scenery/Monsoon.js, three lengths along each rib's arch via props/canopy.js `cardStrip`).
