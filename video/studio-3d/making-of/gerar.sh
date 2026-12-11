#!/usr/bin/env bash
# Making of vertical (Reels): 16 s mostrando o filme sendo criado + o próprio filme a partir do drop (12 s → 30 s).
#
#   MUSICA=caminho/kerala.mp3 bash video/studio-3d/making-of/gerar.sh
#
# Precisa do filme vertical já pronto (video-vertical.mp4 e mix-kerala.wav, gerados pelo ../gerar.sh com SUFIXO=-kerala)
# e do mp3 original da música (MUSICA), que não fica no repositório.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=../out/studio-3d
MO=$OUT/making-of
: "${MUSICA:?defina MUSICA com o mp3 original da música}"
mkdir -p "$MO/quadros"
# quadros do filme pronto a cada 0,5 s (usados na abertura, nas prévias e no render)
ffmpeg -loglevel error -y -i "$OUT/thierry-studio-from-chaos-to-control-reels-kerala.mp4" -vf fps=2 -q:v 3 "$MO/quadros/q%03d.jpg"
node making-of/render.cjs
python3 -I making-of/trilha.py "$MUSICA" "$OUT/mix-kerala.wav" "$MO/trilha.wav" --bpm 125 --drop 18.37
# imagem: making of (480 quadros) + filme a partir do quadro 360 (12 s)
ffmpeg -loglevel error -y -i "$MO/making-of-mudo.mp4" -i "$OUT/video-vertical.mp4" -filter_complex \
  "[0:v]setpts=PTS-STARTPTS[a];[1:v]trim=start_frame=360,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1[v]" \
  -map "[v]" -c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p -r 30 "$MO/imagem.mp4"
# som: mesmo tratamento de loudness do filme (-14 LUFS, limitador sem auto-level)
I=$(ffmpeg -hide_banner -i "$MO/trilha.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
GANHO=$(awk -v i="$I" 'BEGIN{print -14 - i}')
ffmpeg -loglevel error -y -i "$MO/imagem.mp4" -i "$MO/trilha.wav" -map 0:v -map 1:a -c:v copy \
  -af "apad,volume=${GANHO}dB,alimiter=limit=0.72:attack=1:release=50:level=0" -ar 48000 -c:a aac -b:a 256k -shortest \
  -movflags +faststart "$OUT/thierry-studio-making-of-reels.mp4"
echo "→ $OUT/thierry-studio-making-of-reels.mp4"
