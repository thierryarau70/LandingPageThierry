// Fotografa o making of (index.html desta pasta) quadro a quadro e manda os PNGs para o ffmpeg. Vídeo mudo;
// a trilha e a emenda com o filme ficam no gerar.sh.
//
//   node making-of/render.cjs                      → ../out/studio-3d/making-of/making-of-mudo.mp4
//   node making-of/render.cjs --quadros 1,4.2,9    → só fotos desses instantes + folha.jpg (em --saida, padrão ./quadros-teste)
//
// O código mostrado na cena 02 e o total de linhas vêm dos arquivos reais do filme, lidos aqui.
const { chromium } = require('playwright')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const arg = (nome, padrao) => { const i = process.argv.indexOf(`--${nome}`); return i === -1 ? padrao : process.argv[i + 1] }
const RAIZ = path.resolve(__dirname, '..')
const OUT = path.resolve(RAIZ, '../out/studio-3d/making-of')

// trechos de código: começam na primeira declaração exportada de cada arquivo
const ARQUIVOS = ['src/timeline.ts', 'src/objects/BrandCharacterRig.ts', 'src/objects/MagneticAssembly.ts', 'src/scene/CinematicBrandReveal.ts']
const CODIGO = ARQUIVOS.map(nome => {
  const linhas = fs.readFileSync(path.join(RAIZ, nome), 'utf8').split('\n')
  const ini = Math.max(0, linhas.findIndex(l => /^export (function|class|const)/.test(l)))
  return { nome, ini: ini + 1, linhas: linhas.slice(ini, ini + 29) }
})
// total de linhas escritas para o filme (código-fonte, render, áudio e scripts)
const contar = f => fs.readFileSync(f, 'utf8').split('\n').length - 1
const fontes = []
const varrer = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? varrer(p) : /\.ts$/.test(e.name) && fontes.push(p) } }
varrer(path.join(RAIZ, 'src'))
for (const f of ['render.cjs', 'index.html', 'gerar.sh', 'dev/serve.cjs', 'audio/build-audio.cjs', 'audio/encaixar_musica.py']) fontes.push(path.join(RAIZ, f))
const LINHAS_TOTAL = fontes.reduce((s, f) => s + contar(f), 0)

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
  const erros = []
  pagina.on('pageerror', e => erros.push(e.message))
  await pagina.goto('file://' + path.join(__dirname, 'index.html'))
  await pagina.evaluate(([c, n]) => { window.CODIGO = c; window.LINHAS_TOTAL = n }, [CODIGO, LINHAS_TOTAL])
  await pagina.evaluate(() => window.PRONTO)
  const { duracao, fps } = await pagina.evaluate(() => ({ duracao: window.DURACAO, fps: window.FPS }))
  const foto = async (t, opcoes) => {
    await pagina.evaluate(s => window.setTime(s), t)
    await pagina.evaluate(() => window.ESPERA())
    return pagina.screenshot(opcoes)
  }

  if (arg('quadros')) {
    const pasta = path.resolve(arg('saida', 'quadros-teste'))
    fs.mkdirSync(pasta, { recursive: true })
    const tempos = arg('quadros').split(',').map(Number).sort((a, b) => a - b)
    for (const [i, t] of tempos.entries()) await foto(t, { path: path.join(pasta, `quadro-${String(i + 1).padStart(3, '0')}-${t.toFixed(2)}s.png`) })
    await navegador.close()
    const colunas = Math.min(tempos.length, 5), linhas = Math.ceil(tempos.length / colunas)
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(pasta, 'quadro-*.png'),
      '-vf', `scale=360:-1,tile=${colunas}x${linhas}`, '-frames:v', '1', path.join(pasta, 'folha.jpg')], { stdio: 'inherit' })
    console.log(`${tempos.length} quadros em ${pasta} (folha.jpg) · ${LINHAS_TOTAL} linhas contadas`)
    if (erros.length) console.log('Erros na página:', erros.join(' | '))
    return
  }

  fs.mkdirSync(OUT, { recursive: true })
  const SAIDA = path.resolve(arg('saida', path.join(OUT, 'making-of-mudo.mp4')))
  const total = Math.round(duracao * fps)
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', SAIDA],
  { stdio: ['pipe', 'inherit', 'inherit'] })
  const fim = new Promise((ok, erro) => ffmpeg.on('close', c => (c === 0 ? ok() : erro(new Error(`ffmpeg saiu com ${c}`)))))
  for (let i = 0; i < total; i++) {
    const png = await foto(i / fps, { type: 'png' })
    if (!ffmpeg.stdin.write(png)) await new Promise(r => ffmpeg.stdin.once('drain', r))
    if (i % (fps * 2) === 0) console.log(`quadro ${i}/${total}`)
  }
  ffmpeg.stdin.end()
  await fim
  await navegador.close()
  console.log(`Pronto: ${SAIDA} (${duracao} s, ${total} quadros, ${LINHAS_TOTAL} linhas contadas)`)
  if (erros.length) { console.log('Erros na página:', erros.join(' | ')); process.exitCode = 1 }
})()
