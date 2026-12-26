// Fotografa um episódio do Reel "Feito com Claude" quadro a quadro.
//
//   node video/series/feito-com-claude/render.cjs video/series/feito-com-claude/episodios/01-figurinhas.json
//   node video/series/feito-com-claude/render.cjs episodio.json --fotos      → só a folha de conferência
//
// O episódio (JSON) aponta para coisas reais do repositório: a mensagem do pedido, o arquivo de onde saem as linhas
// de código (com o total de linhas contado aqui) e o resultado: imagens, ou um vídeo já gerado que toca na cena 03. Saída em video/out/series/<id>/mudo.mp4.
const { chromium } = require('playwright')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const RAIZ = path.resolve(__dirname, '../../..')
const arquivo = process.argv[2]
if (!arquivo) { console.error('uso: node render.cjs episodio.json [--fotos]'); process.exit(1) }
const EP = JSON.parse(fs.readFileSync(arquivo, 'utf8'))
const ler = p => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\n$/, '').split('\n')
const fonte = ler(EP.codigo.arquivo)
EP.codigo.linhas = fonte.slice(EP.codigo.de - 1, EP.codigo.ate).map(l => l.replace(/^ {2}/, '').slice(0, 54))
EP.codigo.total = EP.codigo.contar.reduce((n, p) => n + ler(p).length, 0)
EP.codigo.rotulo = EP.codigo.rotulo.replace('{arquivos}', EP.codigo.contar.length)
const OUT = path.resolve(__dirname, '../../out/series', EP.id)
fs.mkdirSync(path.join(OUT, 'tocando'), { recursive: true })
EP.batidas = EP.batidas || [4, 7, 6, 6, 5]                             // duração de cada cena, em batidas (88 BPM)
const ff = args => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' }); if (r.status) process.exit(r.status) }
// imagens do resultado: um arquivo do repositório ou um quadro tirado de um vídeo ({ video, t })
EP.resultado.imagens = EP.resultado.imagens.map((p, i) => {
  if (typeof p === 'string') return 'file://' + path.join(RAIZ, p)
  const saida = path.join(OUT, `quadro-${i + 1}.jpg`)
  ff(['-ss', String(p.t), '-i', path.join(RAIZ, p.video), '-frames:v', '1', '-vf', 'scale=540:-1', '-q:v', '2', saida])
  return 'file://' + saida
})
// resultado em vídeo: os quadros do trecho que toca na cena 03 (um por quadro do Reel)
if (EP.resultado.video) {
  const n = Math.round(EP.batidas[3] * 60 / 88 * 30)
  for (const f of fs.readdirSync(path.join(OUT, 'tocando'))) fs.unlinkSync(path.join(OUT, 'tocando', f))
  ff(['-ss', String(EP.resultado.video.inicio), '-i', path.join(RAIZ, EP.resultado.video.arquivo), '-frames:v', String(n), '-vf', 'fps=30,scale=540:960', '-q:v', '3', path.join(OUT, 'tocando', 'f%03d.jpg')])
  EP.resultado.quadros = fs.readdirSync(path.join(OUT, 'tocando')).sort().map(f => 'file://' + path.join(OUT, 'tocando', f))
}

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
  const tempos = cortes.flatMap((c, i) => [c + (fins[i] - c) * 0.3, c + (fins[i] - c) * 0.6, fins[i] - 0.04])
  for (const f of fs.readdirSync(path.join(OUT, 'conferencia'))) fs.unlinkSync(path.join(OUT, 'conferencia', f))
  for (const [i, t] of tempos.entries()) await foto(t, { path: path.join(OUT, 'conferencia', `q${String(i + 1).padStart(2, '0')}.png`) })
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(OUT, 'conferencia', 'q*.png'),
    '-vf', `scale=360:-1,tile=${Math.ceil(tempos.length / 2)}x2`, '-frames:v', '1', path.join(OUT, 'folha.jpg')], { stdio: 'inherit' })
  console.log(`${EP.codigo.total} linhas em ${EP.codigo.contar.length} arquivos; ${duracao.toFixed(2)} s; cortes ${cortes.map(c => c.toFixed(2)).join(' ')}`)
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
