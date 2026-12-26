#!/bin/bash
# Fetches the daily copies of the accounts to this computer, so that they do not live on the server alone:
#   deploy/backup.sh root@203.0.113.5 [folder; without it ~/Backups/iron-strait]
# Copies older than 30 days go, as the privacy page promises, but the newest seven always stay.
set -euo pipefail
[ $# = 1 ] || [ $# = 2 ] || { echo "usage: deploy/backup.sh root@<server> [folder]"; exit 1; }
target=$1 dir=${2:-$HOME/Backups/iron-strait}
[[ $target =~ ^[A-Za-z0-9_][A-Za-z0-9_.@:-]*$ ]] || { echo "This is not an ssh address: $target"; exit 1; }
umask 077
mkdir -p "$dir"
rsync -rt --include='accounts-*.sqlite' --exclude='*' "$target:/var/lib/iron-strait/backup/" "$dir/"
last=$(find "$dir" -maxdepth 1 -name 'accounts-????-??-??.sqlite' | sort | tail -n 1)
[ -n "$last" ] || { echo "There is no copy on the server yet."; exit 1; }
find "$dir" -maxdepth 1 -name 'accounts-????-??-??.sqlite' | sort -r | tail -n +8 | while read -r f; do
  if [ -n "$(find "$f" -mtime +30)" ]; then rm -f "${f:?}"; fi
done
echo "The newest copy is $last"
[ -z "$(find "$last" -mtime +2)" ] || { echo "It is more than two days old: look at journalctl -u iron-strait-backup on the server."; exit 1; }
