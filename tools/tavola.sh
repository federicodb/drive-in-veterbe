#!/bin/sh
# Foto da luoghi.mjs montate in una tavola sola: sh tools/tavola.sh out.jpg nome …
o=$1; shift; cd "$(dirname "$0")/.."; PROFILO=c timeout 110 node tools/luoghi.mjs p "$@" 2>&1 | tail -n +4
montage $(for n in "$@"; do echo tools/out/shots/p_$n.jpg; done) -tile 3x -geometry 900x+3+3 "$o"
