#!/usr/bin/env bash
# "Estúdio" (Reels): a tela de um notebook com o estúdio de edição e o filme tocando no palco.
#
#   bash video/studio-3d/estudio/gerar.sh
#
# Precisa do filme vertical com a Kerala já montado (SUFIXO=-kerala no ../gerar.sh).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=../out/studio-3d
mkdir -p "$OUT/estudio/filme"
# os 900 quadros do filme pronto, para o palco
ffmpeg -loglevel error -y -i "$OUT/thierry-studio-from-chaos-to-control-reels-kerala.mp4" -vf scale=432:768 -q:v 4 "$OUT/estudio/filme/f%03d.jpg"
node estudio/render.cjs
