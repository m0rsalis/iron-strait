#!/bin/bash
# Looks after the names and pictures of players. Run it on your own computer:
#   deploy/players.sh root@203.0.113.5                    what has been reported
#   deploy/players.sh root@203.0.113.5 numbers            how many play, and how much
#   deploy/players.sh root@203.0.113.5 owner <name>       this player finds those numbers in the menu of the game; once more takes them away
#   deploy/players.sh root@203.0.113.5 picture <name>     shows the picture
#   deploy/players.sh root@203.0.113.5 fine <name>        nothing wrong with it: others see it again, and reports do not hide it any more
#   deploy/players.sh root@203.0.113.5 remove <name>      takes the picture away; the player may choose another one
#   deploy/players.sh root@203.0.113.5 block <name>       takes it away, and there will be no other
#   deploy/players.sh root@203.0.113.5 rename <name>      gives the player a neutral name
set -euo pipefail
[ $# -ge 1 ] || { sed -n '2,11s/^# \{0,1\}//p' "$0"; exit 1; }
target=$1; shift
[[ $target =~ ^[A-Za-z0-9_][A-Za-z0-9_.@:-]*$ ]] || { echo "This is not an ssh address: $target"; exit 1; }
[ $# -gt 0 ] || set -- reports
run=$(printf ' %q' "$@")
ask() { ssh -n "$target" "cd / && runuser -u ironstrait-accounts -- node /srv/iron-strait/accounts/accounts/owner.mjs /var/lib/iron-strait/accounts.sqlite$run"; }
if [ "$1" != picture ]; then ask; exit; fi
dir=$(mktemp -d); file=$dir/picture.png
ask > "$file" || { rm -r "$dir"; exit 1; }
echo "$file"
if command -v open >/dev/null; then open "$file"; elif command -v xdg-open >/dev/null; then xdg-open "$file"; fi
