#!/bin/sh
# Compila in tools/out/dist (non tocca dist/). Servire con: npx vite preview --outDir tools/out/dist --port 4174
cd "$(dirname "$0")/.." && npx vite build --outDir tools/out/dist --emptyOutDir --logLevel warn
