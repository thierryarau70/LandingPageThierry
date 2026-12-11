#!/usr/bin/env bash
# Vinheta de quadro de 3 s (90 quadros a 30 fps) em 16:9 e 9:16, com e sem som.
# Três modelos: MODELO=taca (padrão: a linha desenha a taça e o vinho enche), MODELO=brinde (duas taças brindam)
# e MODELO=gota (a palavra de destaque é desenhada em contorno e se enche de vinho depois que uma gota cai nela).
# Uso: bash video/build-vinheta.sh                         ("Bora tomar um vinho?", modelo taça)
#      MODELO=brinde bash video/build-vinheta.sh           (mesmo título, modelo brinde)
#      MODELO=gota bash video/build-vinheta.sh             (mesmo título, modelo gota)
#      MODELO=brinde-rotulo bash video/build-vinheta.sh    (o brinde sem enfeites, com fonte de rótulo e trilha sóbria)
#      MODELO=brinde-contemporanea bash video/build-vinheta.sh    (o mesmo, com Unbounded nas capitulares)
#      MODELO=brinde-festa bash video/build-vinheta.sh     (o brinde com enfeites, fonte de rótulo e trilha sóbria)
#      NOME=cafe QUERY="l1=Bora tomar&l2=um café?&destaque=café?&liquido=4A2A1A" bash video/build-vinheta.sh
#      SOM=animado MODELO=gota bash video/build-vinheta.sh (trilha animada em vez do som elegante; arquivos com -animado)
#      SOM=serio ...                                          (trilha sóbria: pulso grave, acordes e piano; arquivos com -serio)
#      REUSAR_VIDEO=1 ...                                     (só troca o som, sem renderizar o vídeo de novo)
# Resultado: video/out/vinheta/<NOME>-16x9.mp4, <NOME>-9x16.mp4 e as versões -sem-som.mp4
set -euo pipefail
cd "$(dirname "$0")"
MODELO=${MODELO:-taca}
case "$MODELO" in
  taca) PAGE=vinheta.html; NOME=${NOME:-bora-tomar-um-vinho} ;;
  brinde) PAGE=brinde.html; NOME=${NOME:-bora-tomar-um-vinho-brinde} ;;
  gota) PAGE=gota.html; NOME=${NOME:-bora-tomar-um-vinho-gota} ;;
  brinde-rotulo) PAGE=brinde.html; NOME=${NOME:-bora-tomar-um-vinho-brinde-rotulo}; QUERY="fonte=rotulo${QUERY:+&$QUERY}"; SOM=${SOM:-serio} ;;
  brinde-contemporanea) PAGE=brinde.html; NOME=${NOME:-bora-tomar-um-vinho-brinde-contemporanea}; QUERY="fonte=contemporanea${QUERY:+&$QUERY}"; SOM=${SOM:-serio} ;;
  brinde-festa) PAGE=brinde.html; NOME=${NOME:-bora-tomar-um-vinho-brinde-festa}; QUERY="enfeites=1&fonte=rotulo${QUERY:+&$QUERY}"; SOM=${SOM:-serio} ;;
  *) echo "MODELO deve ser taca, brinde, brinde-rotulo, brinde-contemporanea, brinde-festa ou gota" >&2; exit 2 ;;
esac
export PAGE
QUERY=${QUERY:-}
OUT=out/vinheta; mkdir -p "$OUT"
if [[ "${SOM:-}" == animado ]]; then
  WAV="$OUT/som-animado-$MODELO.wav"; SUF=-animado
  node som-animado.mjs "$WAV" "$MODELO"
elif [[ "${SOM:-}" == serio ]]; then
  WAV="$OUT/som-serio-$MODELO.wav"; SUF=-serio
  node som-serio.mjs "$WAV" "$MODELO"
else
  WAV="$OUT/som-$MODELO.wav"; SUF=
  node som-vinheta.mjs "$WAV" "${MODELO%-*}"
fi
for fmt in "16x9 1920 1080" "9x16 1080 1920"; do
  read -r tag w h <<<"$fmt"
  if [[ -z "${REUSAR_VIDEO:-}" || ! -f "$OUT/$NOME-$tag-sem-som.mp4" ]]; then
    node render-vinheta.mjs "$OUT/$NOME-$tag-sem-som.mp4" "$w" "$h" "$QUERY"
    ffmpeg -y -loglevel error -i "$OUT/$NOME-$tag-sem-som.mp4" -c copy -movflags +faststart "$OUT/tmp.mp4" && mv "$OUT/tmp.mp4" "$OUT/$NOME-$tag-sem-som.mp4"
  fi
  ffmpeg -y -loglevel error -i "$OUT/$NOME-$tag-sem-som.mp4" -i "$WAV" \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -t 3 -movflags +faststart "$OUT/$NOME$SUF-$tag.mp4"
done
echo "pronto: video/$OUT/$NOME$SUF-16x9.mp4 e video/$OUT/$NOME$SUF-9x16.mp4"
