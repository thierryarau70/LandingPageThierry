#!/usr/bin/env bash
# "Mais sistema." (25 s) nos dois formatos, horizontal 1920×1080 e vertical 1080×1920.
#
#   MUSICA=caminho/kerala.mp3 bash video/studio-3d/sistema/gerar.sh
#
# Precisa do filme já renderizado (video-horizontal.mp4 e video-vertical.mp4, gerados pelo ../gerar.sh): a grade
# e as figurinhas usam quadros reais dele. A música (MUSICA) não fica no repositório.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=../out/studio-3d
SIS=$OUT/sistema
: "${MUSICA:?defina MUSICA com o mp3 original da música}"
# quadros do filme usados na peça
for par in h:horizontal v:vertical; do
  d=${par%%:*}; f=${par#*:}; mkdir -p "$SIS/$d"
  for t in 0.6 1.0 6.0 11.0 13.0 14.6 16.5 18.8 20.5 22.4 22.6 26.5 28.5; do
    ffmpeg -loglevel error -y -ss "$t" -i "$OUT/video-$f.mp4" -frames:v 1 -q:v 2 "$SIS/$d/f$t.jpg"
  done
done
python3 -I sistema/trilha.py "$MUSICA" "$SIS/trilha.wav" --bpm 125 --drop 18.37
I=$(ffmpeg -hide_banner -i "$SIS/trilha.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
GANHO=$(awk -v i="$I" 'BEGIN{print -14 - i}')
for f in horizontal vertical; do
  node sistema/render.cjs --formato "$f"
  ffmpeg -loglevel error -y -i "$SIS/mudo-$f.mp4" -i "$SIS/trilha.wav" -map 0:v -map 1:a -c:v copy \
    -af "apad,volume=${GANHO}dB,alimiter=limit=0.72:attack=1:release=50:level=0" -ar 48000 -c:a aac -b:a 256k -shortest \
    -movflags +faststart "$OUT/thierry-studio-mais-sistema-$f.mp4"
  echo "→ $OUT/thierry-studio-mais-sistema-$f.mp4"
done
