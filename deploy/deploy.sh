#!/bin/bash
# Builds a commit and puts it on the server by hand; normally GitHub does this after every merge. Run it on your own computer:
#   deploy/deploy.sh root@203.0.113.5 [commit or branch; without it the current commit]
# Only what is committed goes out. A new release restarts the match server, which ends running matches, unless just graphics or sound changed.
set -euo pipefail
[ $# = 1 ] || [ $# = 2 ] || { echo "usage: deploy/deploy.sh root@<server> [commit]"; exit 1; }
target=$1 ref=${2:-HEAD}
[[ $target =~ ^[A-Za-z0-9_][A-Za-z0-9_.@:-]*$ ]] || { echo "This is not an ssh address: $target"; exit 1; }
here=$(cd "$(dirname "$0")" && pwd)
repo=$(git -C "$here" rev-parse --show-toplevel)
sha=$(git -C "$repo" rev-parse --verify --short=10 "$ref^{commit}")
git -C "$repo" show "$sha:tools/serve.mjs" 2>/dev/null | grep -q -e "--public" || { echo "Commit $sha does not have the server for the internet. Commit server/, tools/serve.mjs and deploy/ first."; exit 1; }
[ -z "$(git -C "$repo" status --porcelain)" ] || echo "Note: changes that are not committed stay behind. Deploying $sha: $(git -C "$repo" log -1 --format=%s "$sha")"

work=$(mktemp -d "${TMPDIR:-/tmp}/iron-strait.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir "$work/src"
git -C "$repo" archive "$sha" | tar -C "$work/src" -xf -
(cd "$work/src" && npm ci --no-audit --no-fund --loglevel=error && npm run build -- --logLevel warn)
"$here/assemble.sh" "$work/src" "$work/out" "by hand" "$(git -C "$repo" rev-parse "$sha")"
"$here/upload.sh" "$target" "$work/out" "$sha"
