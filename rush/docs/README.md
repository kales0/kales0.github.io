# Solstice Rush: the documentation

Written for whoever works on the game next, a person or an AI assistant, including the assistant that wrote it after its
own memory has been summarised. If it is not in these files, assume it has been forgotten.

## Read in this order
1. `../NEXT.md`: where things stand and the open work. Short. Read all of it.
2. `02-owner-rules.md`: what the owner has said, in three parts: standing instructions, decisions about one thing, and
   feedback. Only the first part is rules. Read all of it.
3. `05-working-method.md`: build, check, publish, commit, and what the cloud cannot show.
4. The file for what you are about to touch, whole, before touching it:
   - a circuit: `circuits/<id>.md` (solstice, cinder, deeps, dreadnought, frostbite, rapids, starfall, wake)
   - something shared: `shared/performance.md`, `shared/rendering-and-shaders.md`, `shared/ui-hud-audio.md`,
     `shared/cars-and-driving.md`, `shared/tools-and-testing.md`, `shared/general.md`
   - ANY fault he reports that the cloud cannot show: `shared/firefox.md` FIRST
   - any animal: `shared/animals.md`
5. When needed: `01-goals.md` (what the game is), `03-circuits-and-cups.md`, `04-engine.md`.
`archive/` is history by day, unedited. Never needed to work; there so nothing was thrown away.
Also in the project folder: `issues/` (written plans), `AUDIT.md`, `REVIEW.md`, `NEXT-archive.md` (all older).

## How these files are kept. THIS IS THE RULE.
The owner, 14 December: "you are supposed to be keeping our documentation up to date it is equally there for you as it is for
other agents", "full logs of every change is a dumb way to establish our core goals and functionality", "every time you
condense you lose vital context if the documents are neglected you forget".

1. THERE IS NO LOG. Nothing is appended with a date. When something changes, open the file it belongs to and change its
   "Now" section so that it says what is true now. Replace what it supersedes; delete what is no longer true.
2. What changed and why, as history, goes in the git commit message, not in these files.
3. When the owner says something to keep: `02-owner-rules.md`, the same day, his words, in the right part. Feedback goes in
   Part C. Nothing goes in Part A unless he said always, never or all maps, or said it is a rule.
4. Open work lives in `NEXT.md` only, and only what he asked for. The assistant's ideas are marked as its own.
5. Documentation is part of every check-in: no publish and commit without the files above brought up to date first.
6. Before starting on a circuit or subject, read its file whole. If it still has "Notes from the old log", fold them into
   "Now" (a later note overrides an earlier one) and delete them: the file gets shorter each time it is worked on.
7. No file may grow past what can be read whole in one go (about 40 KB). Split it by subject if it does.
9. HOW A THING WORKS goes in `shared/`; WHERE IT IS USED and what the owner decided for that place goes in the circuit's file,
   with a pointer. A mechanism is never filed under the one circuit that happens to use it today.
8. When a chat is long, or before it ends: compare what was done with these files and fix them before stopping.

## What state these files are in (14 December 2026): be honest about it
- The old HANDOFF.md was 3,600 lines: 800 of designed handoff and 2,800 of dated log. It has been taken apart, not rewritten.
- `01`, `03`, `04` are its designed sections as they stood in early December. Parts are stale.
- `02-owner-rules.md` and `05-working-method.md` were written fresh on 14 December.
- Every circuit file has a "Now" section written on 14 December from that day's work and the owner's list. Below it are that
  circuit's notes from the log, sorted there by a script (by circuit and landmark names; a note naming four or more circuits
  went to `shared/`). The sorting was checked: every line of the old log is in a subject file. It was NOT read and distilled.
- Two files are over the size in rule 7 and are the first to cut down: `shared/performance.md` (98 KB, mostly the review
  rounds of 12 to 14 December) and `shared/general.md` (54 KB).
- So what is known for certain to be current is `NEXT.md`, `02`, `05` and the "Now" sections. Everything under "Notes from the
  old log" is true as of its date and may have been overturned since. Rule 6 is how that gets cured.
