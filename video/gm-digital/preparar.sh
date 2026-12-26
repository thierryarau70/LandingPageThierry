#!/usr/bin/env bash
# Junta o material público da Agência GM Digital em video/out/gm-digital/assets (fora do git):
# imagens do site, a apresentação do Google Drive (logos, foto do Gabriel e fotos de palestras) e capturas do site.
set -euo pipefail
cd "$(dirname "$0")"
A=../out/gm-digital/assets
mkdir -p "$A/pdf"
B=https://agenciagmdigital.com.br/wp-content/uploads
baixa() { [ -s "$A/$2" ] || curl -sSfL -o "$A/$2" "$1"; }
baixa "$B/2024/09/gm-digital-azul-e-preto-horizontal-21.png" logo-cor.png
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do baixa "$B/2024/10/$i.png" cliente-$i.png; done
baixa "$B/2024/09/2-1.jpg" post-1.jpg
baixa "$B/2024/09/3.jpg" post-2.jpg
baixa "$B/2025/10/Banners-website-1.png" post-3.png
baixa "$B/2025/10/Banners-website-2.png" post-4.png
# Apresentação geral GM Digital 2024 (Google Drive, link público)
baixa "https://drive.google.com/uc?export=download&id=1jUW7ZLNWT_mn4StNsA6e5kc72myI9wjg" apresentacao.pdf
[ -s "$A/pdf/i-107.png" ] || pdfimages -png "$A/apresentacao.pdf" "$A/pdf/i"
python3 -I separar.py "$A"
# capturas do site (computador, página inteira, e celular)
[ -s "$A/site-desk.png" ] || node capturar.cjs "$A"
ls "$A" | grep -v '^pdf$' | tr '\n' ' '; echo
