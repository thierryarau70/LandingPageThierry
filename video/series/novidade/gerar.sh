#!/usr/bin/env bash
# Gera uma edição do Reel "Novidade da semana": vídeo (render.cjs), trilha original e arquivo final.
#
#   bash video/series/novidade/gerar.sh video/series/novidade/edicoes/01-….json
#
# A trilha é a mesma da série "Feito com Claude" (../feito-com-claude/trilha.py), seguindo os cortes desta peça.
# Saída em video/out/series/<id>/: reels.mp4 (com a trilha, em −14 LUFS) e mudo.mp4.
set -euo pipefail
EP=$(realpath "$1")
cd "$(dirname "$0")"
ID=$(python3 -I -c "import json,sys;print(json.load(open(sys.argv[1]))['id'])" "$EP")
OUT=../../out/series/$ID
node render.cjs "$EP"
python3 -I ../feito-com-claude/trilha.py "$OUT/cortes.json" "$OUT/trilha.wav"
I=$(ffmpeg -hide_banner -i "$OUT/trilha.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(awk -v i="$I" 'BEGIN{print -14 - i}')
ffmpeg -loglevel error -y -i "$OUT/mudo.mp4" -i "$OUT/trilha.wav" -map 0:v -map 1:a -c:v copy \
  -af "apad,volume=${G}dB,alimiter=limit=0.72:attack=1:release=50:level=0" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT/reels.mp4"
echo "→ $OUT/reels.mp4"
