# Shortcut audit (NEXT item 000)

19 December. A read of src/ for shortcuts and special cases, ranked by how much each matters. Nothing here is fixed yet;
each fix is made in the shared system (owner rule), checked on his card, and this file is edited to say what is still open.
Line numbers are as of 19 December.

## Correctness

1. UNGUARDED `normalize(cross(dFdx, dFdy))` in four shaders: Leviathan.js:1583, :1590; Frostbite.js:5045; render/Ice.js:41.
   The same NaN that drew black shards on Solstice's cliffs (fixed in SceneryBase.js:101-125 `landShade`). Fix: one guarded
   `faceNormal()` in the shader library, used by all four.
2. ADDING A HOOK DOES NOT CHANGE THE PROGRAM CACHE KEY: Graphics.js:23-56 `addHook`. The shadow branch (38-46) changes only
   `userData.ownHook`; the wrappers (49, 252-258) all print the same text, so different hooks can share a key. IceCave.js:708
   adds a hook after Ice.js:58-60 set the key. No clash today (different values), a trap for the next world. The `:csm` key
   suffix is hand-built 14 times in 11 files. Fix: `addHook(mat, fn, key)` composes the key from each hook. Also an `import`
   sits after the function body at Graphics.js:57.
3. GRAVITY 26 COPIED: `G_AIR` (track/constants.js:3) says jump arcs and physics must agree, yet TrackBuilder.js:437 and
   Routes.js:99 (must match), shows/deeps.js:158, shows/dragon.js:99, Particles.js:143 write 26. Fix: import `G_AIR`.

## Circuit names in shared code

4. world/Extras.js: `MADE` table (:238), `rockCol` by kit (:466), `snowy`/`icy` as `kit === 'frostbite' || 'wake'`
   (:467, :759). Fix: `made`, `rock`, `snow` in each kit's `traits`; delete the tables.
5. Broadside.js:2013 and Leviathan.js:1573 delete `LAND_FACET_MIX`; Leviathan then writes its own unguarded copy (:1590).
   Fix: each declares its `landFacet` range and uses the shared shading.
6. Extras.js:1148-1162: crab and mammoth have their own branches beside `CREATURE()`; hut/crate a fixed 1.15 scale;
   creatures come alive only when `path === S.track`, so on routes they stay props. Fix: one creature list, scale on the
   definition, routes treated like the road.
7. SceneryBase.js:2053 `if (name === 'beast') this.beastGlow = …` inside the shared life-material builder; Props.js:5254,
   :5257 and Interceptor.js:188, :470 default the palette to 'solstice'.

## Dead or duplicated

8. SceneryBase.js:3068-3122 `_flowMat`: its body never runs (Rapids.js:1916 replaces it with `waterMaterial`); a second
   water shader without the real lighting; passes data through `this._half`/`this._metres`. Fix: the base uses
   `waterMaterial` with explicit settings; delete the hand shader.
9. Sun-strength scale `(intensity ?? 3.4)/3.4` written four times with different floors and night factors
   (SceneryBase.js:3073, Rapids.js:75, :1921, Shows.js:317) and a fifth 3.4 at Graphics.js:272. Fix: one function, one
   constant.
10. `warmRoad` (TrackMesh.js:300) has no callers; Warm.js:93-98 does the same inline. Fix: one of them.
11. Unused exports: math.js `remap`, `wrapDelta`; DecalTex.js `decalSheet`, `decalCell`; Narrows.js `AWNING_CLOTH`;
    LavaRun.js `lavaRun`; SurfaceTex.js:427 `setSurfaceGain`. Since nothing calls the last, `uSurfGain` is always 1 but is
    still multiplied in every lit material (SurfaceTex.js:587, :592, :678, :683, :695, :702).
12. Flow.js:282 `if (e.kind !== 'switch' || true)`: always true.
13. "Old way" switches kept alive: 14 address flags (`zrev`, `landfacets`, `iceshadow`, `noclip`, `merge`, …) and about 32
    `P.noX`/`__perf` switches (Remote.js:682-723), each a second path. Fix: settle each; keep only what the single render
    layer needs.

Checked and fine: UI.js:1090 (screen names), Loading.js:161 (moves old saved records once), the hoop styles in
Shows.js:218-240 and Extras.js:1198-1226 (from kit traits). No TODO or hack notes in src/.

## Also found on his card, 19 December (not from the read)

14. SHADERS COMPILED DURING A RACE (a stutter), the same on the build from before the render rebuild, so old:
    warm-runner.html, high, 3600 frames from the start: frostbite +2 (a RawShaderMaterial by frame 600, a MeshDepthMaterial
    late), solstice +2 MeshDepthMaterial, cinder/rapids/wake/deeps +1 RawShaderMaterial early, starfall and dreadnought 0.
    Cause and change (waits for the card; meter part confirmed on the card, round 1): (a) the RawShaderMaterial is the post
    chain's light meter (PostFX), made at its first reading on race frame 8 (`meterOn` only on day circuits in a race): now
    made in the PostFX constructor, and `_precompile` compiles the passes the current tier's chain draws
    (`post.compilePrograms({ bloom })`: composite and meter always, blur with motion blur or the far resolve, the bloom
    pyramid with bloom; a tier change runs `_precompile` again; `distances` stays lazy, review tools only).
    (b) the MeshDepthMaterial programs are the shadow pass's: three r170's compile() never makes them, and could not (they are
    keyed on the depth buffer's way round, which the pass turns). `Warm._warmShadows` draws the shadow pass once, at the end
    of `_precompile`: behind the loading screen for a race, behind the dark of a preview's swap, after a lost context is
    restored (no screen covers that; every program is being rebuilt then anyway), and in `_warmWorld` only during a cup's rush.
    NOT after the quality steps down in a race (`_stepDown`: `_precompile({ shadows: false })`); a tier with another number
    of cascades then compiles its depth programs as casters are first drawn, as before this change. Every caster is in the
    pass: hidden or culled ones (and hidden materials), every mesh marked `userData.mayCast` (ShadowFar's twins; the
    scatter's squares and far shapes, which `_cull` lets cast only within 1200 m / `loShade`: card round 1 still showed depth
    programs late on frostbite and solstice, as squares came within 1200 m), ShadowFar's rules off; each caster in one map
    per kind (depth; distance), and COMPILED, NOT DRAWN: instanced counts and draw ranges are set to none for the pass
    (three r170 makes the program in renderBufferDirect before it looks at the count). It still hands the card, at load, the
    geometry, instance buffers and alpha textures of casters that are hidden or far (bounded by what the scene holds; they
    would be handed over at their first draw anyway). DRAWN TWICE, once in each kind of first render of a frame (card round
    2: depth programs are keyed on the light counts of the render the maps are drawn in, the world's in the chase view, the
    cockpit's in the seat, whose camera sees no headlamp; the pass had made only the world render's, so a race in the seat
    still compiled them mid-race: a car body, a scatter square's far shape): the casters chosen by the world camera's layers
    (`device.shadows.drawWith`), the lights by the world camera's and then the cockpit camera's. EACH CASTER ITS OWN PROGRAM
    (card round 3, a DoubleSide car body in the chase view: its key differed from one held only in doubleSided/flipSided):
    three r170 shares one depth material among casters and sets its side per draw, but picks a new program only when
    setProgram's checks say so (instanced, skinned, ...; not the side), so the programs a pass makes depend on draw order.
    In the warm pass each caster's depth material is marked changed just before its draw (`onBeforeShadow`), so every
    caster gets the program its own state asks for. The picture's own pass draws only what is never culled (its frustum is
    1 m deep, 1000 km out), into an 8x8 target. Every flag, count and range is put back by the pass's rule and again in a
    `finally`. THE HOOK IS SET WHERE IT IS HELD (gwarm9): never added to a caster and deleted again, because a property
    deleted from an object leaves V8 keeping that object in its slow "dictionary" form for good (shown in V8 12.4 with
    three r170's own classes), so every caster would have been read slowly in every frame after the first warm. The pass
    sets its hook on the prototype that holds `onBeforeShadow` (Object3D's empty one, BatchedMesh's own), chains each
    caster's original hook, and gives the prototypes their hooks back after.
    NOTHING LEFT FOR THE NEXT FRAMES. ShadowFar's 120-frame caster-cache refresh counts only frames on which the
    depth cull runs (`if (!globalThis.__perf?.noShadowDepth) frame++;`). The pass sets `noShadowDepth`, so it no longer
    moves the refresh on. The review switch `feature('shadowFar', false)` sets only `noShadowFar`, so the refresh goes on
    while the cull does. A shadow map that did not exist before the pass is disposed and set to null after it, so the next
    frame makes and draws it as it would have. `gfx._skipLast` (Graphics' `_farCascade`) is set only if the pass drew the
    far cascade (its `autoUpdate` not false, or `needsUpdate`, before the pass); otherwise it is left alone.
    On the card: gwarm5, 0 compiled in race on all 8 circuits and both cups; pictures within 1 level of the ref20 family
    except Cinder: frame 17 draws a faint glow on a far dead tree's branch, up to 7 levels, on every quality. gwarm8 (with
    the fixes above) draws Cinder IDENTICALLY to gwarm5, so leftover shadow state was not the cause; the fixes stay on their
    own merits (independent review). Neither random numbers nor the det clock is the cause either (NEXT.md): still open,
    seen only in det captures. gwarm8 otherwise as gwarm5: draws and triangles identical to the references. gwarm9 (the hook
    where it is held, the committed source): 0 compiled in race on all 8 circuits and both cups, context loss PASS, pictures
    and counts unchanged against gwarm8 but for flaky one-frame sparkles.
    Open: an in-page `__review.prof` check that casters stay fast after the pass in gwarm9 (agents/prof-ownprop.js; its LIVE
    probe should read "fast at start"), run when nothing else is drawing on the card.
