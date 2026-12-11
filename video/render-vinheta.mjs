// Renderiza vinheta.html (ou PAGE=brinde.html) quadro a quadro e grava um MP4 mudo com exatamente 90 quadros (3 s a 30 fps).
// Uso: node video/render-vinheta.mjs <saida.mp4> <largura> <altura> ["l1=...&l2=...&destaque=...&liquido=...&traco=..."]
//      STILLS="0.5,1.2,2.3" node video/render-vinheta.mjs <prefixo> 1920 1080   (só salva prints nesses segundos)
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs'
import { spawn } from 'node:child_process'
import path from 'node:path'
const dir = path.dirname(new URL(import.meta.url).pathname)
const [out, w, h, query = ''] = process.argv.slice(2)
const FPS = 30
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
const p = await b.newPage({ viewport: { width: Number(w), height: Number(h) } })
p.on('pageerror', e => { console.error('PAGEERROR', e); process.exit(1) })
await p.goto('file://' + path.join(dir, process.env.PAGE || 'vinheta.html') + (query ? '?' + query : ''), { waitUntil: 'load' })
await p.evaluate(() => document.fonts.ready)
const total = Math.round(FPS * await p.evaluate(() => window.TOTAL))
if (process.env.STILLS) {
  for (const s of process.env.STILLS.split(',').map(Number)) { await p.evaluate(f => window.render(f), Math.round(s * FPS)); await p.screenshot({ path: `${out}-${s}.png` }) }
  await b.close(); process.exit(0)
}
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-frames:v', String(total), '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'film', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] })
for (let i = 0; i < total; i++) { await p.evaluate(f => window.render(f), i); const buf = await p.screenshot({ type: 'png' }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)) }
ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close()
console.log(`vídeo: ${out} (${total} quadros, ${(total / FPS).toFixed(2)} s)`)
