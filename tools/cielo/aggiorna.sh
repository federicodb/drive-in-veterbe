#!/usr/bin/env bash
# Dopo una modifica alla città rifà la cottura: il portatile esporta e impacchetta, i raggi li calcola Colab (T4). Riusa la cottura precedente e ricalcola solo attorno a ciò che è cambiato. Serve la build nuova già servita.
# uso: URL_GIOCO=http://localhost:5174/ tools/cielo/aggiorna.sh public/data/suolo   → riscrive i riquadri lì e aggiorna l'archivio in COTTURA
# COMPLETA=1 ricalcola tutto (7 minuti di T4) · ESPORTATI=cartella usa volumi e riquadri già esportati · CONFRONTA=1 si ferma dopo Colab, senza toccare né gioco né archivio
# Archivio (fuori da Git): citta.json volumi, cielo_citta.png luce, riquadri/ tipo di suolo, volte.json altezze sotto gli archi, taratura.json.
set -euo pipefail
QUI="$(cd "$(dirname "$0")" && pwd)"; DEST="$(realpath "$1")"; C="${COTTURA:-$QUI/../out/prova-cielo/cottura}"; PY="${PY:-$HOME/.cache/viterbo-lavoro/yolo/v/bin/python}"
T="${ESPORTATI:-}"; if [ -z "$T" ]; then
  T="$(mktemp -d)"; mkdir -p "$T/r"
  PROFILO=c1 node "$QUI/esporta_citta.mjs" "$T" volumi & a=$!; PROFILO=c2 node "$QUI/esporta_citta.mjs" "$T/r" suolo 1/2 & b=$!; PROFILO=c3 node "$QUI/esporta_citta.mjs" "$T/r" suolo 2/2 & c=$!; wait $a; wait $b; wait $c
fi; echo "esportati in $T"
[ -s "$T/citta.json" ] && [ "$(ls "$T/r" | wc -l)" -ge "$(ls "$C/riquadri" | wc -l)" ] || { echo "esportazione incompleta: non tocco nulla"; exit 1; }
gzip -9c "$T/citta.json" > "$T/citta.json.gz"; gzip -9c "$C/citta.json" > "$T/citta_prima.json.gz"; cp "$C/cielo_citta.png" "$T/cielo_prima.png"   # compressi: con una linea lenta il caricamento scadeva
SU=(--upload "$T/citta.json.gz" --upload "$C/volte.json"); [ -n "${COMPLETA:-}" ] || SU+=(--upload "$T/citta_prima.json.gz" --upload "$T/cielo_prima.png"); [ -n "${COMPLETA:-}" ] || [ ! -s "$C/muri_citta.png" ] || { cp "$C/muri_citta.png" "$T/muri_prima.png"; SU+=(--upload "$T/muri_prima.png"); }
U="$T/colab${COMPLETA:+_completa}"; COLAB_USCITE="$U" bash "$HOME/.claude/skills/colab-gpu/scripts/invia.sh" --gpu T4 --max-min 25 "${SU[@]}" "$QUI/cielo_citta.py"
L="$(ls -t "$U"/*/cielo_citta.png | head -1)"; echo "luce: $L"; [ -z "${CONFRONTA:-}" ] || exit 0
n=0; for f in "$T"/r/*.png; do cmp -s "$f" "$C/riquadri/$(basename "$f")" || n=$((n+1)); done; echo "riquadri con il tipo di suolo cambiato: $n"
nice "$PY" "$QUI/impacchetta.py" "$T/r" "$L" "$C/taratura.json" "$T/fatti"
cp "$T"/fatti/* "$DEST/"; cp "$T/citta.json" "$L" "$(dirname "$L")/muri_citta.png" "$C/"; cp "$T"/r/*.png "$C/riquadri/"; echo "aggiornato $DEST"
