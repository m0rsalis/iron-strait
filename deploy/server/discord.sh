#!/bin/bash
# The server's side of deploy/discord.sh, installed as /usr/local/sbin/iron-strait-discord by box.sh: reads the Client ID and the Client Secret, a line
# each, asks Discord whether they are right and starts the account service with them.
set -euo pipefail
umask 077
read -r id
read -r secret
code=$(printf "user = \"%s:%s\"\n" "$id" "$secret" | curl -sS -m 15 -o /dev/null -w "%{http_code}" -K - -A "DiscordBot (https://$(cat /srv/iron-strait/domain), 1)" -d grant_type=client_credentials -d scope=identify "${DISCORD_URL:-https://discord.com}/api/v10/oauth2/token" || true)
case $code in
  200) ;;
  400|401) echo "Discord does not accept this ID and secret. Nothing has changed."; exit 1 ;;
  *) echo "Discord could not be asked whether they are right (answer: $code). They are used as they are." ;;
esac
install -d -m 700 /etc/iron-strait
printf "%s\n%s\n" "$id" "$secret" >/etc/iron-strait/discord.new
mv /etc/iron-strait/discord.new /etc/iron-strait/discord
systemctl restart iron-strait-accounts
for _ in $(seq 20); do
  if curl -fs -m 2 -o /dev/null --unix-socket /run/iron-strait-accounts/web.sock "http://$(cat /srv/iron-strait/domain)/account/me"; then echo "Players can sign in now."; exit 0; fi
  sleep .5
done
echo "The account service does not answer:"
journalctl -u iron-strait-accounts -n 15 --no-pager
exit 1
