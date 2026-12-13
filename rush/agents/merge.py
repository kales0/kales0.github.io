#!/usr/bin/env python3
# what each helper copy changed against the baseline (the tree as it was when the copies were made), overlaps, and (apply) the merge into main
import os, sys, filecmp, shutil
BASE='/mnt/user-data/outputs/pc/tree/src'; MAIN='/home/claude/solstice-rush/src'
copies=sys.argv[2:] if len(sys.argv)>2 else 'solstice deeps cinder frostbite rapids wake starfall dreadnought main fx shows'.split()
apply=len(sys.argv)>1 and sys.argv[1]=='apply'
SKIP={'game/Remote.js'}
changed={}
for c in copies:
    root=f'/home/claude/w-{c}/src'
    for d,_,names in os.walk(root):
        for n in names:
            p=os.path.join(d,n); rel=os.path.relpath(p,root)
            if rel in SKIP: continue
            b=os.path.join(BASE,rel)
            if not os.path.exists(b) or not filecmp.cmp(p,b,shallow=False):
                changed.setdefault(rel,[]).append(c)
bad=False
for rel,cs in sorted(changed.items()):
    m=os.path.join(MAIN,rel)
    # a file two copies changed: fine if all of them are identical
    srcs=[f'/home/claude/w-{c}/src/{rel}' for c in cs]
    same=all(filecmp.cmp(srcs[0],s,shallow=False) for s in srcs[1:])
    inmain=os.path.exists(m) and filecmp.cmp(srcs[-1],m,shallow=False)
    flag='' if same else '  <-- CONFLICT'
    if not same: bad=True
    print(f"{rel}: {','.join(cs)}{' (already in main)' if inmain else ''}{flag}")
    if apply and same and not inmain:
        os.makedirs(os.path.dirname(m),exist_ok=True); shutil.copy2(srcs[0],m)
print('CONFLICTS' if bad else 'clean', 'APPLIED' if apply else '')
