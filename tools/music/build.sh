#!/bin/sh
# Render, measure and encode tracks one after another, removing each track's stems and amp cache as soon as it is encoded.
# sh build.sh <python> <dl dir> <work dir> <output dir> track...
PY=$1; D=$2; W=$3; P=$4; shift 4; H=$(cd "$(dirname "$0")" && pwd); export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1 TMPDIR=$W
for t in "$@"; do
  { nice -n 5 "$PY" -I "$H/render.py" "$D" "$W" $t && nice -n 5 "$PY" -I "$H/verify.py" "$W" $t "$W/$t.png" && nice -n 5 "$PY" -I "$H/encode.py" "$W" "$P" $t; echo "exit $?"; } > "$W/$t.log" 2>&1
  [ -n "$KEEP" ] || rm -rf "$W/out/$t"; rm -rf "$W/cache"
done
echo done
