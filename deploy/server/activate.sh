#!/bin/bash
# The server's side of deploy/upload.sh, installed as /usr/local/sbin/iron-strait-activate by box.sh: runs as root and puts an uploaded release into use.
#   iron-strait-activate <release> [now]
# Every release has a match server of its own, iron-strait@<release>. The new one starts next to the old one and gets all new games; the old one
# lets its matches end, for three hours at most, and then stops by itself. With "now" older ones are stopped at once, which ends their matches.
#   current      the release whose pages visitors get
#   accounts     the release whose account service runs; there is one for all versions, and it restarts only when it has changed itself
#   play.sock    the match server for new games. An older one is reached under /play/<release>, its pages under /r/<release>/
set -euo pipefail
new=${1:?release} now=${2:-}
[ -z "$now" ] || [ "$now" = now ] || { echo "usage: iron-strait-activate <release> [now]"; exit 1; }
cd /srv/iron-strait
name='^[0-9]{8}-[0-9]{6}-[0-9a-f]+$'
[[ $new =~ $name && -d releases/$new ]] || { echo "There is no release $new."; exit 1; }
grep -q -e --socket "releases/$new/tools/serve.mjs" || { echo "Release $new is too old: its match server cannot run next to another one."; exit 1; }
# one at a time
exec 9>/run/iron-strait-activate.lock
flock 9
domain=$(cat domain)
old=$(basename "$(readlink play.sock || true)" .sock)
use() { ln -sfn "$1" "$2.new" && mv -T "$2.new" "$2"; }
answers() { for _ in $(seq 40); do curl -fs -m 2 -o /dev/null --unix-socket "/run/iron-strait/$1.sock" "http://$domain/" && return 0; sleep .25; done; return 1; }
running() { systemctl list-units --plain --no-legend --state=active,activating,reloading 'iron-strait@*' | awk '{ print $1 }' | sed -E 's/^iron-strait@(.*)\.service$/\1/' | grep -E "$name" | sort -r || true; }

# Plays single-player matches again; goes with the account service. The game does not need it, so trouble here is only told
referee() {
  systemctl is-enabled -q iron-strait-referee 2>/dev/null || return 0
  systemctl restart iron-strait-referee || echo "The referee does not start. See: journalctl -u iron-strait-referee"
}

# Puts the account service of the new release into use. If it does not answer, the one before comes back
accounts() {
  [ -d "releases/$new/accounts" ] || return 0
  local was moved=no p
  was=$(basename "$(readlink accounts || true)")
  for p in accounts server/visitor.mjs server/watch.mjs server/simver.mjs; do [ -n "$was" ] && diff -rq "releases/$was/$p" "releases/$new/$p" >/dev/null 2>&1 || moved=yes; done
  use "releases/$new" accounts
  [ $moved = yes ] && [ -e /etc/iron-strait/discord ] && systemctl is-enabled -q iron-strait-accounts 2>/dev/null || return 0
  systemctl restart iron-strait-accounts || true
  for _ in $(seq 40); do curl -fs -m 2 -o /dev/null --unix-socket /run/iron-strait-accounts/web.sock "http://$domain/account/me" && { referee; echo "The account service has been updated."; return 0; }; sleep .25; done
  echo "The new account service does not answer:"
  journalctl -u iron-strait-accounts -n 15 --no-pager || true
  if [ -n "$was" ]; then use "releases/$was" accounts; systemctl restart iron-strait-accounts || true; referee; fi
  return 1
}

# When neither the rules nor the server have changed, the match server that runs is as good as a new one
same=yes
for p in server src tools package.json; do [ -n "$old" ] && diff -rq "releases/$old/$p" "releases/$new/$p" >/dev/null 2>&1 || same=no; done
if [ $same = yes ] && systemctl is-active -q "iron-strait@$old" && answers "$old"; then
  accounts || { echo "Nothing has changed for the players."; exit 1; }
  use "releases/$new" current
  echo "The rules and the server are unchanged: the match server stays."
else
  rm -f "/run/iron-strait/${new:?}.old"
  systemctl start "iron-strait@$new" || true
  if ! answers "$new"; then
    echo "The new release does not answer:"
    journalctl -u "iron-strait@$new" -n 15 --no-pager || true
    systemctl stop "iron-strait@$new" || true
    [ -z "$old" ] || echo "Nothing has changed for the players: $old goes on."
    exit 1
  fi
  accounts || { systemctl stop "iron-strait@$new" || true; echo "Nothing has changed for the players."; exit 1; }
  use "/run/iron-strait/$new.sock" play.sock
  use "releases/$new" current
  systemctl enable -q "iron-strait@$new"
  echo "New games run on $new."
fi
serving=$(basename "$(readlink play.sock)" .sock)

# older ones let their matches end; the mark keeps one that crashes from starting again
n=0
for r in $(running); do
  [ "$r" != "$serving" ] || continue
  systemctl disable -q "iron-strait@$r"
  touch "/run/iron-strait/$r.old"
  n=$((n + 1))
  if [ -n "$now" ] || [ $n -gt 3 ]; then systemctl stop "iron-strait@$r"; echo "$r was stopped."; continue; fi
  systemctl kill -s USR2 --kill-whom=main "iron-strait@$r" 2>/dev/null || true
done
sleep 1
for r in $(running); do [ "$r" = "$serving" ] || echo "$r goes on until its matches are over."; done

if curl -fs -m 15 -o /dev/null --resolve "$domain:443:127.0.0.1" "https://$domain/"; then
  echo "Live at https://$domain/"
else
  echo "The game runs, but https://$domain/ does not answer yet. Does the name point to this server? See: journalctl -u caddy"
fi

# the last three stay whole, and always those in use. Of the forty before them only the rules stay: a page can be open for days, and the referee plays its matches again by the rules it had
keep=$(basename "$(readlink current)"; basename "$(readlink accounts || true)"; echo "$serving"; running)
find releases -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | grep -E "$name" | sort -r | tail -n +4 | { n=0; while read -r r; do
  grep -qxF "$r" <<<"$keep" && continue
  n=$((n + 1)); d="/srv/iron-strait/releases/${r:?}"
  if ((n > 40)) || [ ! -d "$d/src/sim" ]; then rm -rf "$d"; continue; fi
  find "$d" -mindepth 1 -maxdepth 1 ! -name src ! -name package.json -exec rm -rf {} +
  find "$d/src" -mindepth 1 -maxdepth 1 ! -name sim -exec rm -rf {} +
done; }
