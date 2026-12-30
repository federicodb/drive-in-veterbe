#!/bin/sh
# Blender (Flatpak) senza interfaccia, con profilo isolato in tools/out/bluser
R=$(cd "$(dirname "$0")/../.." && pwd); mkdir -p "$R/tools/out/bluser"
exec flatpak run --no-documents-portal --filesystem="$R" --env=BLENDER_USER_RESOURCES="$R/tools/out/bluser" --env=PYTHONDONTWRITEBYTECODE=1 org.blender.Blender -b -t 6 "$@"
