// Fotografa o teaser "Em breve" (index.html desta pasta) quadro a quadro.
//
//   node em-breve/render.cjs                         → ../out/studio-3d/em-breve/mudo.mp4
//   node em-breve/render.cjs --fim 4                 → mudo-longo.mp4, com 4 s de logo no fim (padrão: 2,6 s)
//   node em-breve/render.cjs --quadros 1,4,8 --saida pasta   → fotos + folha.jpg
//   node em-breve/render.cjs --quadros cenas --saida pasta   → começo, meio e fim de cada cena
//
// Os tempos vêm de locucao.json (as palavras da locução alinhadas ao áudio). O cartão "este vídeo" mostra linhas
// reais do index.html e a linha do tempo real da peça.
const { chromium } = require('playwright')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const arg = (nome, padrao) => { const i = process.argv.indexOf(`--${nome}`); return i === -1 ? padrao : process.argv[i + 1] }
const OUT = path.resolve(__dirname, '../../out/studio-3d/em-breve')
const LOC = JSON.parse(fs.readFileSync(path.join(__dirname, 'locucao.json'), 'utf8'))
const fonte = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').split('\n')
const i0 = fonte.findIndex(l => l.includes('window.setTime = t =>'))
const CODIGO = fonte.slice(i0, i0 + 4).map(l => l.replace(/^  /, '').slice(0, 58))

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
  const erros = []
  pagina.on('pageerror', e => erros.push(e.message))
  await pagina.addInitScript(d => { window.LOC = d.LOC; window.CODIGO = d.CODIGO }, { LOC, CODIGO })
  await pagina.goto('file://' + path.join(__dirname, 'index.html') + (arg('fim') ? `?fim=${arg('fim')}` : ''))
  await pagina.evaluate(() => window.PRONTO)
  const { duracao, fps, cortes } = await pagina.evaluate(() => ({ duracao: window.DURACAO, fps: window.FPS, cortes: window.CORTES }))
  const foto = async (t, opcoes) => { await pagina.evaluate(s => window.setTime(s), t); return pagina.screenshot(opcoes) }

  if (arg('quadros')) {
    const pasta = path.resolve(arg('saida', 'quadros-teste'))
    fs.mkdirSync(pasta, { recursive: true })
    for (const f of fs.readdirSync(pasta)) if (/^quadro-\d+\.png$/.test(f)) fs.unlinkSync(path.join(pasta, f))
    const fins = [...cortes.slice(1), duracao]
    const tempos = arg('quadros') === 'cenas'
      ? cortes.flatMap((a, i) => [a + (fins[i] - a) * 0.3, a + (fins[i] - a) * 0.65, fins[i] - 0.05])
      : arg('quadros').split(',').map(Number).sort((a, b) => a - b)
    for (const [i, t] of tempos.entries()) await foto(t, { path: path.join(pasta, `quadro-${String(i + 1).padStart(3, '0')}.png`) })
    await navegador.close()
    const colunas = Math.min(tempos.length, 6), linhas = Math.ceil(tempos.length / colunas)
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(pasta, 'quadro-*.png'),
      '-vf', `scale=320:-1,tile=${colunas}x${linhas}`, '-frames:v', '1', path.join(pasta, 'folha.jpg')], { stdio: 'inherit' })
    console.log(`${tempos.length} quadros em ${pasta}: ${tempos.map(t => t.toFixed(2)).join(' ')}`)
    if (erros.length) console.log('Erros na página:', erros.join(' | '))
    return
  }

  fs.mkdirSync(OUT, { recursive: true })
  const SAIDA = path.join(OUT, arg('fim') ? 'mudo-longo.mp4' : 'mudo.mp4')
  const total = Math.round(duracao * fps)
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', SAIDA], { stdio: ['pipe', 'inherit', 'inherit'] })
  const fim = new Promise((ok, erro) => ffmpeg.on('close', c => (c === 0 ? ok() : erro(new Error(`ffmpeg saiu com ${c}`)))))
  for (let i = 0; i < total; i++) {
    const png = await foto(i / fps, { type: 'png' })
    if (!ffmpeg.stdin.write(png)) await new Promise(r => ffmpeg.stdin.once('drain', r))
    if (i % (fps * 5) === 0) console.log(`quadro ${i}/${total}`)
  }
  ffmpeg.stdin.end()
  await fim
  await navegador.close()
  console.log(`Pronto: ${SAIDA} (${duracao.toFixed(2)} s)`)
  if (erros.length) { console.log('Erros na página:', erros.join(' | ')); process.exitCode = 1 }
})()
