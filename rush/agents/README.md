# agents/: what the coordinator hands to helper agents

These are the briefs and tools used to run many helper agents on this project at once (see HANDOFF.md sections 4bf and 4bg).
Paths inside them are the cloud workspace's (`/home/claude/...`): `/home/claude/solstice-rush` is this repository,
`/home/claude/briefs` is this folder, `/home/claude/issues` is `../issues`, `/home/claude/w-<name>` are per-helper copies.

- `gpu-fix.txt`: how a FIXER looks at its work on the owner's graphics card (his Chrome, one tab a helper, builds served
  by XAMPP from `agents/builds/w-<name>.html`). Current.
- `gpu-review.txt`: how a REVIEWER drives a lap and writes `issues/<circuit>-gpu2.md`. Current.
- `common2.txt`: the common first half of every fixer's brief (the project, the owner's bar, file ownership).
- `r13-<name>.txt`: round 13's briefs, one a helper (eight circuits; main/main2 = road files; fx = land, sway, smoke;
  extras = piers; car = boost flames and shows; sky = clouds).
- `LAUNCH-r13.md`: the order things are started in. `merge.py`: lists what each helper copy changed against a baseline and
  merges it, flagging overlaps. `courier-wait.sh`: waits for helper builds to deliver to the PC.
- `logs/r12`, `logs/r13`: every helper's own log (what it did, how it verified, what is left).

- `idle.html`: the page a helper's tab rests on between looks. `builds/` (git-ignored): where helper builds are served from.
