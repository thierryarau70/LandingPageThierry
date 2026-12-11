#!/usr/bin/env bash
# Vinheta de quadro de 3 s (90 quadros a 30 fps) em 16:9 e 9:16, com e sem som.
# Três modelos: MODELO=taca (padrão: a linha desenha a taça e o vinho enche), MODELO=brinde (duas taças brindam)
# e MODELO=gota (a palavra de destaque é desenhada em contorno e se enche de vinho depois que uma gota cai nela).
# Uso: bash video/build-vinheta.sh                         ("Bora tomar um vinho?", modelo taça)
#      MODELO=brinde bash video/build-vinheta.sh           (mesmo título, modelo brinde)
#      MODELO=gota bash video/build-vinheta.sh             (mesmo título, modelo gota)
#      NOME=cafe QUERY="l1=Bora tomar&l2=um café?&destaque=café?&liquido=4A2A1A" bash video/build-vinheta.sh
# Resultado: video/out/vinheta/<NOME>-16x9.mp4, <NOME>-9x16.mp4 e as versões -sem-som.mp4
set -euo pipefail
cd "$(dirname "$0")"
MODELO=${MODELO:-taca}
case "$MODELO" in
  taca) PAGE=vinheta.html; NOME=${NOME:-bora-tomar-um-vinho} ;;
  brinde) PAGE=brinde.html; NOME=${NOME:-bora-tomar-um-vinho-brinde} ;;
  gota) PAGE=gota.html; NOME=${NOME:-bora-tomar-um-vinho-gota} ;;
  *) echo "MODELO deve ser taca, brinde ou gota" >&2; exit 2 ;;
esac
export PAGE
QUERY=${QUERY:-}
OUT=out/vinheta; mkdir -p "$OUT"
node som-vinheta.mjs "$OUT/som-$MODELO.wav" "$MODELO"
for fmt in "16x9 1920 1080" "9x16 1080 1920"; do
  read -r tag w h <<<"$fmt"
  node render-vinheta.mjs "$OUT/$NOME-$tag-sem-som.mp4" "$w" "$h" "$QUERY"
  ffmpeg -y -loglevel error -i "$OUT/$NOME-$tag-sem-som.mp4" -i "$OUT/som-$MODELO.wav" \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -t 3 -movflags +faststart "$OUT/$NOME-$tag.mp4"
  ffmpeg -y -loglevel error -i "$OUT/$NOME-$tag-sem-som.mp4" -c copy -movflags +faststart "$OUT/tmp.mp4" && mv "$OUT/tmp.mp4" "$OUT/$NOME-$tag-sem-som.mp4"
done
echo "pronto: video/$OUT/$NOME-16x9.mp4 e video/$OUT/$NOME-9x16.mp4"
