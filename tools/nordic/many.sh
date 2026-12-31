#!/bin/zsh
# many.sh "<query>" ...: scenes side by side, three at a time, each tried twice
cd /private/tmp/claude-502/s/526370027708/scratchpad/pic; lsof -ti tcp:5299 -sTCP:LISTEN >/dev/null || { echo 'receiver is not running'; exit 1; }
one() { for t in 1 2 3; do o=$(zsh film.sh "$1"); echo "$o" | grep '"out"' | grep -qv 'Error' && break; sleep 1; done; echo "$o" | cut -c1-420; }
n=0; for q in "$@"; do one "$q" & n=$((n+1)); (( n % 3 == 0 )) && wait; sleep .2; done; wait
