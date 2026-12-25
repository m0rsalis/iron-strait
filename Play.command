#!/bin/zsh -l
# Double-click to play. Builds the game the first time and after the source has changed.
cd "${0:A:h}" || exit 1
command -v node >/dev/null || { echo "This game needs Node.js (https://nodejs.org)."; read -k1 "?Press any key to close."; exit 1; }
if [[ ! -f dist/index.html || -n "$(find src public index.html vite.config.js -newer dist/index.html -type f -print -quit)" ]]; then
  [[ -d node_modules ]] || npm install || exit 1
  npm run build || { read -k1 "?The build failed. Press any key to close."; exit 1; }
fi
exec node tools/serve.mjs "$@"
