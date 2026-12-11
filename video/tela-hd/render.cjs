// Fotografa cena.html quadro a quadro (WebGL no Chromium headless) e monta o vídeo.
//   node render.cjs --previa 1,5,9 [--escala 0.5]      → previa/NN.png + previa/folha.jpg
//   node render.cjs                                     → tela-hd.mp4
const { chromium } = require('playwright')
const { spawn, spawnSync } = require('node:child_process')
const http = require('node:http'), fs = require('node:fs'), path = require('node:path')
const arg = (n, p) => { const i = process.argv.indexOf('--' + n); return i < 0 ? p : process.argv[i + 1] }
const AQUI = __dirname, escala = +arg('escala', 1)
const PERMITIDO = [AQUI, '/home/user/LandingPageThierry/video/studio-3d/node_modules/three']
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png' }
const srv = http.createServer((q, r) => {
  const f = path.normalize(decodeURIComponent(q.url.split('?')[0]))
  if (!PERMITIDO.some(p => f.startsWith(p + '/')) || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r)
})
const CFG = JSON.parse(fs.readFileSync(path.join(AQUI, 'cfg.json'), 'utf8'))
CFG.largura = Math.round(1080 * escala); CFG.altura = Math.round(1920 * escala)
CFG.quadros = AQUI + '/quadros/'; CFG.total = fs.readdirSync(path.join(AQUI, 'quadros')).length
srv.listen(0, '127.0.0.1', async () => {
  const porta = srv.address().port
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: CFG.largura, height: CFG.altura } })
  const erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()) })
  await p.addInitScript(c => { window.CFG = c }, CFG)
  await p.goto(`http://127.0.0.1:${porta}${AQUI}/cena.html`)
  await p.waitForFunction(() => window.PRONTO, null, { timeout: 60000 }); await p.evaluate(() => window.PRONTO)
  const dur = await p.evaluate(() => window.DURACAO)
  const foto = async t => { await p.evaluate(s => window.setTime(s), t); return p.screenshot({ type: 'png' }) }
  if (arg('previa')) {
    const pasta = path.join(AQUI, 'previa'); fs.mkdirSync(pasta, { recursive: true })
    for (const f of fs.readdirSync(pasta)) fs.unlinkSync(path.join(pasta, f))
    const ts = arg('previa').split(',').map(Number), t0 = Date.now()
    for (const [i, t] of ts.entries()) fs.writeFileSync(path.join(pasta, String(i + 1).padStart(2, '0') + '.png'), await foto(t))
    console.log(`${ts.length} quadros em ${((Date.now() - t0) / ts.length / 1000).toFixed(2)} s cada; duração ${dur.toFixed(2)} s`)
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(pasta, '??.png'), '-vf', `scale=360:-1,tile=${Math.min(6, ts.length)}x${Math.ceil(ts.length / 6)}`, '-frames:v', '1', path.join(pasta, 'folha.jpg')])
  } else {
    const total = Math.round(dur * 30), saida = path.join(AQUI, 'tela-hd-mudo.mp4')
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', saida], { stdio: ['pipe', 'inherit', 'inherit'] })
    const fim = new Promise(r => ff.on('close', r)), t0 = Date.now()
    for (let i = 0; i < total; i++) {
      const png = await foto(i / 30)
      if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r))
      if (i % 60 === 0) console.log(`quadro ${i}/${total} (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
    }
    ff.stdin.end(); await fim; console.log('→', saida)
  }
  if (erros.length) console.log('ERROS:', [...new Set(erros)].join(' | '))
  await b.close(); srv.close()
})
