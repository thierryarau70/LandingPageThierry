#!/usr/bin/env bash
# Gera o filme "From Chaos to Control" nos dois formatos, do zero:
#   bash video/studio-3d/gerar.sh                 → vertical e horizontal
#   FORMATOS=vertical bash video/studio-3d/gerar.sh
#   SO_MONTAR=1 bash video/studio-3d/gerar.sh     → só refaz o áudio e a mixagem final (reusa os quadros já renderizados)
#   MUSICA=../out/studio-3d/musica-kerala.wav SUFIXO=-kerala SO_MONTAR=1 bash video/studio-3d/gerar.sh
#       → usa uma música já encaixada (audio/encaixar_musica.py) com só os efeitos principais por baixo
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
MIX="$OUT/mix.wav"
if [ -n "${MUSICA:-}" ]; then
  MIX="$OUT/mix${SUFIXO:-}.wav"
  ffmpeg -loglevel error -y -i "$MUSICA" -i "$OUT/efeitos-poucos.wav" \
    -filter_complex "[1:a]volume=${VOLUME_EFEITOS:-0.5}[e];[0:a][e]amix=inputs=2:normalize=0:duration=first" -ar 48000 "$MIX"
fi
# loudness de redes sociais: ganho linear até -14 LUFS e limitador (≤ -1 dBTP depois do AAC) (sem auto-level)
I=$(ffmpeg -hide_banner -i "$MIX" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
GANHO=$(awk -v i="$I" 'BEGIN{print -14 - i}')
FILTRO="volume=${GANHO}dB,alimiter=limit=0.72:attack=1:release=50:level=0"
for F in $FORMATOS; do
  [ "${SO_MONTAR:-0}" = 1 ] || node render.cjs --formato "$F"
  case $F in vertical) NOME=reels ;; horizontal) NOME=horizontal ;; esac
  # áudio: AAC 48 kHz
  ffmpeg -loglevel error -y -i "$OUT/video-$F.mp4" -i "$MIX" -map 0:v -map 1:a -c:v copy \
    -af "$FILTRO" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart \
    "$OUT/thierry-studio-from-chaos-to-control-$NOME${SUFIXO:-}.mp4"
  echo "→ $OUT/thierry-studio-from-chaos-to-control-$NOME${SUFIXO:-}.mp4"
done
