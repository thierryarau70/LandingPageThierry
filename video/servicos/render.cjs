// Gera o vídeo a partir do index.html desta pasta: o Playwright desenha quadro a quadro (window.setTime) e manda cada
// foto em PNG para o ffmpeg, que junta com a trilha. Nada é gravado da tela.
//
//   node render.cjs --formato vertical                  → abre index.html?formato=vertical (padrão: horizontal)
//   node render.cjs --trilha caminho/trilha.wav         → video.mp4 nesta pasta
//   node render.cjs --trilha t.wav --saida ../final.mp4
//   node render.cjs --inicio-trilha 0.12                → pula o começo da trilha (se a 1ª batida não cai no zero)
//   node render.cjs --quadros 1,4.2,9                   → só fotos desses instantes (segundos) + uma folha com todas,
//                                                          na pasta de --saida (padrão: ./quadros)
//   node render.cjs --quadros cenas                     → uma foto no meio e outra no fim de cada cena
//
// Sem --trilha o vídeo sai mudo. Precisa de: node, playwright (chromium) e ffmpeg.
const { chromium } = require('playwright')
const { spawn, spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const arg = (nome) => { const i = process.argv.indexOf(`--${nome}`); return i === -1 ? null : process.argv[i + 1] }
const HTML = path.resolve(arg('html') ?? path.join(__dirname, 'index.html'))
const TRILHA = arg('trilha') ? path.resolve(arg('trilha')) : null
const INICIO_TRILHA = Number(arg('inicio-trilha') ?? 0)
const FORMATO = arg('formato') ?? 'horizontal'

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const erros = []
  pagina.on('pageerror', e => erros.push(e.message))
  await pagina.goto('file://' + HTML + '?formato=' + FORMATO)
  // O tamanho, a duração e os quadros por segundo quem diz é a própria página
  const { largura, altura, duracao, fps, cenas } = await pagina.evaluate(() => ({
    largura: window.LARGURA, altura: window.ALTURA, duracao: window.DURACAO, fps: window.FPS, cenas: window.CENAS_TEMPOS,
  }))
  if (!duracao) throw new Error('A página não definiu window.DURACAO: confira se o index.html carregou sem erro. ' + erros.join(' | '))
  await pagina.setViewportSize({ width: largura, height: altura })
  await pagina.evaluate(() => document.fonts.ready)

  if (arg('quadros')) {
    const pasta = path.resolve(arg('saida') ?? 'quadros')
    fs.rmSync(pasta, { recursive: true, force: true })
    fs.mkdirSync(pasta, { recursive: true })
    const tempos = arg('quadros') === 'cenas'
      ? cenas.flatMap(c => [c.ini + (c.fim - c.ini) * 0.5, c.fim - 0.05])
      : arg('quadros').split(',').map(Number)
    tempos.sort((a, b) => a - b)
    for (const [i, t] of tempos.entries()) {
      await pagina.evaluate(s => window.setTime(s), t)
      await pagina.screenshot({ path: path.join(pasta, `quadro-${String(i + 1).padStart(3, '0')}-${t.toFixed(2)}s.png`) })
    }
    await navegador.close()
    // Folha com todos os quadros lado a lado, para conferir de uma vez
    const colunas = Math.min(tempos.length, largura >= altura ? 3 : 5)
    const linhas = Math.ceil(tempos.length / colunas)
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(pasta, 'quadro-*.png'),
      '-vf', `scale=${largura >= altura ? 640 : 360}:-1,tile=${colunas}x${linhas}`, '-frames:v', '1', path.join(pasta, 'folha.jpg')], { stdio: 'inherit' })
    console.log(`${tempos.length} quadros em ${pasta} (veja a folha.jpg)`)
    if (erros.length) console.log('Erros na página:', erros.join(' | '))
    return
  }

  const SAIDA = path.resolve(arg('saida') ?? path.join(__dirname, 'video.mp4'))
  const total = Math.round(duracao * fps)
  const entradaTrilha = TRILHA ? ['-ss', String(INICIO_TRILHA), '-t', String(duracao), '-i', TRILHA] : []
  // No fim a imagem escurece e a trilha abaixa, para não cortar seco
  const filtros = TRILHA
    ? ['-filter_complex', `[0:v]fade=t=out:st=${duracao - 0.45}:d=0.45[v];[1:a]afade=t=out:st=${duracao - 1.2}:d=1.2[a]`, '-map', '[v]', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k']
    : ['-vf', `fade=t=out:st=${duracao - 0.45}:d=0.45`]
  const ffmpeg = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    ...entradaTrilha, ...filtros,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-t', String(duracao), '-movflags', '+faststart', SAIDA,
  ], { stdio: ['pipe', 'inherit', 'inherit'] })
  const fim = new Promise((ok, erro) => ffmpeg.on('close', c => (c === 0 ? ok() : erro(new Error(`ffmpeg saiu com ${c}`)))))

  for (let i = 0; i < total; i++) {
    await pagina.evaluate(s => window.setTime(s), i / fps)
    const png = await pagina.screenshot({ type: 'png' })
    if (!ffmpeg.stdin.write(png)) await new Promise(r => ffmpeg.stdin.once('drain', r))
    if (i % (fps * 3) === 0) console.log(`quadro ${i}/${total}`)
  }
  ffmpeg.stdin.end()
  await fim
  await navegador.close()
  console.log(`Pronto: ${SAIDA} (${duracao.toFixed(2)} s, ${total} quadros, ${largura}×${altura}${TRILHA ? '' : ', sem som'})`)
  if (erros.length) console.log('Erros na página:', erros.join(' | '))
})()
