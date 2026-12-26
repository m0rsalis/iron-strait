#!/bin/bash
# The server's side of deploy/upload.sh, installed as /usr/local/sbin/iron-strait-activate by box.sh: runs as root and puts an uploaded release into use, or goes back to the one before if it does not answer.
set -euo pipefail
new=${1:?release}
cd /srv/iron-strait
[[ $new =~ ^[0-9]{8}-[0-9]{6}-[0-9a-f]+$ && -d releases/$new ]] || { echo "There is no release $new."; exit 1; }
domain=$(cat domain)
old=$(readlink current || true)
use() { ln -sfn "$1" current.new && mv -T current.new current; }
answers() { for _ in $(seq 40); do curl -fs -o /dev/null -H "Host: $domain" http://127.0.0.1:5190/ && return 0; sleep .25; done; return 1; }

# Running matches live in the server's memory. When only graphics or sound have changed, it is left alone and they go on.
same=yes
for p in server src tools package.json; do [ -n "$old" ] && diff -rq "$old/$p" "releases/$new/$p" >/dev/null 2>&1 || same=no; done
use "releases/$new"
if [ $same = yes ] && systemctl is-active -q iron-strait; then
  echo "The rules and the server are unchanged: running matches go on."
else
  systemctl restart iron-strait
  echo "The match server was restarted."
fi
if ! answers; then
  echo "The new release does not answer:"
  journalctl -u iron-strait -n 15 --no-pager || true
  if [ -n "$old" ]; then use "$old"; systemctl restart iron-strait; answers && echo "Went back to $old."; else rm current; systemctl stop iron-strait; fi
  exit 1
fi
if curl -fs -m 15 -o /dev/null --resolve "$domain:443:127.0.0.1" "https://$domain/"; then
  echo "Live at https://$domain/"
else
  echo "The game runs, but https://$domain/ does not answer yet. Does the name point to this server? See: journalctl -u caddy"
fi
# the last three stay, and always the one in use
now=$(basename "$(readlink current)")
find releases -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | grep -E '^[0-9]{8}-[0-9]{6}-[0-9a-f]+$' | sort -r | tail -n +4 | while read -r r; do [ "$r" = "$now" ] || rm -rf "releases/$r"; done
