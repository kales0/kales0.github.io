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

- `builds/` (git-ignored, temporary files only): helper builds `w-<name>.html` are served from it, and `builds/idle.html` is the
  page a helper's tab rests on between looks. Nothing else in `agents/` is an HTML file. If `builds/idle.html` is missing,
  write it again:

```html
<!doctype html><meta charset="utf-8"><title>Solstice Rush (helper tab: can be closed)</title>
<body style="background:#111;color:#888;font:14px system-ui;padding:2em">A Claude helper's tab for Solstice Rush. Nothing is loaded here. If no work is running, this tab can be closed.</body>
```
