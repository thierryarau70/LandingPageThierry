// Fotografa uma edição do Reel "Novidade da semana" quadro a quadro.
//
//   node video/series/novidade/render.cjs video/series/novidade/edicoes/01-….json
//   node video/series/novidade/render.cjs edicao.json --fotos      → só a folha de conferência
//
// Saída em video/out/series/<id>/: mudo.mp4, cortes.json (para a trilha) e folha.jpg.
const { chromium } = require('playwright')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const arquivo = process.argv[2]
if (!arquivo) { console.error('uso: node render.cjs edicao.json [--fotos]'); process.exit(1) }
const EP = JSON.parse(fs.readFileSync(arquivo, 'utf8'))
EP.batidas = EP.batidas || [4, 7, 7, 6, 5]                             // duração de cada cena, em batidas (88 BPM)
if (!EP.saiu.fonte || !EP.url) { console.error('a edição precisa de "saiu.fonte" e "url" com a página oficial da novidade'); process.exit(1) }
const OUT = path.resolve(__dirname, '../../out/series', EP.id)

;(async () => {
  fs.mkdirSync(path.join(OUT, 'conferencia'), { recursive: true })
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
  const erros = []
  pagina.on('pageerror', e => erros.push(e.message))
  await pagina.addInitScript(e => { window.EP = e }, EP)
  await pagina.goto('file://' + path.join(__dirname, 'index.html'))
  await pagina.evaluate(() => window.PRONTO)
  const { duracao, fps, cortes, estouro } = await pagina.evaluate(() => ({ duracao: window.DURACAO, fps: window.FPS, cortes: window.CORTES, estouro: window.ESTOURO }))
  if (estouro) erros.push(estouro)
  const foto = async (t, opcoes) => { await pagina.evaluate(s => window.setTime(s), t); return pagina.screenshot(opcoes) }
  const fins = [...cortes.slice(1), duracao]
  const tempos = cortes.flatMap((c, i) => [c + (fins[i] - c) * 0.35, fins[i] - 0.04])
  for (const f of fs.readdirSync(path.join(OUT, 'conferencia'))) fs.unlinkSync(path.join(OUT, 'conferencia', f))
  for (const [i, t] of tempos.entries()) await foto(t, { path: path.join(OUT, 'conferencia', `q${String(i + 1).padStart(2, '0')}.png`) })
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(OUT, 'conferencia', 'q*.png'),
    '-vf', `scale=360:-1,tile=${tempos.length}x1`, '-frames:v', '1', path.join(OUT, 'folha.jpg')], { stdio: 'inherit' })
  console.log(`${duracao.toFixed(2)} s; cortes ${cortes.map(c => c.toFixed(2)).join(' ')}`)
  if (!process.argv.includes('--fotos')) {
    const total = Math.round(duracao * fps), saida = path.join(OUT, 'mudo.mp4')
    const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', saida], { stdio: ['pipe', 'inherit', 'inherit'] })
    const fim = new Promise((ok, erro) => ffmpeg.on('close', c => (c === 0 ? ok() : erro(new Error(`ffmpeg saiu com ${c}`)))))
    for (let i = 0; i < total; i++) {
      const png = await foto(i / fps, { type: 'png' })
      if (!ffmpeg.stdin.write(png)) await new Promise(r => ffmpeg.stdin.once('drain', r))
    }
    ffmpeg.stdin.end(); await fim
    fs.writeFileSync(path.join(OUT, 'cortes.json'), JSON.stringify({ duracao, cortes }))
    console.log(`→ ${saida}`)
  }
  await navegador.close()
  if (erros.length) { console.log('ATENÇÃO:', erros.join(' | ')); process.exitCode = 1 }
})()
