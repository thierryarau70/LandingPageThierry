// Gera os Reels da assistência técnica (1080×1920, 30 fps, sem som).
// Uso: node video/assistencia/render.cjs 1            → video/out/assistencia/reel-1.mp4
//      node video/assistencia/render.cjs 1 --quadros  → folha de quadros para conferir
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const { execFileSync } = require('child_process')
const raiz = path.resolve(__dirname, '../..')
const r = process.argv[2] || '1', soQuadros = process.argv.includes('--quadros')
const FPS = 30
const saida = path.join(raiz, 'video/out/assistencia'); fs.mkdirSync(saida, { recursive: true })
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'assist-'))
const logo = fs.readFileSync(path.join(raiz, 'brand/logos/horizontal-on-dark.svg'), 'utf8')
  .replace(/<title>.*?<\/title>/, '').replace(/width="[\d.]+" height="[\d.]+"/, '').replaceAll('fill="#F3F0EA"', 'fill="currentColor"')
;(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } })
  await p.addInitScript(svg => { window.LOGO_SVG = svg }, logo)
  await p.goto('file://' + path.join(__dirname, 'reels.html') + '?r=' + r); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.evaluate(() => window.ajusta())
  const dur = await p.evaluate(() => window.DURACAO)
  const ts = soQuadros ? await p.evaluate(() => [].concat(...Array.from(document.querySelectorAll('.cena')).map((_, i) => i))) : null
  if (soQuadros) {
    const marcas = await p.evaluate(() => { const out = []; let acc = 0; for (const el of document.querySelectorAll('.cena')) out.push(acc), acc += 0; return out })
    const lista = process.argv.find(a => a.startsWith('--t='))?.slice(4).split(',').map(Number) || [0.3, 1.5, 2.5]
    for (const t of lista) { await p.evaluate(t => setTime(t), t); await p.screenshot({ path: path.join(tmp, `q-${String(t).padStart(6, '0')}.png`) }) }
    const fs2 = fs.readdirSync(tmp).sort().map(f => path.join(tmp, f))
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...fs2.flatMap(f => ['-i', f]), '-filter_complex', fs2.map((_, i) => `[${i}]scale=270:480[v${i}]`).join(';') + ';' + fs2.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${fs2.length}:layout=` + fs2.map((_, i) => `${(i % 5) * 270}_${Math.floor(i / 5) * 480}`).join('|') + ':fill=white', path.join(saida, `folha-${r}.jpg`)])
    console.log('folha', path.join(saida, `folha-${r}.jpg`), 'duração', dur)
  } else {
    const n = Math.round(dur * FPS)
    for (let i = 0; i < n; i++) { await p.evaluate(t => setTime(t), i / FPS); await p.screenshot({ path: path.join(tmp, `f${String(i).padStart(4, '0')}.png`) }) }
    const mp4 = path.join(saida, `reel-assistencia-${r}.mp4`)
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4])
    console.log('vídeo', mp4, n, 'quadros', dur, 's')
  }
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true })
})()
