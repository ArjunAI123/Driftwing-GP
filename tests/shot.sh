#!/bin/sh
# Renders a real WebGL frame of a course: tests/shot.sh <course> <start|mid|land|top> [extra query]
cd "$(dirname "$0")/.." || exit 1
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT="$PWD/shots/$1-$2.png"
"$CH" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files --window-size=1280,720 --hide-scrollbars \
  --virtual-time-budget=25000 --screenshot="$OUT" "file://$PWD/dist/driftwing-gp.html?shot=$1&view=$2$3" 2>/dev/null >/dev/null
echo "$OUT"
