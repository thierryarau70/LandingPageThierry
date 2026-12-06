#!/usr/bin/env bash
# Versão do teaser "Em breve" com uma música fornecida (não fica no repositório) por baixo da locução.
#
#   MUSICA=caminho/musica.mp3 bash video/studio-3d/em-breve/com-musica.sh
#
# Rode depois do gerar.sh (usa ../out/studio-3d/em-breve/mudo.mp4 e voz.wav).
# Os números abaixo valem para "Homecoming" (87,01 BPM, primeira batida em 0,55 s, bumbo em 1,24 s e a cada 2 batidas):
#   - TEMPO: a música fica 2,6 % mais lenta para caberem 14 meios-compassos exatos entre o corte da busca (3,18 s)
#     e o corte do "Em breve" (23,01 s). Assim um bumbo cai nos dois cortes.
#   - INICIO: ponto da música (já esticada) que vira o zero do vídeo; o primeiro bumbo cai em 0,35 s, junto da voz.
# Para outra música, meça a batida e refaça a conta.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${MUSICA:?defina MUSICA com o arquivo da música}"
TEMPO=${TEMPO:-0.97377}
INICIO=${INICIO:-0.9237}
SUFIXO=${SUFIXO:-homecoming}
OUT=../out/studio-3d
EB=$OUT/em-breve
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$EB/mudo.mp4")
FIMVOZ=$(python3 -I -c "import json;print(json.load(open('em-breve/locucao.json'))['frases'][-1]['b'])")
ffmpeg -loglevel error -y -i "$MUSICA" -af "rubberband=tempo=$TEMPO:pitchq=quality,atrim=start=$INICIO:duration=$DUR,asetpts=PTS-STARTPTS,afade=t=in:d=0.12,afade=t=out:st=$(awk -v d="$DUR" 'BEGIN{print d-1.3}'):d=1.3" \
  -ar 48000 -ac 2 -c:a pcm_s16le "$EB/musica.wav"
# música 14 dB abaixo da voz, com um recuo na faixa da fala; sobe 7 dB depois da última palavra
IM=$(ffmpeg -hide_banner -i "$EB/musica.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
GM=$(awk -v i="$IM" 'BEGIN{print -30 - i}')
ffmpeg -loglevel error -y -i "$EB/voz.wav" -i "$EB/musica.wav" -filter_complex \
  "[1:a]volume=${GM}dB,equalizer=f=2500:t=q:w=0.9:g=-4,volume='if(lt(t,$FIMVOZ),1,min(2.24,1+1.24*(t-$FIMVOZ)/0.5))':eval=frame[m];[0:a][m]amix=inputs=2:normalize=0[a]" \
  -map "[a]" -c:a pcm_s16le "$EB/mix-musica.wav"
I=$(ffmpeg -hide_banner -i "$EB/mix-musica.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(awk -v i="$I" 'BEGIN{print -14 - i}')
ffmpeg -loglevel error -y -i "$EB/mudo.mp4" -i "$EB/mix-musica.wav" -map 0:v -map 1:a -c:v copy \
  -af "apad,volume=${G}dB,alimiter=limit=0.72:attack=1:release=50:level=0" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart \
  "$OUT/thierry-studio-em-breve-reels-$SUFIXO.mp4"
echo "→ $OUT/thierry-studio-em-breve-reels-$SUFIXO.mp4"
