"""Tira da apresentação em PDF as peças usadas no vídeo, juntando cada imagem com a sua máscara de transparência."""
import sys
from pathlib import Path
from PIL import Image

A = Path(sys.argv[1])
P = A / 'pdf'
# imagem (com máscara em n+1) -> nome
COM_MASCARA = {4: 'logo-assessoria', 6: 'icone-grupo', 10: 'logo-capacita', 58: 'gabriel', 102: 'logo-lacos', 107: 'logo-branco'}
FOTOS = {60: 'palestra-1', 78: 'palestra-2', 81: 'palestra-3', 76: 'palestra-4', 77: 'entrevista', 80: 'palestra-5', 66: 'sebrae', 74: 'g1'}
for n, nome in COM_MASCARA.items():
    im = Image.open(P / f'i-{n:03d}.png').convert('RGB')
    m = Image.open(P / f'i-{n + 1:03d}.png').convert('L').resize(im.size)
    im.putalpha(m)
    caixa = im.getbbox()
    im.crop(caixa).save(A / f'{nome}.png')
for n, nome in FOTOS.items():
    im = Image.open(P / f'i-{n:03d}.png').convert('RGB')
    im.thumbnail((1400, 1400))
    im.save(A / f'{nome}.jpg', quality=90)
