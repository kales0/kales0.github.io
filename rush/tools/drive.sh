#!/bin/bash
# usage: tools/drive.sh <track> <quality> s1 s2 …   → in-car screenshots at those arc lengths (metres), montage in dist/m.png
track=$1; q=$2; shift 2
S=""; i=1; files=""
for v in "$@"; do js="window.__game.debugTeleport($v, 85)"; [ -n "$S" ] && S="$S;;"; S="${S}dist/d$i.png::$js"; files="$files dist/d$i.png"; i=$((i+1)); done
SHOTS="$S" timeout 290 node tools/shot.mjs "track=$track&q=$q&sky=512x40&nodr&autostart=race&auto=1${EXTRA}" x ${WAIT:-900} 1100 620 2>&1 | grep -v "Canvas2D\|KHR_parallel" | tail -8
python3 tools/montage.py dist/m.png $files
