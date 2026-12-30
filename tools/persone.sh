#!/bin/sh
# Rigenera una o più persone: persone.sh uomo1 donna2 … (3 alla volta). Risorse in tools/out/mh (MakeHuman system assets, shirts01, pants01) e assets-src.
R=$(cd "$(dirname "$0")/.." && pwd); export R; mkdir -p "$R/tools/out/persone"
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'sh $R/tools/blender/bl.sh --python-exit-code 3 -P $R/tools/blender/persone.py -- $R/tools/out/mh $R/assets-src/AnimationLibrary_Godot_Standard.gltf $R/tools/out/persone $1 2>&1 | grep -E "Error|TRI|manca|, line"; m=1024; [ $1 = uomo1 ] && m=2048; sh $R/tools/comprimi.sh $R/tools/out/persone/$1.glb $R/public/assets/models/$1.glb $m 2>&1 | grep -A3 "error:"; true' _ {}
