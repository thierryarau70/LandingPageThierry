# Site na tela, com câmera virtual

Grava um site de verdade em 1920×1080 e o coloca na tela de um monitor 3D num quarto escuro, filmado por uma
"câmera de celular" virtual: inclinada, perto, com tremor de mão, foco, brilho da tela, vinheta e grão. Sai em
1080×1920 (Reels/Stories), 30 fps, sem som.

```bash
cd video/tela-hd
Xvfb :99 -screen 0 1920x1080x24 -nolisten tcp & DISPLAY=:99 node captura.cjs; kill %1   # grava a navegação → captura.mp4
mkdir -p quadros && ffmpeg -i captura.mp4 -q:v 2 quadros/%05d.jpg                       # um JPG por quadro
node render.cjs --previa 1,8,15 --escala 0.5                                             # confere enquadramentos → previa/folha.jpg
node render.cjs                                                                          # vídeo inteiro → tela-hd-mudo.mp4
```

- `captura.cjs`: abre o Chromium com janela (tema escuro) numa tela virtual e grava com o ffmpeg a navegação
  início → TopCars BV → HM Estética. Para outro site, troque o endereço e os cliques.
- `cfg.json`: os trechos da gravação que entram (`ini`, `fim`, em segundos) e, para cada um, o enquadramento inicial
  e final da câmera (`u`, `v`: ponto da tela de -0,5 a 0,5; `dist` em metros; `yaw`, `pitch`, `roll` em graus).
- `cena.html`: a cena (Three.js 0.170 de `video/studio-3d/node_modules`): monitor de 27", mesa, parede, teclado, a
  luz da tela que segue a cor média do quadro, profundidade de campo, bloom e acabamento de lente.
- `render.cjs`: serve os arquivos localmente, fotografa quadro a quadro (WebGL por SwiftShader, ~1,2 s por quadro em
  1080×1920) e monta o mp4.

Trilha: os trechos em `cfg.json` duram 16 batidas cada (130 BPM → 7,385 s), para os cortes caírem na música. A
versão entregue usa "TRANSACTION" (Crypt17, Pixabay; o arquivo não fica no repositório), a partir de 66,23 s, com
o drop (73,6 s) no corte para a TopCars e a virada seguinte no corte para a HM:

```bash
ffmpeg -i tela-hd-mudo.mp4 -ss 66.23 -t 22.17 -i trilha.mp3 \
  -filter_complex "[1:a]aresample=48000,afade=t=in:d=0.25,afade=t=out:st=19.97:d=2.2,loudnorm=I=-14:TP=-1.5[a]" \
  -map 0:v -map "[a]" -c:v libx264 -preset slow -crf 21 -maxrate 25M -bufsize 50M -pix_fmt yuv420p \
  -c:a aac -b:a 192k -shortest -movflags +faststart tela-hd-musica.mp4
```
