#!/usr/bin/env bash
# Gera tudo: material da GM (preparar.sh), áudio e os vídeos nos dois formatos (cada um com trilha + efeitos e só com efeitos).
#   bash video/gm-digital/gerar.sh                                   → trilha sintetizada
#   MUSICA=faixa.mp3 INICIO=43.506 bash video/gm-digital/gerar.sh    → com uma música, começando em INICIO segundos
#   FORMATOS=vertical bash video/gm-digital/gerar.sh                 → só um formato
# O BPM do index.html precisa ser o da música. INICIO = instante da batida da música que deve cair na batida 0 do vídeo
# (com a faixa "Sun", 43,506 s faz o drop cair na batida 8, quando entra "Social media, tráfego pago, consultorias").
set -euo pipefail
cd "$(dirname "$0")"
O=../out/gm-digital
bash preparar.sh > /dev/null
for f in ${FORMATOS:-horizontal vertical}; do
  node audio.cjs --formato "$f"
  TRILHA="$O/mix-$f.wav"
  if [ -n "${MUSICA:-}" ]; then
    DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$O/efeitos-$f.wav")
    TRILHA="$O/mix-musica-$f.wav"
    ffmpeg -v error -y -ss "${INICIO:-0}" -t "$DUR" -i "$MUSICA" -i "$O/efeitos-$f.wav" -filter_complex \
      "[0:a]aresample=44100,volume=${VOLUME_MUSICA:-0.72},afade=t=in:d=0.05,afade=t=out:st=$(echo "$DUR - 2" | bc):d=2[m];[1:a]volume=${VOLUME_EFEITOS:-1.45}[e];[m][e]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]" \
      -map "[a]" -ac 2 -ar 44100 "$TRILHA"
  fi
  node render.cjs --formato "$f" --trilha "$TRILHA" --saida "$O/servicos-$f.mp4"
  ffmpeg -v error -y -i "$O/servicos-$f.mp4" -i "$O/efeitos-$f.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$O/servicos-$f-so-efeitos.mp4"
done
ls -la "$O"/servicos-*.mp4
