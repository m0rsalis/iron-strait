#!/bin/bash
# The server's side of deploy/setup.sh: runs as root on Debian 13, may be run again at any time.
# The server may be shared with other projects: everything here is either named after this game or only added to.
#   box.sh play.example.com        (the other files of this folder lie next to it)
set -euo pipefail
domain=${1:?domain}
here=$(cd "$(dirname "$0")" && pwd)
export DEBIAN_FRONTEND=noninteractive
. /etc/os-release
[ "$ID ${VERSION_ID:-}" = "debian 13" ] || { echo "This needs Debian 13, not $PRETTY_NAME."; exit 1; }
[ "$(id -u)" = 0 ] || { echo "This needs root."; exit 1; }
# this sets up more than a release from before the referee knows; it has to be replaced first, while everything is still as it was
now=$(basename "$(readlink /srv/iron-strait/current || true)")
if [ -n "$now" ] && [ ! -e "/srv/iron-strait/releases/$now/accounts/referee.mjs" ]; then
  echo "The release on this server, $now, does not know everything this needs yet. Deploy a newer one, then run this again. Nothing has changed."
  exit 1
fi

echo "== packages"
apt-get update -q >/dev/null
apt-get upgrade -y -q >/dev/null
apt-get install -y -q --no-install-recommends nodejs node-sqlite3 caddy rsync sudo curl ca-certificates ufw unattended-upgrades >/dev/null
echo unattended-upgrades unattended-upgrades/enable_auto_updates boolean true | debconf-set-selections
dpkg-reconfigure -f noninteractive unattended-upgrades
echo "node $(node -v), caddy $(caddy version | cut -d' ' -f1)"

echo "== firewall"
# the port ssh really listens on, so that this cannot lock anybody out
sshd -T | awk '$1 == "port" { print $2 }' | while read -r p; do ufw allow "$p/tcp" >/dev/null; done
for p in 80/tcp 443/tcp 443/udp; do ufw allow "$p" >/dev/null; done
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw --force enable >/dev/null
ufw status | sed -n '1,12p'

echo "== ssh by key only"
# setup.sh has come in by key, so a key works. sshd takes the first value it reads, hence the 00
cat >/etc/ssh/sshd_config.d/00-iron-strait.conf <<'S'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
S
sshd -t
systemctl reload ssh

echo "== game"
id ironstrait >/dev/null 2>&1 || useradd --system --home-dir /srv/iron-strait --no-create-home --shell /usr/sbin/nologin ironstrait
# the account service has a user of its own: the match servers cannot read its database
id ironstrait-accounts >/dev/null 2>&1 || useradd --system --gid ironstrait --home-dir /var/lib/iron-strait --no-create-home --shell /usr/sbin/nologin ironstrait-accounts
# and one for the referee, who looks into what strangers send
id ironstrait-referee >/dev/null 2>&1 || useradd --system --gid ironstrait --home-dir /nonexistent --no-create-home --shell /usr/sbin/nologin ironstrait-referee
# GitHub comes in as this user, with a key that deploy/github.sh puts in place. It may add releases of this game and put one into use,
# nothing more. Every project has a user of its own, so that none can touch another
u=iron-strait-deploy
id $u >/dev/null 2>&1 || useradd --create-home --shell /bin/bash $u
passwd -l $u >/dev/null
install -d -m 755 /srv/iron-strait
install -d -m 755 -o $u -g $u /srv/iron-strait/releases
install -m 755 "$here/activate.sh" /usr/local/sbin/iron-strait-activate
install -m 700 "$here/discord.sh" /usr/local/sbin/iron-strait-discord
echo "$u ALL=(root) NOPASSWD: /usr/local/sbin/iron-strait-activate" >/etc/sudoers.d/iron-strait
chmod 440 /etc/sudoers.d/iron-strait
visudo -cqf /etc/sudoers.d/iron-strait
echo "$domain" >/srv/iron-strait/domain
unit=/etc/systemd/system/iron-strait@.service
was=$(cat "$unit" 2>/dev/null || true)
sed "s/@DOMAIN@/$domain/g" "$here/iron-strait@.service" >"$unit"
for f in iron-strait-accounts.service iron-strait-referee.service iron-strait-backup.service iron-strait-backup.timer; do sed "s/@DOMAIN@/$domain/g" "$here/$f" >"/etc/systemd/system/$f"; done
systemctl daemon-reload
if [ -n "$now" ]; then ln -sfn "releases/$now" /srv/iron-strait/accounts.new && mv -T /srv/iron-strait/accounts.new /srv/iron-strait/accounts; fi
systemctl enable -q iron-strait-accounts iron-strait-referee
systemctl enable -q --now iron-strait-backup.timer
# does nothing until deploy/discord.sh has been run
systemctl restart iron-strait-accounts iron-strait-referee
serving=$(basename "$(readlink /srv/iron-strait/play.sock || true)" .sock)
if [ -z "$serving" ]; then
  [ -z "$now" ] || /usr/local/sbin/iron-strait-activate "$now"
elif [ "$was" != "$(cat "$unit")" ]; then
  echo "The settings of the match server have changed: it is restarted."
  systemctl restart "iron-strait@$serving"
fi
# Other projects may live on this server too: each has its own file in /etc/caddy/sites, and this script touches only its own
install -d -m 755 /etc/caddy/sites
site=/etc/caddy/sites/iron-strait.caddy main=/etc/caddy/Caddyfile
keep=$(mktemp -d)
cp "$main" "$keep/main"
[ ! -e "$site" ] || cp "$site" "$keep/site"
if ! grep -qE '^import sites/\*\.caddy$' "$main"; then
  # the file that comes with Caddy, or this script's own from before it knew of other projects, goes; anything else stays
  if grep -qE '^# (The Caddyfile is an easy way|Written by deploy/setup\.sh)' "$main"; then : >"$main"; fi
  printf '%s\n' '# One file for each project' 'import sites/*.caddy' >>"$main"
fi
sed "s/@DOMAIN@/$domain/g" "$here/Caddyfile" >"$site"
changed=yes
if [ -e "$keep/site" ] && cmp -s "$site" "$keep/site" && cmp -s "$main" "$keep/main"; then changed=no; fi
if ! caddy validate --adapter caddyfile --config "$main" >"$keep/log" 2>&1; then
  cat "$keep/log"
  cp "$keep/main" "$main"
  if [ -e "$keep/site" ]; then cp "$keep/site" "$site"; else rm "$site"; fi
  echo "Caddy does not accept this; everything about it is as before."
  exit 1
fi
rm -r "$keep"
systemctl enable --now caddy >/dev/null 2>&1
# this cuts every connection for a moment; the game finds its way back by itself
[ $changed = no ] || systemctl reload caddy
# the match server from before releases ran side by side
if systemctl cat iron-strait.service >/dev/null 2>&1; then
  systemctl disable -q --now iron-strait.service || true
  mv /etc/systemd/system/iron-strait.service /etc/systemd/system/iron-strait.service.old
  systemctl daemon-reload
fi
echo "The server is ready."
