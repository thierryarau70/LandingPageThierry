// Fotografa a peça "Mais sistema." (index.html desta pasta) quadro a quadro.
//
//   node sistema/render.cjs --formato horizontal            → ../out/studio-3d/sistema/mudo-horizontal.mp4
//   node sistema/render.cjs --formato vertical --quadros 2,5.5,10   → fotos + folha.jpg em --saida
const { chromium } = require('playwright')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const arg = (nome, padrao) => { const i = process.argv.indexOf(`--${nome}`); return i === -1 ? padrao : process.argv[i + 1] }
const FORMATO = arg('formato', 'horizontal')
const OUT = path.resolve(__dirname, '../../out/studio-3d/sistema')

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1920, height: 1920 }, deviceScaleFactor: 1 })
  const erros = []
  pagina.on('pageerror', e => erros.push(e.message))
  await pagina.goto('file://' + path.join(__dirname, 'index.html') + (FORMATO === 'vertical' ? '?f=vertical' : ''))
  await pagina.evaluate(() => window.PRONTO)
  const { w, h, duracao, fps } = await pagina.evaluate(() => ({ w: window.LARGURA, h: window.ALTURA, duracao: window.DURACAO, fps: window.FPS }))
  await pagina.setViewportSize({ width: w, height: h })
  const foto = async (t, opcoes) => { await pagina.evaluate(s => window.setTime(s), t); return pagina.screenshot(opcoes) }

  if (arg('quadros')) {
    const pasta = path.resolve(arg('saida', 'quadros-teste'))
    fs.mkdirSync(pasta, { recursive: true })
    const tempos = arg('quadros').split(',').map(Number).sort((a, b) => a - b)
    for (const [i, t] of tempos.entries()) await foto(t, { path: path.join(pasta, `quadro-${FORMATO}-${String(i + 1).padStart(3, '0')}.png`) })
    await navegador.close()
    const colunas = Math.min(tempos.length, w > h ? 3 : 5), linhas = Math.ceil(tempos.length / colunas)
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(pasta, `quadro-${FORMATO}-*.png`),
      '-vf', `scale=${w > h ? 640 : 300}:-1,tile=${colunas}x${linhas}`, '-frames:v', '1', path.join(pasta, `folha-${FORMATO}.jpg`)], { stdio: 'inherit' })
    console.log(`${tempos.length} quadros em ${pasta}`)
    if (erros.length) console.log('Erros na página:', erros.join(' | '))
    return
  }

  fs.mkdirSync(OUT, { recursive: true })
  const SAIDA = path.join(OUT, `mudo-${FORMATO}.mp4`)
  const total = Math.round(duracao * fps)
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', SAIDA], { stdio: ['pipe', 'inherit', 'inherit'] })
  const fim = new Promise((ok, erro) => ffmpeg.on('close', c => (c === 0 ? ok() : erro(new Error(`ffmpeg saiu com ${c}`)))))
  for (let i = 0; i < total; i++) {
    const png = await foto(i / fps, { type: 'png' })
    if (!ffmpeg.stdin.write(png)) await new Promise(r => ffmpeg.stdin.once('drain', r))
    if (i % (fps * 5) === 0) console.log(`${FORMATO}: quadro ${i}/${total}`)
  }
  ffmpeg.stdin.end()
  await fim
  await navegador.close()
  console.log(`Pronto: ${SAIDA}`)
  if (erros.length) { console.log('Erros na página:', erros.join(' | ')); process.exitCode = 1 }
})()
