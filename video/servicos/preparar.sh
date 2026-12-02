#!/usr/bin/env bash
# Extrai os quadros (30 por segundo) das gravações do portfólio para o vídeo usar as telas reais dos projetos.
# Os quadros ficam em video/out/servicos/telas/<nome>/0001.jpg… e a lista em telas.js (fora do git).
set -euo pipefail
cd "$(dirname "$0")"
SAIDA=../out/servicos/telas
mkdir -p "$SAIDA"
echo "window.TELAS = {" > "$SAIDA/telas.js.tmp"
for nome in emile arouche agenda-emi protocolo-iatf; do
  if [ ! -f "$SAIDA/$nome/0001.jpg" ]; then
    mkdir -p "$SAIDA/$nome"
    ffmpeg -v error -y -i "../../public/portfolio/$nome.mp4" -vf fps=30 -q:v 3 "$SAIDA/$nome/%04d.jpg"
  fi
  echo "  '$nome': $(ls "$SAIDA/$nome" | wc -l)," >> "$SAIDA/telas.js.tmp"
done
echo "}" >> "$SAIDA/telas.js.tmp"
mv "$SAIDA/telas.js.tmp" "$SAIDA/telas.js"
cat "$SAIDA/telas.js"
