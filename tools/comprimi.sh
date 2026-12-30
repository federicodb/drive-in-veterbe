#!/bin/sh
# comprimi.sh <in.glb> <out.glb> [lato max texture]: campiona le clip, WebP, quantizzazione + meshopt. Richiede @gltf-transform/cli (GLTF= percorso)
G=${GLTF:-npx @gltf-transform/cli}; t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
$G resample "$1" "$t/a.glb" --tolerance 0.0008 && $G prune "$t/a.glb" "$t/b.glb" --keep-attributes true --keep-leaves true && $G resize "$t/b.glb" "$t/c.glb" --width "${3:-1024}" --height "${3:-1024}" && $G webp "$t/c.glb" "$t/d.glb" --quality 86 && $G meshopt "$t/d.glb" "$2" --level medium
