#!/bin/zsh
# film.sh "<query>": one scene of mot.js in the muted Safari engine, against this session's own server
cd /private/tmp/claude-502/s/526370027708/scratchpad/pic; lsof -ti tcp:5299 >/dev/null || { nohup node tools/recv.mjs >/dev/null 2>&1 & sleep .7; }
cat tools/mute.js tools/mot.js > tools/.run$$.js; ./wk "http://localhost:5298/?q=high&${NQ-nordic&}$1" tools/.run$$.js ${2:-1512} ${3:-860} early | cut -c1-1500; rm -f tools/.run$$.js
