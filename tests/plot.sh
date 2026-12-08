#!/bin/sh
# Renders the plan/profile plot of one course to shots/plot-<id>.png
cd "$(dirname "$0")/.." && python3 build.py >/dev/null || exit 1
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CH" --headless=new --disable-gpu --allow-file-access-from-files --window-size=1400,1000 --hide-scrollbars --screenshot="$PWD/shots/plot-$1.png" "file://$PWD/tests/plot.html?id=$1" 2>/dev/null >/dev/null
echo "shots/plot-$1.png"
