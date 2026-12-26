#!/bin/bash
# Sends an assembled release to the server and puts it into use. Used by deploy.sh and by GitHub.
#   deploy/upload.sh <user@server> <folder from assemble.sh> <commit> [now]
# With "now" running matches on older releases are ended; otherwise they go on until they are over.
set -euo pipefail
[ $# = 3 ] || [ "${4:-}" = now ] || { echo "usage: deploy/upload.sh <user@server> <folder> <commit> [now]"; exit 1; }
target=$1 out=$2 commit=$3 now=${4:-}
[[ $target =~ ^[A-Za-z0-9_][A-Za-z0-9_.@:-]*$ ]] || { echo "This is not an ssh address: $target"; exit 1; }
[[ $commit =~ ^[0-9a-f]{7,40}$ ]] || { echo "This is not a commit: $commit"; exit 1; }
release=$(date -u +%Y%m%d-%H%M%S)-${commit:0:10}
echo "Uploading $release"
# files the running release already has are linked, not sent
link=(); if ssh "$target" test -e /srv/iron-strait/current; then link=(--link-dest=/srv/iron-strait/current/); fi
rsync -rlpt ${link[@]+"${link[@]}"} "$out/" "$target:/srv/iron-strait/releases/$release/"
ssh "$target" "sudo /usr/local/sbin/iron-strait-activate $release $now"
