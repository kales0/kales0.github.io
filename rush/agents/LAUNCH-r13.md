# LAUNCH ROUND 13 (prepared 13 December ~13:45 UTC; waiting for the owner to reopen Chrome with the Claude extension signed in)
The owner chose "Wait for Chrome". When he says Chrome is open:
0. `mcp__claude-in-chrome__tabs_context_mcp { createIfEmpty: true }` → the coordinator's tab is the group's FIRST tab: NEVER CLOSE IT
   (closing the first tab dissolves the group). Check `http://localhost/kales0.github.io/rush/index.html?...&pump=1` loads (XAMPP up).
1. `touch /tmp/courier.stamp`; start the COURIER (sonnet, background): loop `/tmp/courier-wait.sh 280` → `device_commit_files`
   force for each w-*.html listed → `mv /tmp/courier.next /tmp/courier.stamp` (prompt as in round 12, JOB 2 only).
2. EIGHT REVIEWERS (opus, background), one a circuit: "Your whole brief is /home/claude/briefs/gpu-review.txt … YOUR CIRCUIT: <name>
   (id `<id>`) … output /home/claude/issues/<id>-gpu2.md". Solstice: nightfall as it comes AND `&tod=noon`.
3. EIGHT FIXERS (opus, background): "Your whole brief is /home/claude/briefs/r13-<id>.txt … copy /home/claude/w-<id>".
   Lists: issues/<id>-r13.md now, issues/<id>-gpu2.md when the reviewer has written it.
4. TWO SHARED: briefs/r13-main.txt (copy w-main: TrackMesh, RoadDetail, RoadPaint, Extras) and briefs/r13-fx.txt (copy w-fx:
   SceneryBase, Terrain, Interceptor, Plume, Particles).
5. Helpers run out of room after ~200 tool calls: start a successor in the same copy ("read PROGRESS.md first").
6. MERGE: `python3 /tmp/merge.py list` then `apply` (baseline /mnt/user-data/outputs/pc/tree = main as published 4567);
   build; look on the card (errs on all eight, night roads, counts, time); cloud `check quick` + lap-test boost ×8 under
   `flock /tmp/cloud.lock`; ONE publish over `1797159666-4567`; index.html + changed source + notes to the PC folder.
If /tmp was lost: merge.py and courier-wait.sh are also kept in /home/claude/briefs/.


## Tabs (the owner's question after round 13: 28 tabs were left open)
Round 13's briefs said "never close a tab" (an overcorrection: the group had dissolved twice when its FIRST tab was closed), so
every helper and successor left one behind. THE RULE NOW (it is in gpu-fix.txt and gpu-review.txt):
1. The coordinator opens ONE anchor tab first (the group's first tab) and never closes it while helpers run.
2. Every helper makes its own tab and CLOSES IT as its last browser call. No pool.
   It writes `TAB: <id>` at the top of its PROGRESS.md; a successor reuses that tab if it is still open (no second tab for the
   same job after an interruption).
3. At the end of a batch the coordinator calls `tabs_context_mcp` and closes every tab titled "helper tab: can be closed"
   (left by helpers that died before their cleanup), keeping the anchor.


## Where helper builds live (from round 14 on)
Helper builds are throwaway (3 MB each): they go to `agents/builds/w-<name>.html` on the PC (git-ignored), served as
http://localhost/kales0.github.io/rush/agents/builds/w-<name>.html . The resting page is `agents/builds/idle.html` (in the same ignored folder as the builds; if it is missing, the coordinator writes it
again: its source is quoted in agents/README.md). Only `index.html` (the deliverable) lives in the root. gpu-fix.txt and gpu-review.txt already use
these paths; the older r13-*.txt briefs still show the root paths they were run with.
