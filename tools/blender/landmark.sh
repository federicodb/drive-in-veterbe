#!/bin/sh
# Cuoce e comprime i luoghi modellati: tools/blender/landmark.py → public/assets/models/landmark.glb
cd "$(dirname "$0")/../.." && sh tools/blender/bl.sh -P "$PWD/tools/blender/landmark.py" -- "$PWD/tools/out/landmark.glb" > tools/out/lm.log 2>&1; grep -E "Error|totale" tools/out/lm.log
npx --yes @gltf-transform/cli weld tools/out/landmark.glb tools/out/lmw.glb >/dev/null 2>&1 && npx --yes @gltf-transform/cli meshopt tools/out/lmw.glb public/assets/models/landmark.glb --level medium 2>&1 | tail -1
