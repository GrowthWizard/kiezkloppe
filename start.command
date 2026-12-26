#!/bin/zsh
# Doppelklick startet das Stil-Labor lokal, ohne Internet.
cd "${0:a:h}" || exit 1
url="http://localhost:4173/#ansicht=ring"
if curl -s -o /dev/null --max-time 1 "http://localhost:4173/js/ring/main.js"; then open "$url"; exit 0; fi
(sleep 1; open "$url") &
exec python3 serve.py 4173
