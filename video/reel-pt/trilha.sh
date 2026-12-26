#!/bin/bash
# Monta a trilha do reel com os mesmos cortes do vídeo de referência.
# Uso: ./trilha.sh "Zak Azoury - That's You.mp3" saida.wav
# A referência usa a música acelerada √2 vezes (tom mais agudo, estilo "sped up") e cortada em três trechos:
#   0–9,58 s do reel   <- 23,29 s da música original
#   9,58–18 s          <- 76,47 s (a música "pula" no corte do túnel)
#   18 s–fim           <- 77,67 s (volta uma volta do loop, emenda sem diferença audível)
# Sem grave até 1,62 s (só os efeitos no original) e de 7,75 a 9,45 s ("Precisa de um desenvolvedor?").
set -e
M="$1"; OUT="${2:-trilha-identica.wav}"
ffmpeg -v error -y -i "$M" -filter_complex "\
[0]atrim=23.29:36.843,asetpts=N/SR/TB[a];\
[0]atrim=76.468:88.391,asetpts=N/SR/TB[b];\
[0]atrim=77.674:97.0,asetpts=N/SR/TB[c];\
[a][b]acrossfade=d=0.02:c1=tri:c2=tri[ab];[ab][c]acrossfade=d=0.02:c1=tri:c2=tri,\
asetrate=44100*1.41421,aresample=44100,\
highpass=f=420:enable='lt(t,1.62)',volume='if(lt(t,1.62),0.45,1)':eval=frame,\
highpass=f=320:enable='between(t,7.75,9.45)',\
afade=t=in:d=0.05,afade=t=out:st=27.6:d=2.9,atrim=0:30.5[o]" -map "[o]" -ar 44100 "$OUT"
echo "trilha: $OUT"
