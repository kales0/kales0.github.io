# e1-serpent: Wake's serpent (the Colossus), one smooth sinuous animal

## 1. Cause (read from the code, src/world/Colossus.js as in base-1216)
- `arch(P0,P1,peak,r)` lerps P0->P1: every length is a STRAIGHT line in plan; only y is lifted (pow(sin,0.8)).
  Placed lengths (m along road, lat right of road, from the dumped points): tail base (-117,-66) pointing out-left;
  A0 (-89,-60)->(-34,-76) along the road; A1 (-22,-84)->(22,82) straight across it at 90 deg, 172 m long; A2 (34,76)->(99,60)
  along the road; neck from B (121,54) going STRAIGHT UP then bent back to the head at (106,50,y44). So from above: four
  straight lengths at right angles, and A2 dives at x=99 heading +T while the neck rises 22 m further on and folds back
  over it: the V at the hole.
- Girth not kept: arch ends taper to 0.72r (5.8 m) at the ice, the neck is 9 m at the ice.
- The neck is a quadratic Bezier a(B,Y0-9) -> b(straight above B) -> c(head): a vertical start that turns ~90 deg within a few
  metres, radius of curvature below the tube's 9 m radius -> the inner side folds (the "waist"), then the 9 m tube flares out at
  the ice (the "wedge").

## 2. Design (prototyped in plan first: /home/claude/ser/proto2.py, opt.py)
- ONE centre line from the tail's root to the back of the skull, built from the head backwards by integrating a curvature
  table (a serpenoid: heading = integral of a smooth curvature), so every bend is a real arc and the plan is C2 smooth.
  Head stays where it was (P, face, yaw0 unchanged). From the head: a 166 deg turn of radius 20 m (the neck coils round as it
  rises), a long bow (k 0.012) that carries the sail length, the crossing under the road at ~65 deg to it near m=+6 (between
  the piers at +-34), a bow back (k -0.02) along the left, and the tail's root turning out to the left.
- Height along it: one smooth cosine wave through humps (A0 +9, A1 = old pk1 under the road, A2 +10 with the sail) and
  troughs at -10.5 m (the back 2+ m under the ice), the neck rising out of the last trough to the head at y 44. Min radius of
  curvature on the visible body ~2x the tube radius (prototype), so nothing folds (the old neck folded: the "waist").
- Girth one function of length: 7.6 at the tail root, 8.2-8.5 through the coils, 9 at the neck's foot, 6.8 at the skull.

## 3. Built (src/world/Colossus.js only)
- `arch()` and the separate neck are gone. One `tube()` over 160 stations (2.5 m apart along the body) from the tail's root to the
  skull: one mesh instead of four. Holes are now ovals laid where the centre line actually crosses the ice, as long as the
  body's cut (r/sin(slope)), each vertex on the ground (`groundAt`+0.14); hummocks are not put under the body. Tail root and
  its direction come from the start of the centre line (tail pointing out-left as before), with a long lead for it to lie in.
- Plan after first look on his card: the tail and the first coil read as one straight line from above; the curvature at the
  tail's root was raised (0.012 -> 0.017 over 60 m) so the left half is an S too.
- MOTION (animal rule): a slow wave runs from the tail to the head (period ~10 s, wavelength ~157 m): each coil lifts up to
  1.25 m and swings 0.9 m sideways as it passes, weighted to nothing at the ice so the holes stay put; the head is carried on
  the end of the neck (CPU copy of the same sum). Vertex shader on the body's own materials (bodyMat, bodyGlow, bodyDepth for
  shadows); spines, sail skin and lights carry the same `aBody` attribute so they ride with it.
- Count (cloud eval, the Colossus's root): BEFORE 9226 tris, 17 meshes (13 cast shadows); AFTER 12042 tris, 15 meshes
  (11 cast). -2 draws in the picture and -2 per shadow pass; +2.8k triangles.
- Second plan pass (after seeing it from above on his card): the first visible coil had a bend each way inside it and read
  straight; the turn back after the road was moved earlier (s_head 232-272, k -0.024) and the root's bow made one-signed
  (k +0.012 from 278), so every coil that shows is bent one way only. Tail now points out-left, ~73 deg off the road.
- Wave raised to 2.0 m lift / 1.3 m swing after a close look (1.25/0.9 did not read from 200 m).

## 4. Stills (his card, 1568x392 window, /home/claude/ser/card/)
- before_0 overhead (four straight lengths at right angles), before_1/2 neck at the ice, before_3 the back's bend, before_4 road.
- after_0 overhead, after_1 neck from behind, after_2 neck at the ice (r=2 build: smooth, girth kept, no waist, no V),
  after_3 the back's bend, after_4 road-level view (walls hide the body; the head reads as before), after_5 overhead zoom,
  after_6/7 the first coil 4 s apart (the wave moving: hump top and lights shift, spines ride with it).
- Cloud: /home/claude/ser/tour_bt.png (before), tour_w-serpent.png (first after).

## 5. Checks
- `check.mjs quick wake`: all clear. `lap-test wake boost`: PASS, nothing threw, script 0.23 ms/frame, geometries 254->254.
- float-audit: nothing of the Colossus. bury-audit: 4 single instances elsewhere (icemark u1240 in a bergslab, pressridges, a tusk), none of mine.
- Clearance (eval): body top + full wave lift under the deck >= 11.1 m (old coil ~13.6 m; girth 8.5 vs 8 and the 2 m lift); nearest
  pier centre 27.4 m from the centre line (the added pier at +34), so ~18 m between hide and pier. No spines within 26 m of the road.
- Only src/world/Colossus.js changed (diff -rq against base-1216/src). Wake.js untouched.
- NOT verified: Firefox; the wave judged only from two frames 4 s apart, not watched; his eyes.
