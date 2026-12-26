// Gera o reel a partir do index.html, quadro a quadro.
// Uso:
//   NODE_PATH=$(npm root -g) node render.cjs --quadros cenas            -> meio e fim de cada cena + folha.jpg
//   NODE_PATH=$(npm root -g) node render.cjs --quadros 3.2,5.6          -> instantes específicos (segundos)
//   NODE_PATH=$(npm root -g) node render.cjs --trilha musica.mp3 --inicio 14.978 --saida reel.mp4
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const fs = require('fs'), path = require('path')

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const FPS = 30
const OUT = path.resolve(arg('dir', path.join(__dirname, 'out')))
fs.mkdirSync(OUT, { recursive: true })

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  page.on('pageerror', e => console.error('erro na página:', e.message))
  await page.goto('file://' + path.join(__dirname, 'index.html'))
  await page.evaluate(async () => {
    await Promise.all(['900 100px Archivo', '500 30px "Space Grotesk"', '300 30px "Space Grotesk"', '600 30px "Space Grotesk"', '700 30px "Space Grotesk"',
      '500 20px "Plex Mono"', '400 100px "Great Vibes"', '600 60px Caveat', '700 60px Caveat'].map(f => document.fonts.load(f)))
    await window.ready
  })
  const { DURATION, SCENE_TIMES } = await page.evaluate(() => ({ DURATION: window.DURATION, SCENE_TIMES: window.SCENE_TIMES }))
  console.log('duração', DURATION.toFixed(2), 's')

  const q = arg('quadros')
  if (q) {
    const times = q === 'cenas' ? SCENE_TIMES.flatMap(([, a, b]) => [a + (b - a) * .5, b - 1 / FPS]) : q.split(',').map(Number)
    const files = []
    for (const t of times) {
      await page.evaluate(t => window.setTime(t), t)
      const f = path.join(OUT, `q_${t.toFixed(2)}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 85 }); files.push(f)
    }
    const cols = 4, rows = Math.ceil(files.length / cols)
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex',
      files.map((_, i) => `[${i}]scale=480:270[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') +
      `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * 480}_${Math.floor(i / cols) * 270}`).join('|')}:fill=white`, '-frames:v', '1', path.join(OUT, 'folha.jpg')])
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
  const trilha = arg('trilha'), ini = arg('inicio', '0')
  const a = trilha ? ['-ss', ini, '-t', String(DURATION), '-i', trilha, '-af', `afade=t=in:d=0.3,afade=t=out:st=${(DURATION - 1.6).toFixed(2)}:d=1.6`, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'), ...a,
    '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', saida], { stdio: 'inherit' })
  console.log('vídeo', saida)
})()
