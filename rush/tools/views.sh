#!/bin/bash
# usage: tools/views.sh <track> <quality> "x y z lx ly lz [fov]" ...   → dist/v1.png … and dist/m.png montage
track=$1; q=$2; shift 2
S=""; i=1; files=""
for v in "$@"; do set -- $v; js="window.__game._begin&&window.__game._begin();document.getElementById('ui').style.display='none';window.__cam={pos:[$1,$2,$3],look:[$4,$5,$6],fov:${7:-60}}"; [ -n "$S" ] && S="$S;;"; S="${S}dist/v$i.png::$js"; files="$files dist/v$i.png"; i=$((i+1)); done
SHOTS="$S" timeout 290 node tools/shot.mjs "track=$track&q=$q&sky=512x40&nodr" x 2200 1100 620 2>&1 | grep -v "Canvas2D\|KHR_parallel" | tail -8
python3 tools/montage.py dist/m.png $files
