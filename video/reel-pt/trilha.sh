#!/bin/bash
# Monta a trilha do reel exatamente como no vídeo de referência.
# Uso: ./trilha.sh "Zak Azoury - Circe.mp3" saida.wav
# A referência usa "Circe" desde o início, na velocidade normal, entrando 0,07 s depois do primeiro quadro,
# com o volume original até 25,8 s e um fade até 30 s (curva medida no áudio da referência).
set -e
M="$1"; OUT="${2:-trilha.wav}"
ffmpeg -v error -y -i "$M" -af "adelay=70:all=1,volume='if(lt(t,25.8),1,if(lt(t,26.25),1+(0.94-1)*(t-25.8)/0.45,if(lt(t,26.75),0.94+(0.89-0.94)*(t-26.25)/0.50,if(lt(t,27.25),0.89+(0.75-0.89)*(t-26.75)/0.50,if(lt(t,27.75),0.75+(0.62-0.75)*(t-27.25)/0.50,if(lt(t,28.25),0.62+(0.3-0.62)*(t-27.75)/0.50,if(lt(t,28.75),0.3+(0.13-0.3)*(t-28.25)/0.50,if(lt(t,29.25),0.13+(0.08-0.13)*(t-28.75)/0.50,if(lt(t,29.75),0.08+(0.01-0.08)*(t-29.25)/0.50,if(lt(t,30.0),0.01+(0-0.01)*(t-29.75)/0.25,0))))))))))':eval=frame,atrim=0:30.5" -ar 44100 "$OUT"
echo "trilha: $OUT"
