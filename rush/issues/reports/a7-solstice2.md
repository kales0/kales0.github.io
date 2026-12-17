# A7: Solstice Circuit's remaining animals (helper w-asol2)

Working copy /home/claude/w-asol2 (identical to base-1216e/src at the start). Own tab on his Chrome (535457913).
Stills: issues/stills/a7-solstice2/.

## Reference (stepped frame by frame in my own tab on his Chrome: Commons video seeked into a canvas sheet, as a1 did)
- SEA SNAKE: "Colubrine sea krait (Laticauda colubrina).webm" (Commons, 136 s, from above over sand). Coarse sheet 2-131 s
  every 5.6 s; fine 6.0-10.6 s at 0.2 s and 7.2-8.3 s at 0.1 s (head right, swimming right). Beats:
  - Lateral undulation only; the HEAD runs nearly straight on its line, yawing very little; every point behind follows the
    head's path, so the S shape almost STANDS STILL on the ground while the body slides through it (crests drift back only
    slowly: slip U/V about 0.8).
  - The wave starts as a small kink just behind the head (short wavelength there, about 0.45 L) and lengthens and grows
    towards the rear (about 0.8 L, the biggest sweep in the rear half); the flattened tail sweeps last.
  - About 1.5 to 2 waves on the body at once.
- MORAY: "Moray eel.webm" (Commons, 8 s, green moray out of its crevice), 0-7.7 s at 0.35 s. Beats: neck arched out of the hole,
  head held level and still; the mouth gapes and closes on a steady breathing rhythm: open 1.75-2.45 s, shut 2.8-4.55, open
  4.9-5.95, shut 6.3-7.0, open again 7.35: a cycle of about 3 s, open about a third of it; the head eases forward a little at
  each gape. (Used for the heads by the jumps: a serpent standing out of the water, breathing, watching.)
- KOI: "Koi (Zoo Eberswalde).webm" (Commons, 8.8 s, 4K, from above-side), coarse 0-8.4 s at 0.4 s, fine 4.6-5.7 s at 0.1 s
  (white koi, head left). Beats: carangiform: the front 55-60 % of the body stays near straight, the bend is in the rear 40 %
  and the tail fin lags it; one full tail beat about 0.9-1.0 s at slow cruise (tail over to one side 5.0-5.2, straight
  5.3-5.4, over to the other 5.5-5.7); head yaw small, opposite the tail; pectoral fins held out and sculling; the body rolls
  a little and the fish rises and dips slowly.

## What there was (live index.html on his card, 16 Dec; before-props.png, before-serpent-*-strip.jpg)
- Show serpent: one tube of 92 rings x 10 sides on a fixed parabola from the sea, over the road and back; a sideways wave
  `R*1.5*sin(s*0.06 - T*2.2)` whose crests ran FORWARD in the world at 37 m/s while the body went 69 m/s: the body slid
  through a fast short wiggle (the opposite of a swimmer: the wave must run back along the body faster than the body goes).
  Seen from the roadside the arch moved as one rigid curve; from above a short tremble. Head fixed to the tangent.
- Heads by the jumps (`x_head`): a ball on a cylinder with a box for a frill, shader `swing`. NOT PLACED ON SOLSTICE: no x_head
  batch and no spouts exist in the loaded world (scene search and `sc.batches` on his card); `gapsStep` (Extras.js) puts the
  head only where `occ.free(px, pz, 8, g, road+16)`, and both Solstice jumps (Skipping Stone, The Cannon) fail it. Not mine
  to change (Extras.js); the head was rebuilt and given life anyway (below) so it is ready wherever it is placed.
- Serpent rings (`x_hoop`): 5 (two at the Skipping Stone R 24, three at The Cannon R 20), a 7-sided tube and a ball for a
  head; rigid, turning in their plane at 0.5 rad/s, every other one (k odd) the other way: so TWO OF THE FIVE WENT ROUND TAIL
  FIRST (the body runs counter-clockwise from the head, so a ring turning counter-clockwise drags its tail ahead).
- Lantern carp (`x_koi`): a squashed ball, two boxes and two plates over a brown box, 384 triangles; rigid, slid across.
- Paper dragons: lit only from outside: dark red at night.

## What was changed (files: world/shows/serpent.js, world/scenery/SolsticeLife.js, world/scenery/Solstice.js (`_mover`
## only), world/kits/solstice.js (x_koi, x_hoop, x_head), new world/props/serpenthead.js, new world/props/lanterncarp.js)
1. SHOW SERPENT (shows/serpent.js). Body 124 rings x 16 sides (was 92 x 10: polygonal close up). Swims as the krait does:
   a sideways wave whose wavelength grows from 0.45 of the length at the neck to 0.85 at the tail (phase integrated along the
   body, `sh.phi`), sweep 2.9 m at the head growing to 16.8 m in the rear half (`sh.amp`), a beat of 2.05 s, so the wave runs
   back along the body at about 1/0.8 of its speed: the S nearly stands still over the water while the body slides through
   it, the head runs nearly straight. Eased to a third in the sea so where it breaks the water stays with the foam. The sail
   along its back sways a beat behind the body. THE HEAD LEADS AND LOOKS: out of the water it turns toward the camera (up to
   0.5 rad off its line, eased at 4/s, never more than a neck can turn), then back to its line to dive; jaw as before. The
   pectoral fins behind the head beat with the wave, in opposition.
2. SERPENT HEAD (new props/serpenthead.js, used by x_head and x_hoop): a lofted skull (18 x 22: broad over the jaw muscles,
   brow ridges, long tapering snout, flat red palate), its own LOWER JAW hinged at the back of the mouth, rows of teeth on both
   jaws with fangs, eyes glowing in dark sockets, nostrils, gold horns in two pieces, a frill of three fins per cheek, and (for
   x_head) a neck of 26 rings arched out of the water like a moray's out of its hole.
3. HEADS BY THE JUMPS (x_head, `LIFE.serphead`): breathing gape as the moray (3.1 s, open a third), the head easing forward at
   each gape; looking about slowly when nothing is near; WATCHES the car within about 600 m (yaw to 1.1 rad, pitch -0.45..0.3,
   the turn taken along the neck, none at the water), and gapes wide when it is close (camera found in the head's own frame
   from the instance matrix). Not on Solstice today (above): judged only on the prop sheet.
4. SERPENT RINGS (x_hoop, `LIFE.serpring`, Solstice `_mover`): 12-sided body of 65 rings, the new head with the tail in its
   open jaws. It swims round itself: a side-to-side wave out of the ring's plane (its back is outward), growing from behind
   the head and dying away where the tail enters the jaws (0.12 of the radius, 2.4-2.9 m), half the body a wavelength, 4.8 s a
   beat, running head to tail. Every ring now goes round HEAD FIRST: `_mover` reads the turn the shared code gives each ring and
   turns a tail-first one over (half a turn about its own x: same place, same plane). The five share one material and are
   drawn together (a hidden empty InstancedMesh makes the material instanceable, as a1 did for the whales).
5. LANTERN CARP (x_koi, new props/lanterncarp.js, `LIFE.koiswim`): a paper koi on a cane frame on its parade float, worked on
   three poles from the float (bearers hidden in it, as on many festival floats; no figures added: the dragons have none
   either). One paper skin of 44 rings x 22 (koi's deep body, slim tail root), kohaku patches and red cap, the hoops showing
   through as fainter bands, gill line, round red mouth with barbels, gold-rimmed glowing eyes; fins of paper on cane ribs:
   long dorsal, sculling pectorals, pelvics, anal, a long forked tail fin. The float: a deck on a red skirt to the ground (no
   wheels to spin), gold trim, four corner lanterns. SWIMS as the koi does: front half near straight, the bend and the tail fin
   in the rear half lagging, the head yawing a little against the tail, 1.5 / 1.63 s a beat (each carp its own), sections
   kept square to the line (no shear); pectorals scull at twice the beat; the mouth works; the bearers lift and lower it
   slowly, nose up as it rises; poles pivot at the deck and lean with the body. LIT FROM INSIDE (warm emissive on the paper).
6. PAPER DRAGONS (dragon's own material, `LIFE.dragondance` only): the paper of the body and head glows from inside, warm
   (diffuse x (1, 0.7, 0.42) x 1.6), a little brighter between the poles where the lamps hang, the hoop bands darker, a small
   slow waver; poles, horns, teeth not lit; MeshStandard only (`#ifdef STANDARD`), so the glow material is untouched.

## Cost
- Triangles (his card, `__review.props`): x_koi 384 -> 3244 (x2), x_hoop 692 -> 3804 (x5: +15.6k), x_head 204 -> 2956 (0 placed).
  Show serpent 4.0k -> 8.4k, only while the show runs; CPU skinning 1984 vertices a frame while it runs (was 920).
- Draws: rings unchanged (one instanced draw solid + one glow, by the hidden-instance trick). Carp +2 (each carp has its own
  material for its own tempo, so they are drawn one by one: solid and glow each; was one instanced pair). Dragons unchanged
  from a1. Not timed with `prof` (other helpers' tabs live).

## Stills (issues/stills/a7-solstice2/, all on his card; builds w-asol2.html r=1..3, live index.html r=713/714)
- Reference: ref-krait-7.2-8.3s.jpg, ref-moray-0.35s.jpg, ref-koi-4.6-5.7s.jpg.
- Before: before-props.png (koi, ring, head, dragon on the prop sheet), before-serpent-side-strip.jpg and
  before-serpent-top-strip.jpg (T 1.4-4.7 s every 0.3 s), before-dragon-dark.jpg (black silhouette at the parade).
- After: after-props.png; after-serpent-side-strip.jpg, after-serpent-top-strip.jpg (from above: an S growing toward the
  tail, near standing while the body slides through), after-serpent-head-looks-strip.jpg (from the road: the head turns to
  the camera, jaws open, then back to its line and dives); after-koi-top-strip-1.5s.jpg (12 frames 0.125 s apart over one
  beat: front straight, rear and tail sweeping, tail fin lagging; compare ref-koi), after-koi-side-strip.jpg (lit lantern);
  after-dragon-lit.jpg / after-dragon-lit-side.jpg (same camera as before-dragon-dark: glowing red paper); after-parade-context.jpg;
  after-ring-axis-strip.jpg, after-ring-edge-strip-4.8s.jpg (edge on: the body's wave over a beat); after-head-watching-290m.png
  (x_head placed by hand for the test only, then removed: it faces the camera from 290 m; its shader compiled and ran).
- Method: world parked (`__review.run(false)`), free camera by `__review.cam({pos, look, fov})`, the show ticked by hand
  (`S._show.def.tick` with a stand-in P) or the life clock `S._lifeTime.value` stepped, `gfx.render(0)` and the canvas copied
  into a sheet in the page.

## Checks
- `flock /tmp/cloud.lock node tools/check.mjs quick solstice`: all clear (last build).
- `lap-test solstice boost`: PASS, nothing threw, script 0.27 ms/frame, geometries 423 -> 423.
- His card (r=3, last build): no "Something went wrong" box after loading, after each `__cam` set, after 150 hand ticks of the
  show and 4 s of the game running; no console errors; no unrunnable programs (`renderer.info.programs` diagnostics).
  Every life material in use compiled (serpring, koiswim:0/1, dragondance:0/1, and serphead when tested).
- Rings: all five go round head first (measured: head velocity along the head's own forward, 1.0-1.2 m per 0.1 s).
  `stats.moverInst` 5+5 for the rings (one instanced draw each for solid and glow).
- Files changed (diff against base-1216e/src): shows/serpent.js, scenery/Solstice.js (`_mover`, one import), scenery/SolsticeLife.js,
  kits/solstice.js; new props/serpenthead.js, props/lanterncarp.js.
- NOT verified: Firefox; his eyes; `prof` timings; the x_head in place (it is not placed on Solstice); the shadow of the
  carp and the jump rings are of their rest pose (life shaders do not reach the shadow pass, as for a1's animals).

## Below the bar, not mine to change (one line each)
- The heads by the jumps are never placed on Solstice: `gapsStep` (Extras.js) refuses both spots (`occ.free`), and no spouts
  stand either. If he wants them, that placement needs a look (Extras.js or a Solstice placement of its own).
- The jump rings are dark at night (jade, lit by nothing); the pink guide rings beside them carry the light. A light for them
  is a lighting decision (circuit rule: put a light there), not made here.
- The show serpent's head is still the old balls-and-cones head (jaw, horns, frills); it now looks and leads, but a lofted
  head like props/serpenthead.js would be better. The carp's poles stand in the float with no bearers shown (as the dragons').

## Text for docs/shared/animals.md (Solstice entries), ready to paste
- THE SERPENT OF THE SHOW (`shows/serpent.js`): SWIMS as a long swimmer does: a sideways wave that starts small behind the head
  and grows and lengthens toward the tail (wavelength 0.45 of the length at the neck to 0.85 at the tail, sweep 3 m to 17 m),
  2.05 s a beat, running back along the body a little faster than the body goes, so the S nearly stands still over the water
  while the body slides through it and the head runs straight (eased in the sea so the breach stays with the foam); the sail
  sways a beat behind; the head turns to watch the cars as it crosses (up to 0.5 rad), then dives on its line. Body 124 x 16.
  Reference: "Colubrine sea krait (Laticauda colubrina).webm" (Commons) 6-10.6 s at 0.2 s and 7.2-8.3 s at 0.1 s. Judged in
  motion by the assistant on his card (strips from the road and from above, 16 December). Not yet judged by him.
- THE SERPENT RING IN EACH JUMP GAP (`x_hoop`; head props/serpenthead.js; `LIFE.serpring`; Solstice `_mover`): a 12-sided body
  and a lofted head with the tail in its open jaws; it swims round itself, a side-to-side wave out of the ring's plane growing
  from behind the head and dying away into the jaws, 4.8 s a beat, head to tail; every ring goes round head first (the shared
  code turned two of the five tail first; Solstice's `_mover` turns those over). The five drawn together. Reference: the krait
  above. Judged by the assistant (edge-on strip). Not yet judged by him.
- THE HEAD BESIDE EACH JUMP'S TAKE-OFF (`x_head`; props/serpenthead.js with a neck; `LIFE.serphead`): a serpent's head on an
  arched neck, breathing with its jaws as a moray does (3.1 s, open a third), looking about when alone, watching the car from
  about 600 m (the turn taken along the neck) and gaping wide when it is close. NOT PLACED ON SOLSTICE TODAY (Extras.js
  `gapsStep` refuses both jumps' spots). Reference: "Moray eel.webm" (Commons) 0-7.7 s at 0.35 s.
- THE LANTERN CARP (`x_koi`; props/lanterncarp.js; `LIFE.koiswim`, given by Solstice's `_mover`): a paper koi lantern on cane,
  kohaku, on its float, worked on three poles; it SWIMS as a koi: front half straight, the rear half and the tail fin sweeping
  and lagging, the head yawing against it, 1.5 / 1.63 s a beat; pectorals scull, the mouth works, the bearers lift and lower
  it; lit from inside. Reference: "Koi (Zoo Eberswalde).webm" (Commons) 4.6-5.7 s at 0.1 s. Judged by the assistant (strip
  from above over one beat). Not yet judged by him.
- THE PAPER DRAGONS: now also LIT FROM INSIDE (warm glow on the paper of body and head, in `LIFE.dragondance` only).
