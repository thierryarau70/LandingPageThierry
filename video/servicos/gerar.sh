#!/usr/bin/env bash
# Gera tudo: quadros das telas, áudio e os vídeos nos dois formatos (cada um com trilha + efeitos e só com efeitos).
#   bash video/servicos/gerar.sh                      → os dois formatos
#   FORMATOS=vertical bash video/servicos/gerar.sh    → só um
set -euo pipefail
cd "$(dirname "$0")"
O=../out/servicos
bash preparar.sh > /dev/null
for f in ${FORMATOS:-horizontal vertical}; do
  node audio.cjs --formato "$f"
  node render.cjs --formato "$f" --trilha "$O/mix-$f.wav" --saida "$O/servicos-$f.mp4"
  ffmpeg -v error -y -i "$O/servicos-$f.mp4" -i "$O/efeitos-$f.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$O/servicos-$f-so-efeitos.mp4"
done
ls -la "$O"/servicos-*.mp4
