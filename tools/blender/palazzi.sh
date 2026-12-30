#!/bin/sh
# palazzi.sh [campioni | comprimi]: cuoce i palazzi modellati e li mette nel gioco (Meshopt + WebP). KTX2 rimandato: manca un codificatore libero installato e la mappa pesa già poco.
set -e; Q=$(cd "$(dirname "$0")/../.." && pwd); O=$Q/tools/out; mkdir -p "$O"; G=${GLTF:-npx --yes @gltf-transform/cli}
if [ "$1" != comprimi ]; then
sh "$Q/tools/blender/bl.sh" -P "$Q/tools/blender/palazzi.py" -- "$O/palazzi.glb" "$O/palazzi.png" "${1:-32}" > "$O/palazzi.log" 2>&1 || { tail -20 "$O/palazzi.log"; exit 1; }
grep -E "triangoli|cotto|mappa" "$O/palazzi.log"; fi
# tipo, misure e coordinate in metri stanno negli attributi: servono 16 bit
$G meshopt "$O/palazzi.glb" "$Q/public/assets/models/palazzi.glb" --level medium --quantize-generic 16 --quantize-texcoord 16 --quantize-position 16 > /dev/null
magick "$O/palazzi.png" -quality 90 "$Q/public/assets/models/palazzi.webp"; ls -l "$Q"/public/assets/models/palazzi.*
