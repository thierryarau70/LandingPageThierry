// Renderização determinística quadro a quadro: Chromium headless (WebGL via SwiftShader) → pixels crus → FFmpeg.
//
//   node render.cjs --formato vertical                       → ../out/studio-3d/video-vertical.mp4 (sem áudio)
//   node render.cjs --formato horizontal --de 0 --ate 27
//   node render.cjs --formato vertical --previa 0.5,2.5,6,9.5 --escala 0.5   → PNGs de inspeção
const { chromium } = require('playwright')
const { spawn } = require('node:child_process')
const path = require('node:path'), fs = require('node:fs')
const serve = require('./dev/serve.cjs')

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? d : process.argv[i + 1] }
const FORMATO = arg('formato', 'vertical'), ESCALA = +arg('escala', 1), FPS = +arg('fps', 30)
const DE = +arg('de', 0), ATE = +arg('ate', 27)
const PREVIA = arg('previa', null)
const SAIDA = path.resolve(arg('saida', path.join(__dirname, '..', 'out', 'studio-3d')))
fs.mkdirSync(SAIDA, { recursive: true })

;(async () => {
  let sink = null
  const { srv, port } = await serve(__dirname, async (buf, url) => sink(buf, url))
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } })
  page.on('pageerror', e => console.error('ERRO NA PÁGINA:', e.message))
  page.on('console', m => m.type() === 'error' && console.error('console:', m.text()))
  await page.goto(`http://127.0.0.1:${port}/index.html`)
  await page.waitForFunction(() => window.ready)
  const { w, h } = await page.evaluate(([f, s]) => window.init(f, s), [FORMATO, ESCALA])
  console.log(`${FORMATO} ${w}×${h}`)

  if (PREVIA) {
    const tempos = PREVIA.split(',').map(Number)
    for (const t of tempos) {
      const png = path.join(SAIDA, `previa-${FORMATO}-${t.toFixed(2)}.png`)
      sink = (buf) => new Promise((ok, erro) => {
        const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', 'vflip', png])
        ff.on('close', c => (c ? erro(new Error('ffmpeg ' + c)) : ok())); ff.stdin.end(buf)
      })
      await page.evaluate(t => window.capture(t), t)
      console.log(png)
    }
  } else {
    const mp4 = path.join(SAIDA, `video-${FORMATO}${arg('sufixo', '')}.mp4`)
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(FPS), '-i', '-',
      '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] })
    sink = (buf) => new Promise(ok => { if (!ff.stdin.write(buf)) ff.stdin.once('drain', ok); else ok() })
    const n0 = Math.round(DE * FPS), n1 = Math.round(ATE * FPS), t0 = Date.now()
    for (let i = n0; i < n1; i++) {
      await page.evaluate(t => window.capture(t), i / FPS)
      if ((i - n0) % 30 === 0) { const el = (Date.now() - t0) / 1000, per = el / (i - n0 + 1); console.log(`quadro ${i}/${n1}  ${per.toFixed(2)} s/quadro  restante ≈ ${((n1 - i) * per / 60).toFixed(1)} min`) }
    }
    ff.stdin.end(); await new Promise(ok => ff.on('close', ok))
    console.log(mp4)
  }
  await browser.close(); srv.close()
})()
