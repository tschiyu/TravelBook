#!/bin/sh
cd "$(dirname "$0")" || exit 1
[ -f cloud-config.js ] || cp cloud-config.example.js cloud-config.js
printf 'Open http://localhost:8000 in your browser.\n'
python3 -m http.server 8000 --bind 127.0.0.1
