#!/bin/sh
# Runs a test page in headless Chrome and prints the results block. Usage: tests/run.sh [page.html] [query]
cd "$(dirname "$0")/.." && python3 build.py >/dev/null || exit 1
PAGE="${1:-tests/core.html}"; Q="${2:-}"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CH" --headless=new --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files \
  --virtual-time-budget=600000 --run-all-compositor-stages-before-draw --dump-dom "file://$PWD/$PAGE$Q" 2>/dev/null \
  | python3 -c "import sys,re,html;m=re.search(r'<pre id=\"out\">(.*?)</pre>',sys.stdin.read(),re.S);print(html.unescape(m.group(1)) if m else 'NO OUTPUT')"
