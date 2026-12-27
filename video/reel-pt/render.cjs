// Gera o reel a partir do index.html, quadro a quadro.
// Uso:
//   NODE_PATH=$(npm root -g) node render.cjs --quadros cenas            -> meio e fim de cada cena + folha.jpg
//   NODE_PATH=$(npm root -g) node render.cjs --quadros 3.2,5.6          -> instantes específicos (segundos)
//   NODE_PATH=$(npm root -g) node render.cjs --quadros f:12,40,88       -> quadros específicos (número do quadro)
//   NODE_PATH=$(npm root -g) node render.cjs --trilha musica.mp3 --inicio 14.978 --saida reel.mp4
//   --pagina versao-1.html  -> usa outra página (padrão: index.html)
//   --vertical              -> versão vertical 1080×1920 (index.html?v=1)
//   --foto-nova             -> horizontal com a foto do escritório (index.html?foto=1)
//   --af '...'              -> cadeia de filtros de áudio do ffmpeg no lugar do fade padrão
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const fs = require('fs'), path = require('path')

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
let FPS = 30
const OUT = path.resolve(arg('dir', path.join(__dirname, 'out')))
fs.mkdirSync(OUT, { recursive: true })

;(async () => {
  const browser = await chromium.launch()
  const VERT = process.argv.includes('--vertical'), VW = VERT ? 1080 : 1920, VH = VERT ? 1920 : 1080
  const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 })
  page.on('pageerror', e => console.error('erro na página:', e.message))
  await page.goto('file://' + path.join(__dirname, arg('pagina', 'index.html')) + (VERT ? '?v=1' : process.argv.includes('--foto-nova') ? '?foto=1' : ''))
  await page.evaluate(async () => {
    await Promise.all(['900 100px Archivo', '500 30px "Space Grotesk"', '300 30px "Space Grotesk"', '600 30px "Space Grotesk"', '700 30px "Space Grotesk"',
      '500 20px "Plex Mono"', '400 100px "Great Vibes"', '600 60px Caveat', '700 60px Caveat'].map(f => document.fonts.load(f)))
    await window.ready
  })
  const { DURATION, SCENE_TIMES, PFPS } = await page.evaluate(() => ({ DURATION: window.DURATION, SCENE_TIMES: window.SCENE_TIMES, PFPS: window.FPS }))
  if (PFPS) FPS = PFPS
  console.log('duração', DURATION.toFixed(2), 's')

  const q = arg('quadros')
  if (q) {
    const times = q.startsWith('f:') ? q.slice(2).split(',').map(n => Number(n) / FPS) : q === 'cenas' ? SCENE_TIMES.flatMap(([, a, b]) => [a + (b - a) * .5, b - 1 / FPS]) : q.split(',').map(Number)
    const files = []
    for (const t of times) {
      await page.evaluate(t => window.setTime(t), t)
      const f = path.join(OUT, `q_${t.toFixed(2)}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 85 }); files.push(f)
    }
    const cols = VERT ? 6 : 4, rows = Math.ceil(files.length / cols), tw = VERT ? 270 : 480, th = VERT ? 480 : 270
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex',
      files.map((_, i) => `[${i}]scale=${tw}:${th}[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') +
      `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * tw}_${Math.floor(i / cols) * th}`).join('|')}:fill=white`, '-frames:v', '1', path.join(OUT, 'folha.jpg')])
    console.log('folha', path.join(OUT, 'folha.jpg'), rows, 'linhas')
    await browser.close(); return
  }

  const frames = path.join(OUT, 'frames'); fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames)
  const N = Math.round(DURATION * FPS)
  for (let f = 0; f < N; f++) {
    await page.evaluate(t => window.setTime(t), f / FPS)
    await page.screenshot({ path: path.join(frames, `${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 })
    if (f % 100 === 0) console.log('quadro', f, '/', N)
  }
  await browser.close()
  const saida = path.resolve(arg('saida', path.join(OUT, 'reel.mp4')))
  const trilha = arg('trilha'), ini = arg('inicio', '0'), af = arg('af')
  const a = trilha ? ['-ss', ini, '-i', trilha, '-af', af || `afade=t=in:d=0.3,afade=t=out:st=${(DURATION - 1.6).toFixed(2)}:d=1.6`, '-t', String(DURATION), '-c:a', 'aac', '-b:a', '192k'] : []
  // --af: cadeia de filtros de áudio do ffmpeg (ex.: acelerar a trilha e automatizar o volume)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'), ...a, ...(FPS < 24 ? ['-r', '24'] : []),
    '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', saida], { stdio: 'inherit' })
  console.log('vídeo', saida)
})()
