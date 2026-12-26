#!/bin/bash
# Lets GitHub deploy to the server, once. Run it on your own computer, after deploy/setup.sh:
#   deploy/github.sh root@203.0.113.5
# It makes a new key that only GitHub has, lets it into the server as the user "iron-strait-deploy", and creates the environment "production" in the
# repository with the key and the address. Only main and version tags may use it. Running it again replaces the key.
set -euo pipefail
[ $# = 1 ] || { echo "usage: deploy/github.sh root@<server>"; exit 1; }
target=$1 host=${1#*@}
[[ $target =~ ^[A-Za-z0-9_]+@[A-Za-z0-9][A-Za-z0-9.-]*$ ]] || { echo "This is not user@server: $target"; exit 1; }
cd "$(dirname "$0")"
repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
[ "$(gh repo view "$repo" --json viewerPermission --jq .viewerPermission)" = ADMIN ] || { echo "You are not an administrator of $repo. Is gh signed in to the right account? See: gh auth status"; exit 1; }
domain=$(ssh -o BatchMode=yes "$target" 'id iron-strait-deploy >/dev/null && cat /srv/iron-strait/domain') || { echo "Run deploy/setup.sh first."; exit 1; }
echo "$repo will deploy to $domain on $host"

work=$(mktemp -d "${TMPDIR:-/tmp}/iron-strait.XXXXXX")
trap 'rm -rf "$work"' EXIT
ssh-keygen -q -t ed25519 -N '' -C iron-strait-github -f "$work/key"
# "restrict": no terminal, no tunnels
printf 'restrict %s\n' "$(cat "$work/key.pub")" | ssh "$target" 'set -e; u=iron-strait-deploy; d=$(getent passwd $u | cut -d: -f6)/.ssh; install -d -m 700 -o $u -g $u "$d"; cat >"$d/new"; chown $u:$u "$d/new"; chmod 600 "$d/new"; mv "$d/new" "$d/authorized_keys"'
# read over the connection that is already trusted
hostkey=$(ssh "$target" "cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub")
[[ $hostkey == "ssh-ed25519 "* ]] || { echo "The server has no ed25519 key."; exit 1; }
echo "$host $hostkey" >"$work/known"
ssh -i "$work/key" -o IdentitiesOnly=yes -o BatchMode=yes -o UserKnownHostsFile="$work/known" -o StrictHostKeyChecking=yes "iron-strait-deploy@$host" 'test -w /srv/iron-strait/releases && sudo -n -l /usr/local/sbin/iron-strait-activate >/dev/null' || { echo "The new key does not work."; exit 1; }

gh api -X PUT "repos/$repo/environments/production" --input - >/dev/null <<<'{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}'
have=$(gh api "repos/$repo/environments/production/deployment-branch-policies" --jq '.branch_policies[].name')
grep -qxF main <<<"$have" || gh api -X POST "repos/$repo/environments/production/deployment-branch-policies" -f name=main -f type=branch >/dev/null
grep -qxF 'v*' <<<"$have" || gh api -X POST "repos/$repo/environments/production/deployment-branch-policies" -f name='v*' -f type=tag >/dev/null
gh variable set DEPLOY_HOST --repo "$repo" --env production --body "$host"
gh variable set DEPLOY_HOST_KEY --repo "$repo" --env production --body "$hostkey"
gh variable set SITE --repo "$repo" --env production --body "$domain"
gh secret set DEPLOY_KEY --repo "$repo" --env production <"$work/key"
echo "Done. Every merge to main now goes to https://$domain/"
