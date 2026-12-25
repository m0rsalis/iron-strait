#!/bin/zsh
# Difficulty ladder. usage: ladder.sh "2 1" "3 2" ...   runs both sides, all maps, 2 seeds, 6 processes at a time.
cd "$(dirname "$0")/.."
for s in ${=SEEDS:-1 2}; do for m in ${=MAPS:-0 1 2 3 5}; do for p in "$@"; do a=${p% *}; b=${p#* }; echo "$m $a $b $s ${MINS:-30}"; echo "$m $b $a $s ${MINS:-30}"; done; done; done | Q=1 xargs -P ${JOBS:-6} -L 1 node test/match.mjs | tee ${OUT:-/tmp/iron-ladder.txt} | python3 -c "
import re,json,collections,sys
W=collections.defaultdict(lambda:[0,0,0]);ms=[];mn=[]
for l in sys.stdin:
    m=re.match(r'map(\d) L(\d) v L(\d) seed(\d) (.*)',l)
    if not m: print(l.strip()[:200]); continue
    a,b=int(m[2]),int(m[3]); j=json.loads(m[5]); hi=0 if a>b else 1
    W[(max(a,b),min(a,b))][2 if j['winner']<0 else 0 if j['winner']==hi else 1]+=1; ms.append(j['avgMs']); mn.append(j['min'])
print({f'L{k[0]}>L{k[1]}':v for k,v in W.items()},'(higher wins, lower wins, undecided)','minutes min/med/max',min(mn),sorted(mn)[len(mn)//2],max(mn),'avg ms/tick',max(ms))"
