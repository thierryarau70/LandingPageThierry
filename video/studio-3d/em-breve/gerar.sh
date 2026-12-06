#!/usr/bin/env bash
# Teaser "Em breve" (Reels 1080×1920): locução + texto cinético, com trilha original.
#
#   bash video/studio-3d/em-breve/gerar.sh
#
# Precisa dos quadros do filme em ../out/studio-3d/sistema/v (gerados pelo sistema/gerar.sh).
# Saídas em ../out/studio-3d:
#   thierry-studio-em-breve-reels.mp4          voz + trilha original
#   thierry-studio-em-breve-reels-so-voz.mp4   só a voz (para pôr uma música pelo próprio Instagram)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=../out/studio-3d
EB=$OUT/em-breve
mkdir -p "$EB"
node em-breve/render.cjs
python3 -I em-breve/trilha.py em-breve/locucao.json "$EB/trilha.wav"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$EB/mudo.mp4")
# voz: corta o grave que não é voz, comprime de leve e leva a -16 LUFS
VOZ="highpass=f=70,acompressor=threshold=-22dB:ratio=3:attack=6:release=120"
I=$(ffmpeg -hide_banner -i em-breve/locucao.flac -af "$VOZ,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
GV=$(awk -v i="$I" 'BEGIN{print -16 - i}')
ffmpeg -loglevel error -y -i em-breve/locucao.flac -af "$VOZ,volume=${GV}dB,apad=whole_dur=$DUR" -ar 48000 -ac 2 -c:a pcm_s16le "$EB/voz.wav"
# trilha 15 dB abaixo da voz enquanto ela fala; sobe 6 dB no fecho, depois da última palavra
IT=$(ffmpeg -hide_banner -i "$EB/trilha.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
GT=$(awk -v i="$IT" 'BEGIN{print -31 - i}')
FIMVOZ=$(python3 -I -c "import json;print(json.load(open('em-breve/locucao.json'))['frases'][-1]['b'])")
ffmpeg -loglevel error -y -i "$EB/voz.wav" -i "$EB/trilha.wav" -filter_complex \
  "[1:a]volume=${GT}dB,volume='if(lt(t,$FIMVOZ),1,min(2,1+(t-$FIMVOZ)/0.6))':eval=frame[m];[0:a][m]amix=inputs=2:normalize=0[a]" \
  -map "[a]" -c:a pcm_s16le "$EB/mix.wav"
final() {  # $1 = áudio, $2 = saída
  local i g
  i=$(ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
  g=$(awk -v i="$i" 'BEGIN{print -14 - i}')
  ffmpeg -loglevel error -y -i "$EB/mudo.mp4" -i "$1" -map 0:v -map 1:a -c:v copy \
    -af "apad,volume=${g}dB,alimiter=limit=0.72:attack=1:release=50:level=0" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart "$2"
  echo "→ $2"
}
final "$EB/mix.wav" "$OUT/thierry-studio-em-breve-reels.mp4"
final "$EB/voz.wav" "$OUT/thierry-studio-em-breve-reels-so-voz.mp4"
