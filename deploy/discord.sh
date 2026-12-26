#!/bin/bash
# Switches the accounts on: puts the number and the secret of your application at Discord on the server. Run it on your own computer, again to replace them:
#   deploy/discord.sh root@203.0.113.5
# It asks for both. The secret goes from here to the server and nowhere else; only root and the account service can read it there.
set -euo pipefail
[ $# = 1 ] || { echo "usage: deploy/discord.sh root@<server>"; exit 1; }
target=$1
[[ $target =~ ^[A-Za-z0-9_][A-Za-z0-9_.@:-]*$ ]] || { echo "This is not an ssh address: $target"; exit 1; }
domain=$(ssh -n -o BatchMode=yes "$target" "cat /srv/iron-strait/domain && test -x /usr/local/sbin/iron-strait-discord") || { echo "The server does not know accounts yet. Run deploy/setup.sh first."; exit 1; }
echo "At https://discord.com/developers/applications open your application, page OAuth2, and add this redirect:"
echo "  https://$domain/account/back"
read -r -p "Client ID: " id
read -r -s -p "Client Secret (does not show): " secret
echo
[[ $id =~ ^[0-9]{5,25}$ ]] || { echo "The Client ID is a long number."; exit 1; }
[[ $secret =~ ^[A-Za-z0-9_-]{10,100}$ ]] || { echo "This does not look like a Client Secret."; exit 1; }
# through a pipe, so that neither shows up in a list of processes
printf '%s\n%s\n' "$id" "$secret" | ssh "$target" /usr/local/sbin/iron-strait-discord
