#!/bin/bash
# Puts together what goes to the server, from a folder in which the game is built. Used by deploy.sh and by GitHub.
#   deploy/assemble.sh <folder with the source and dist/> <new folder> <version> <commit> [<file for this version's release notes>]
# The history of the repository, with its tags, must be in the source folder or be named in HISTORY: see notes.mjs.
set -euo pipefail
[ $# = 4 ] || [ $# = 5 ] || { echo "usage: deploy/assemble.sh <source> <out> <version> <commit> [<notes>]"; exit 1; }
src=$1 out=$2 version=$3 commit=$4
here=$(cd "$(dirname "$0")" && pwd)
[ -f "$src/dist/index.html" ] || { echo "The game is not built in $src."; exit 1; }
[ ! -e "$out" ] || { echo "$out exists already."; exit 1; }
mkdir -p "$out/src" "$out/tools"
cp -R "$src/dist" "$src/server" "$src/accounts" "$src/package.json" "$out/"
cp -R "$src/src/sim" "$out/src/"
cp "$src/tools/serve.mjs" "$out/tools/"
# the game and the server must have the same rules, or nobody can join
v=$(cd "$out" && node --input-type=module -e "import { simver } from './server/simver.mjs'; console.log(simver());")
grep -rqF -- "$v" "$out/dist/assets" || { echo "The built game does not carry the version of the rules, $v."; exit 1; }
# https://<server>/version.json says what is running
V=$version C=$commit node -e "console.log(JSON.stringify({ version: process.env.V, commit: process.env.C }))" >"$out/dist/version.json"
node "$here/notes.mjs" "$src" "$version" "$commit" "$out/dist/notes.json" ${5:+"$5"}
node "$here/pack.mjs" "$out"
