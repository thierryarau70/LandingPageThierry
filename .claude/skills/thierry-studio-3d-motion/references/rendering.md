# Renderização

- **Pipeline**: `render.cjs` sobe um servidor HTTP local (`dev/serve.cjs`) e abre o Chromium headless com `--use-gl=angle --use-angle=vulkan --enable-unsafe-swiftshader`. Depois chama `window.init(formato, escala)` e, para cada quadro, `window.capture(t)`. A página renderiza, faz `readPixels` e envia os bytes crus por POST; o Node escreve no stdin do FFmpeg (`rawvideo rgba`, `vflip`, libx264 `-preset slow -crf 15`, yuv420p).
- Abrir por `file://` quebra (CORS do script e das fontes): sempre use o servidor local e um bundle IIFE.
- **Determinismo**: nada usa `Date.now`/`requestAnimationFrame`; aleatoriedade com semente (`rng`).
- **Motion blur**: média de N subquadros, com obturador de 180°, só nas janelas de `MOTION_BLUR` (`config.ts`).
- **Desempenho** (4 vCPU, sem GPU, SwiftShader): cerca de 1,1 s/quadro na base (PBR + sombras), +0,6 s com bokeh e +0,15 s com MSAA 4×; o `readPixels` é forçado no fim de cada quadro. Em 1080×1920, a média fica em torno de 3 s/quadro, ou uns 40 min por formato.
- **Prévias**: `--escala 0.5 --previa t1,t2` gera PNGs; `--escala 0.4 --fps 10` gera um vídeo de movimento em cerca de 2 min.
- **Com GPU** (outra máquina): o mesmo código roda dezenas de vezes mais rápido; dá para subir `MOTION_BLUR` para 8 subquadros em todo o filme e usar `shadow.mapSize` 4096.
- Saídas em `video/out/<filme>/` (ignorado pelo git). Nunca grave por cima de vídeos de outros projetos.
