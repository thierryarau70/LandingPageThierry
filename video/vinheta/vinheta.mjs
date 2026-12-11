// Vinheta de quadro: 3 s exatos (90 quadros a 30 fps), em 1920 × 1080 e 1080 × 1920.
// Um ícone em traço fino se desenha, o líquido enche, o título sobe palavra por palavra,
// um reflexo passa pelo ícone e tudo apaga em fade para o preto, pronto para corte seco.
//
//   node video/vinheta/vinheta.mjs video/vinheta/quadros/bora-tomar-um-vinho.json
//   STILLS=1 node video/vinheta/vinheta.mjs <quadro.json>     # só quadros de conferência
//   FORMATOS=1920x1080 node video/vinheta/vinheta.mjs <quadro.json>
//
// Um quadro novo é só um JSON novo em video/vinheta/quadros/ (título, cores e ícone).
// No título, " | " quebra a linha e *palavra* vira o destaque em itálico.
// Saída: video/out/vinheta/<nome>-<largura>x<altura>.mp4
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const dir = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(dir, '../..')
const cfgFile = process.argv[2]
if (!cfgFile) { console.error('Informe o arquivo do quadro, por exemplo video/vinheta/quadros/bora-tomar-um-vinho.json'); process.exit(1) }
const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'))
const C = cfg.cores
const FPS = Number(cfg.fps || 30)
const DUR = Number(cfg.duracao || 3)
const FRAMES = Math.round(FPS * DUR)
const out = path.join(root, 'video/out/vinheta')
fs.mkdirSync(out, { recursive: true })
const fontUrl = f => pathToFileURL(path.join(dir, 'fontes', f)).href
const sans = f => pathToFileURL(path.join(root, 'node_modules/@fontsource-variable/manrope/files', f)).href

// Ícones em traço fino (viewBox 0 0 200 360). Cada traço de "tracos" se desenha em ordem
// ([caminho, início em s, duração em s]); "interior" recebe o líquido, entre "vazio" e "cheio".
const ICONES = {
  taca: {
    tracos: [
      ['M52 22 C47 92 60 150 100 168 C140 150 153 92 148 22', 0.08, 0.72],
      ['M100 168 L100 304', 0.6, 0.3],
      ['M64 314 Q100 302 136 314', 0.78, 0.3]
    ],
    borda: 'M52 22 L148 22',
    interior: 'M52 22 C47 92 60 150 100 168 C140 150 153 92 148 22 Z',
    vazio: 168, cheio: 96
  }
}
const icone = ICONES[cfg.icone || 'taca']
if (!icone) { console.error(`Ícone desconhecido: ${cfg.icone}. Disponíveis: ${Object.keys(ICONES).join(', ')}`); process.exit(1) }

// " | " separa linhas; *texto* marca o destaque
const linhas = cfg.titulo.split('|').map(l => l.trim().split(/\s+/).map(w => w.startsWith('*') ? { t: w.replace(/\*/g, ''), d: true } : { t: w, d: false }))
let wi = 0
const tituloHtml = linhas.map(l => `<span class="ln">${l.map(w => `<span class="m"><span class="w${w.d ? ' d' : ''}" data-i="${wi++}">${w.t}</span></span>`).join('')}</span>`).join('')

const html = (W, H) => {
  const v = H > W
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>
@font-face{font-family:Serif;src:url(${fontUrl('cormorant-garamond-latin-500-normal.woff2')});font-weight:500}
@font-face{font-family:Serif;src:url(${fontUrl('cormorant-garamond-latin-500-italic.woff2')});font-weight:500;font-style:italic}
@font-face{font-family:Sans;src:url(${sans('manrope-latin-wght-normal.woff2')});font-weight:200 800}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${C.fundo}}
#glow{position:absolute;left:50%;top:50%;width:${v ? 1500 : 1700}px;height:${v ? 1500 : 1100}px;transform:translate(-50%,-50%);background:radial-gradient(closest-side,${C.brilho},transparent);opacity:0}
#stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:${v ? 'column' : 'row'};gap:${v ? 90 : 110}px}
#ico{width:${v ? 380 : 330}px;height:auto;overflow:visible;flex:none}
#txt{display:flex;flex-direction:column;align-items:${v ? 'center' : 'flex-start'};text-align:${v ? 'center' : 'left'}}
.rot{font:600 ${v ? 30 : 24}px/1 Sans;letter-spacing:.32em;text-transform:uppercase;color:${C.destaque};margin-bottom:${v ? 34 : 28}px;opacity:0}
h1{font:500 ${v ? 150 : 150}px/1 Serif;letter-spacing:-.015em;color:${C.texto}}
.ln{display:block;white-space:nowrap}
.m{display:inline-block;overflow:hidden;vertical-align:top;padding:0 .03em .16em;margin:0 .19em -.16em 0}.m:last-child{margin-right:0}
.w{display:inline-block;transform:translate3d(0,140%,0)}
.w.d{font-style:italic;color:${C.destaque}}
#rule{height:2px;background:${C.linha};width:${v ? 360 : 300}px;margin-top:${v ? 46 : 40}px;transform:scaleX(0);transform-origin:${v ? '50%' : '0'} 50%}
</style></head><body>
<div id="glow"></div>
<div id="stage">
  <svg id="ico" viewBox="0 0 200 360">
    <defs><clipPath id="cp"><path d="${icone.interior}"/></clipPath></defs>
    <g clip-path="url(#cp)">
      <path id="liq" fill="${C.liquido}"/>
      <path id="sup" fill="none" stroke="${C.superficie}" stroke-width="2.2" stroke-linecap="round"/>
      <rect id="glint" x="-40" y="-20" width="16" height="260" fill="#fff" opacity="0" transform="rotate(18)"/>
    </g>
    ${icone.tracos.map(([d, s, du]) => `<path class="tr" data-s="${s}" data-d="${du}" d="${d}" fill="none" stroke="${C.linha}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
    <path id="rim" d="${icone.borda}" fill="none" stroke="${C.linha}" stroke-width="2.8" stroke-linecap="round" opacity=".55"/>
  </svg>
  <div id="txt">
    ${cfg.rotulo ? `<p class="rot" id="rot">${cfg.rotulo}</p>` : ''}
    <h1>${tituloHtml}</h1>
    <i id="rule"></i>
  </div>
</div>
<script>
const FPS = ${FPS}, DUR = ${DUR}, EMPTY = ${icone.vazio}, FULL = ${icone.cheio}
const $ = id => document.getElementById(id)
const clamp = v => Math.max(0, Math.min(1, v))
const at = (t, s, d) => clamp((t - s) / d)
const expo = p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p))
const inOut = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
const easeIn = p => p * p
const tr = [...document.querySelectorAll('.tr')].map(el => { const l = el.getTotalLength(); el.style.strokeDasharray = l; return { el, l, s: +el.dataset.s, d: +el.dataset.d } })
const rim = $('rim'), LR = rim.getTotalLength()
rim.style.strokeDasharray = LR
const words = [...document.querySelectorAll('.w')]

window.render = (f) => {
  const t = f / FPS
  // brilho de fundo e aproximação lenta da câmera
  $('glow').style.opacity = 0.32 * inOut(at(t, 0, 0.7))
  const push = 0.985 + 0.035 * (t / DUR)
  // contorno do ícone se desenha
  tr.forEach(p => { p.el.style.strokeDashoffset = p.l * (1 - inOut(at(t, p.s, p.d))) })
  rim.style.strokeDashoffset = LR * (1 - inOut(at(t, 0.55, 0.45)))
  // líquido enche com a superfície ondulando
  const fill = inOut(at(t, 0.5, 0.85))
  const lvl = EMPTY + (FULL - EMPTY) * fill
  const amp = fill > 0 ? 1.4 + 5.2 * (1 - fill) : 0
  let wave = ''
  for (let x = 30; x <= 170; x += 4) wave += (x === 30 ? 'M' : 'L') + x + ',' + (lvl + amp * Math.sin(x * 0.055 + t * 6.2)).toFixed(2)
  $('liq').setAttribute('d', fill > 0 ? wave + ' L170,200 L30,200 Z' : '')
  $('sup').setAttribute('d', fill > 0 ? wave : '')
  // reflexo atravessa o ícone
  const g = at(t, 1.85, 0.55)
  $('glint').setAttribute('x', -60 + 260 * inOut(g))
  $('glint').setAttribute('opacity', g > 0 && g < 1 ? (0.16 * Math.sin(Math.PI * g)).toFixed(3) : 0)
  // título palavra por palavra
  words.forEach((w, i) => {
    const k = expo(at(t, 0.78 + i * 0.09, 0.62))
    w.style.transform = 'translate3d(0,' + (140 * (1 - k)) + '%,0)'
  })
  if ($('rot')) $('rot').style.opacity = at(t, 0.7, 0.4)
  $('rule').style.transform = 'scaleX(' + expo(at(t, 1.3, 0.55)) + ')'
  // saída: fade para o preto nos últimos 0,38 s
  const o = 1 - easeIn(at(t, DUR - 0.38, 0.38))
  $('stage').style.opacity = o
  $('stage').style.transform = 'scale(' + push + ')'
  $('glow').style.opacity = parseFloat($('glow').style.opacity) * o
}
</script></body></html>`
}

const formatos = (process.env.FORMATOS || '1920x1080,1080x1920').split(',').map(s => s.split('x').map(Number))
const browser = await chromium.launch()
for (const [W, H] of formatos) {
  const page = path.join(out, `${cfg.nome}-${W}x${H}.html`)
  fs.writeFileSync(page, html(W, H))
  const p = await browser.newPage({ viewport: { width: W, height: H } })
  p.on('pageerror', (e) => { console.error('PAGEERROR', e); process.exit(1) })
  await p.goto(pathToFileURL(page).href, { waitUntil: 'networkidle' })
  await p.evaluate(() => document.fonts.ready)

  if (process.env.STILLS) {
    for (const s of [0.4, 0.9, 1.2, 1.6, 2.1, 2.8]) {
      await p.evaluate(f => window.render(f), Math.round(s * FPS))
      await p.screenshot({ path: path.join(out, `${cfg.nome}-${W}x${H}-still-${s.toFixed(1)}.jpg`), type: 'jpeg', quality: 85 })
    }
    await p.close()
    continue
  }

  const file = path.join(out, `${cfg.nome}-${W}x${H}.mp4`)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-frames:v', String(FRAMES), '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let i = 0; i < FRAMES; i++) {
    await p.evaluate(f => window.render(f), i)
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 })
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r))
  }
  ff.stdin.end()
  await new Promise(r => ff.on('close', r))
  await p.close()
  console.log(`vídeo: ${path.relative(root, file)} (${FRAMES} quadros, ${DUR.toFixed(2)} s, ${FPS} fps)`)
}
await browser.close()
if (process.env.STILLS) console.log(`quadros de conferência em ${path.relative(root, out)}`)
