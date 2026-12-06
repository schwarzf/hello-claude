#!/bin/sh
# Setzt in allen Seiten einen neuen Cache-Stempel (?v=…) für CSS und JS,
# damit Browser (v. a. Safari auf dem iPad) die neuen Dateien laden.
cd "$(dirname "$0")/.." || exit 1
V=$(date +%Y%m%d%H%M%S)
for f in *.html; do sed -i -E "s/\.(css|js)\?v=[0-9]+/.\1?v=$V/g" "$f"; done
echo "Cache-Stempel: $V"
