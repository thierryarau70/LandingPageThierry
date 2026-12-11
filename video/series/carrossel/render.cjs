// Gera um carrossel animado a partir de uma pauta (JSON): um vídeo curto e uma imagem final por slide.
//
//   node video/series/carrossel/render.cjs video/series/carrossel/pautas/minha-pauta.json
//   node video/series/carrossel/render.cjs pauta.json --fotos     → só as imagens e a folha de conferência (rápido)
//
// Saída em video/out/series/<id da pauta>/: slide-01.mp4 … (H.264, 30 fps, sem som), slide-01.png … (quadro final,
// para publicar como carrossel estático ou usar de capa) e folha.jpg (meio e fim de cada slide, para conferir).
const { chromium } = require('playwright')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const arquivo = process.argv[2]
if (!arquivo) { console.error('uso: node render.cjs pauta.json [--fotos]'); process.exit(1) }
const PAUTA = JSON.parse(fs.readFileSync(arquivo, 'utf8'))
const soFotos = process.argv.includes('--fotos')
const OUT = path.resolve(__dirname, '../../out/series', PAUTA.id)
const dois = n => String(n).padStart(2, '0')

;(async () => {
  fs.mkdirSync(path.join(OUT, 'conferencia'), { recursive: true })
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 })
  const erros = []
  pagina.on('pageerror', e => erros.push(e.message))
  await pagina.addInitScript(p => { window.PAUTA = p }, PAUTA)
  for (let n = 1; n <= PAUTA.slides.length; n++) {
    await pagina.goto('file://' + path.join(__dirname, 'index.html') + `?s=${n}`)
    await pagina.evaluate(() => window.PRONTO)
    const { duracao, fps, entrada, estouro } = await pagina.evaluate(() => ({ duracao: window.DURACAO, fps: window.FPS, entrada: window.FIM_ENTRADA, estouro: window.ESTOURO }))
    if (estouro) { erros.push(`slide ${n}: ${estouro}`) }
    const foto = async (t, opcoes) => { await pagina.evaluate(s => window.setTime(s), t); return pagina.screenshot(opcoes) }
    await foto(0, { path: path.join(OUT, 'conferencia', `${dois(n)}-a.png`) })
    await foto(entrada * 0.5, { path: path.join(OUT, 'conferencia', `${dois(n)}-b.png`) })
    await foto(duracao, { path: path.join(OUT, `slide-${dois(n)}.png`) })
    fs.copyFileSync(path.join(OUT, `slide-${dois(n)}.png`), path.join(OUT, 'conferencia', `${dois(n)}-c.png`))
    if (soFotos) { console.log(`slide ${dois(n)}: ${duracao.toFixed(2)} s`); continue }
    const total = Math.round(duracao * fps), saida = path.join(OUT, `slide-${dois(n)}.mp4`)
    const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', saida], { stdio: ['pipe', 'inherit', 'inherit'] })
    const fim = new Promise((ok, erro) => ffmpeg.on('close', c => (c === 0 ? ok() : erro(new Error(`ffmpeg saiu com ${c}`)))))
    for (let i = 0; i < total; i++) {
      const png = await foto(i / fps, { type: 'png' })
      if (!ffmpeg.stdin.write(png)) await new Promise(r => ffmpeg.stdin.once('drain', r))
    }
    ffmpeg.stdin.end()
    await fim
    console.log(`slide ${dois(n)}: ${duracao.toFixed(2)} s → ${path.basename(saida)}`)
  }
  await navegador.close()
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(OUT, 'conferencia', '*.png'),
    '-vf', `scale=360:-1,tile=6x${Math.ceil(PAUTA.slides.length / 2)}`, '-frames:v', '1', path.join(OUT, 'folha.jpg')], { stdio: 'inherit' })
  console.log(`→ ${OUT}`)
  if (erros.length) { console.log('ATENÇÃO:', erros.join(' | ')); process.exitCode = 1 }
})()
