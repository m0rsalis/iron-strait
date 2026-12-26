#!/bin/bash
# Prepares a Debian 13 server, once. Run it on your own computer:
#   deploy/setup.sh root@203.0.113.5 play.example.com
# It installs Node.js and Caddy, lets in only ssh and the web, turns off ssh passwords and sets up the services. Running it again is safe;
# the match server is only restarted if its settings have changed. Other projects on the same server are left alone.
set -euo pipefail
[ $# = 2 ] || { echo "usage: deploy/setup.sh root@<server> <domain>"; exit 1; }
target=$1 domain=$2
[[ $target =~ ^[A-Za-z0-9_][A-Za-z0-9_.@:-]*$ ]] || { echo "This is not an ssh address: $target"; exit 1; }
[[ $domain =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ ]] || { echo "Give the bare name in small letters, such as play.example.com"; exit 1; }
here=$(cd "$(dirname "$0")" && pwd)
ssh -o BatchMode=yes "$target" true || { echo "Your ssh key does not open $target yet. Run once: ssh-copy-id -i ~/.ssh/id_ed25519.pub $target"; exit 1; }
tmp=$(ssh "$target" mktemp -d /tmp/iron-strait.XXXXXX)
[[ $tmp == /tmp/iron-strait.* ]] || { echo "The server gave no folder to work in."; exit 1; }
COPYFILE_DISABLE=1 tar --no-xattrs -C "$here/server" -cf - box.sh activate.sh discord.sh Caddyfile iron-strait@.service iron-strait-accounts.service iron-strait-referee.service iron-strait-backup.service iron-strait-backup.timer | ssh "$target" "tar -C $tmp -xf -"
code=0
ssh "$target" "bash $tmp/box.sh $domain" || code=$?
ssh -o BatchMode=yes "$target" "rm -r $tmp" || { echo "ssh by key no longer works. Keep any open session and look at /etc/ssh/sshd_config.d"; exit 1; }
[ $code = 0 ] || exit $code
echo "Next: point $domain at the server, then run deploy/github.sh $target so that GitHub can deploy"
echo "For accounts run deploy/discord.sh $target; without it everybody plays as a guest"
