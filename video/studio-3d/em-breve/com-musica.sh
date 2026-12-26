#!/usr/bin/env bash
# Versão do teaser "Em breve" com uma música fornecida (não fica no repositório) por baixo da locução.
#
#   MUSICA=caminho/musica.mp3 bash video/studio-3d/em-breve/com-musica.sh
#
# Rode depois do gerar.sh (usa ../out/studio-3d/em-breve/voz.wav). O vídeo é renderizado de novo com 4 s de logo no
# fim (mudo-longo.mp4), para a última frase do refrão caber depois da locução.
#
# Os números abaixo valem para "Homecoming". Medidas feitas no arquivo:
#   - 87,01 BPM; primeira batida em 0,55 s; bumbo em 1,24 s e a cada 2 batidas (1,379 s);
#   - frases de 4 compassos começando em 14,34 / 25,37 / 36,40 / 47,44 s;
#   - primeiro refrão de 25,37 a 47,44 s; o último verso dele ("…coming home again") fica no compasso final.
# Encaixe:
#   - TEMPO: a música fica 2,6 % mais lenta para caberem 14 meios-compassos exatos entre o corte da busca (3,18 s)
#     e o corte do "Em breve" (23,01 s). Assim um bumbo cai nos dois cortes.
#   - INICIO: ponto da música (já esticada) que vira o zero do vídeo. Com 20,75 s, o vídeo abre no fim da introdução,
#     o refrão entra em 5,3 s (junto do corte de "A documentação é aberta") e termina em 28,0 s: o último verso
#     começa perto de 25,1 s, logo depois da última palavra da locução (24,87 s).
# Para outra música ou outro trecho, meça a batida e refaça a conta.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${MUSICA:?defina MUSICA com o arquivo da música}"
TEMPO=${TEMPO:-0.97377}
INICIO=${INICIO:-20.7524}
SOBRA=${SOBRA:-4}           # segundos de logo depois da última palavra
ABAIXO=${ABAIXO:-14}        # quantos dB a música fica abaixo da voz enquanto ela fala
SOBE=${SOBE:-12}            # quantos dB a música sobe depois da última palavra
SUFIXO=${SUFIXO:-homecoming}
OUT=../out/studio-3d
EB=$OUT/em-breve
[ -f "$EB/mudo-longo.mp4" ] && [ "$EB/mudo-longo.mp4" -nt em-breve/index.html ] || node em-breve/render.cjs --fim "$SOBRA"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$EB/mudo-longo.mp4")
FIMVOZ=$(python3 -I -c "import json;print(json.load(open('em-breve/locucao.json'))['frases'][-1]['b'])")
ffmpeg -loglevel error -y -i "$MUSICA" -af "rubberband=tempo=$TEMPO:pitchq=quality,atrim=start=$INICIO:duration=$DUR,asetpts=PTS-STARTPTS,afade=t=in:d=0.12,afade=t=out:st=$(awk -v d="$DUR" 'BEGIN{print d-0.9}'):d=0.9" \
  -ar 48000 -ac 2 -c:a pcm_s16le "$EB/musica.wav"
# nível da música medido só no trecho em que a voz fala; recuo na faixa da fala; sobe depois da última palavra
IM=$(ffmpeg -hide_banner -t "$FIMVOZ" -i "$EB/musica.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
GM=$(awk -v i="$IM" -v a="$ABAIXO" 'BEGIN{print -16 - a - i}')
K=$(awk -v s="$SOBE" 'BEGIN{print 10^(s/20)}')
ffmpeg -loglevel error -y -i "$EB/voz.wav" -i "$EB/musica.wav" -filter_complex \
  "[0:a]apad=whole_dur=$DUR[v];[1:a]volume=${GM}dB,equalizer=f=2500:t=q:w=0.9:g=-4,volume='if(lt(t,$FIMVOZ),1,min($K,1+($K-1)*(t-$FIMVOZ)/0.35))':eval=frame[m];[v][m]amix=inputs=2:normalize=0[a]" \
  -map "[a]" -c:a pcm_s16le "$EB/mix-musica.wav"
I=$(ffmpeg -hide_banner -i "$EB/mix-musica.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(awk -v i="$I" 'BEGIN{print -14 - i}')
ffmpeg -loglevel error -y -i "$EB/mudo-longo.mp4" -i "$EB/mix-musica.wav" -map 0:v -map 1:a -c:v copy \
  -af "apad,volume=${G}dB,alimiter=limit=0.72:attack=1:release=50:level=0" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart \
  "$OUT/thierry-studio-em-breve-reels-$SUFIXO.mp4"
echo "→ $OUT/thierry-studio-em-breve-reels-$SUFIXO.mp4"
