#!/usr/bin/env bash
# Gera o filme "From Chaos to Control" nos dois formatos, do zero:
#   bash video/studio-3d/gerar.sh                 → vertical e horizontal
#   FORMATOS=vertical bash video/studio-3d/gerar.sh
#   SO_MONTAR=1 bash video/studio-3d/gerar.sh     → só refaz o áudio e a mixagem final (reusa os quadros já renderizados)
set -euo pipefail
cd "$(dirname "$0")"
OUT=../out/studio-3d
FORMATOS=${FORMATOS:-"vertical horizontal"}
mkdir -p "$OUT"
[ -d node_modules ] || npm install --no-audit --no-fund
npx tsc --noEmit -p tsconfig.json
npx esbuild src/main.ts --bundle --format=iife --outfile=dist/main.js --target=es2022 --log-level=warning --tsconfig=tsconfig.json
npx esbuild src/timeline.ts --bundle --format=cjs --platform=node --outfile=dist/timeline.cjs --log-level=warning --tsconfig=tsconfig.json
node audio/build-audio.cjs "$OUT"
for F in $FORMATOS; do
  [ "${SO_MONTAR:-0}" = 1 ] || node render.cjs --formato "$F"
  case $F in vertical) NOME=reels ;; horizontal) NOME=horizontal ;; esac
  # áudio: AAC 48 kHz, loudness de redes sociais (-14 LUFS, pico -1 dBTP)
  ffmpeg -loglevel error -y -i "$OUT/video-$F.mp4" -i "$OUT/mix.wav" -map 0:v -map 1:a -c:v copy \
    -af "loudnorm=I=-14:TP=-1.0:LRA=11" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart \
    "$OUT/thierry-studio-from-chaos-to-control-$NOME.mp4"
  echo "→ $OUT/thierry-studio-from-chaos-to-control-$NOME.mp4"
done
