# Brief for a helper (subagent) on Solstice Rush

The coordinator gives you this file plus a TASK block: what to do, the exact items, your working copy, and the short list of
files to read. Read this file and the files your task names. Do not read the rest of `docs/` 'to be safe': look something up
in it only when your task needs it (`docs/README.md` says where each subject lives).

## The owner's standard, in short (the full text is `docs/02-owner-rules.md`; look up a part there when it bears on your task)
- "you know I will reject work below our quality level". Near photo realism: real textures and surfaces, nothing polygonal,
  paper thin, floating, clipping, seen through or flickering. Mechanical things look functional.
- "Performance is king." Count what you add (triangles, draws). Instance what repeats, give big things a far version, use
  decals and textures where they look as good as geometry. Frame rate never changes behaviour.
- Trace a fault to its cause and measure it: "you do not come back to me with I don;t know, you trace that code through".
  Never say a thing cannot be done before trying the ways there are.
- Do what was asked and no more. Change a look only on the circuit named.
- No behaviour by kind of track section or circuit name in shared code: a difference is measured from the place or declared as
  a value in that circuit's own file.
- Every circuit has a story and every prop decision stems from it. Animals move as animals. Crowds are not humans only.
- His call only, never changed unasked: the car; speed lines and motion blur; the boost flash; the Deeps' shaft walls; the lava
  lake's pattern; Solstice's ringed planet; the avalanche's design; the town street's width; Cinder's vents; Starfall's freighter.
- He plays in Firefox: rely on nothing Chrome-only; guard every normalize, pow, sqrt and division in a shader.
- His words are exact. Quote him only from `docs/archive/`, `docs/02-owner-rules.md`, `NEXT.md` or a code comment, typos and
  all; otherwise say what he wanted without quotation marks. Keep apart what he settled, what is open by his words, and what
  is only the assistant's idea.

## Where you work
- Your own copy of the source, named in your task. Edit only there unless the task says otherwise.
- Build `node tools/build.mjs`; format touched files `npx prettier --print-width 160 --write <file>`.
- Cloud jobs share two cores: always `flock /tmp/cloud.lock <command>`. `node tools/check.mjs quick <id>`; stills
  `node tools/cam.mjs <id> "cx,cy,cz:tx,ty,tz" ... high`; `node tools/eval.mjs <id> "<js>"`; `node tools/lap-test.mjs <id> boost`
  only if you touched a show, a route, physics or the frame loop.
- His graphics card (when the task says his Chrome is open): `docs/shared/review-on-his-card.md`. One tab of your own; never
  close the group's first tab; rest your tab on `agents/builds/idle.html` whenever you are not
  looking (parked on the blank page is fine), and never leave a tab sitting on the game or on a video: close every reference or
  extra tab as soon as you are done with it (the owner, 16 December: "parking tabs in blank is fine my point was I saw tabs
  seemingly left open on youtube, left open on the game, doing nothing").

## Spend tokens on the work, not on rereading
- Read a big file once and take notes; search (`grep -n`) for the rest instead of reading files whole again.
- Stills: one BEFORE and one AFTER from the camera that shows the fault, plus the angles needed to prove it fixed everywhere.
  While still trying things, judge from numbers (a ray's hits, a count, a pixel value) and take the picture when you think it
  is right. Use `scale` 0.4 to 0.5 on screenshots unless a detail needs more.
- If you are stuck after two tries at the same thing, stop and write down what you know in the report rather than looping.
- Write your report to the file the task names AS YOU GO (cause found, change made, checks run), so a helper stopped by a
  limit or a restart leaves its work readable.

## Report (to the file the task names, and handed back; short, facts only)
1. The cause, with the evidence. 2. What you changed (files, functions, why this way; triangles and draws added or saved).
3. Stills judged from (paths), before and after. 4. Checks run and results; what is NOT verified (Firefox, motion, his eyes).
5. Things below the bar that were not yours to change, one line each. 6. Text the documentation should carry, ready to paste.
Do not publish, do not commit to his folder, do not edit `docs/` or `NEXT.md` unless the task says so.
