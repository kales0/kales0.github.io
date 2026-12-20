# Solstice Rush

A helper (subagent): read `docs/helper-brief.md` and your task, nothing more. Otherwise: read `NEXT.md` first (short,
current: state and open work), then `docs/README.md`, which says what to read next and HOW THE
DOCUMENTATION IS KEPT. Keeping it current is part of every change: there is no log; the file for the thing you changed is
edited so it says what is true now, before the check-in. `README.md` has the build commands and the list of headless test tools.

## How to work (the owner's orders, 19 December; these come before any default of yours)

He ordered this many times and it was ignored for a whole day ("use as many resources as you can I expect to see you
maximizing effort, as many subagents, as many tabs, you do not limit yourself, DO IT"; "if I say do it you DO IT").
His order IS the request to use helpers: never hold back on them out of caution or cost.
- START OF EVERY TASK: list the pieces that can run on their own (each review, each circuit to diagnose, docs, commit
  prep, a build) and launch a helper for EVERY one in the same step, a dozen if there are a dozen. Do only the piece
  that truly depends on another yourself.
- NEVER `sleep` to wait. While checks run, read every tab in one step (one call per tab, all in the same message), queue
  the next check the moment one finishes, and keep working on the rest.
- Picture checks: many tabs at once, one circuit a tab. A TIMING check (benchmark, `__review.prof`) cannot share the card:
  make it seconds long (both builds in one page, alternated) and run it with no other tab drawing, while helpers work.
- Before reporting, committing or saying "done": read EVERY tab that was started. Never write "not read".
- Tests run on his PC in Chrome, never in the cloud (helpers: no browser, no check.mjs).

## Before building any model (learned the hard way, 13 December)

- In the prop kit `s.box(w, h, d, x, y, z)` and `s.cyl(...)` STAND ON `y` (their foot). They are not centred on it;
  `s.beam` is the centred box. An upright part written as if centred sits half its height too high and sticks out of
  whatever it belongs to. When anything "sticks up", check this first.
- Lettering, markings and panel detail are never built of geometry. Tiling detail goes in the surface texture
  (render/SurfaceTex.js); anything that must be at an exact spot is a DECAL (world/props/decals.js). The owner expects
  decals and textures to be used wherever they look as good as geometry.
- The kit's glow (`g.`) is OPAQUE. Never use it for something meant to be seen through.
- In a shader never `pow(x, 2.0)` a value that can be negative: on the owner's card it draws black.
- What the owner asked of ONE model is not a rule for the project. His notes on Starfall's freighter (no fins, no wings,
  nothing flaring, greys with a little white, detail let into the body, progress stills in the chat) were about that ship.
  Do not carry them to other ships or props unless he says so; ask, or go by what he says about the thing in hand.
- In `docs/` and NEXT.md, a task is something the owner asked for. The assistant's own ideas are written as suggestions,
  marked as its own, and never listed as "next" or "first thing" until he has agreed to them.



## What a frame costs here (round 14, measured on the owner's card)

The frame is bound by SCRIPT: the draws the script issues (several hundred to about nine hundred at a start line since
round 15; one draw is worth about 8000 triangles), not by triangles or pixels. Before calling anything a performance gain, measure it with `__review.prof(n)` and
`__review.feature(name, on)` in ONE loaded page (`docs/shared/performance.md`); two loads differ by ±0.3 ms and other live tabs ruin a
timing. Fewer triangles is not faster on his card; fewer draws is.

Decals: `s.decal(…)` / `g.decal(…)`; read `DECALS-READY.md` in the project folder first. A conversion is kept only if it looks the same or
better from where the thing is seen, in a before/after pair on his card.
