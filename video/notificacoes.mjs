// Reels "Um dia do seu negócio" (1080 × 1920, 30 fps, 17 s): peça para impulsionar no Instagram.
// Uma tela de bloqueio no estilo da marca recebe notificações de exemplo ao longo de um dia;
// depois vêm a frase, os três serviços e a chamada. Sem trilha: publicação impulsionada não pode
// usar música comercial, então a música é escolhida no acervo do próprio Instagram.
//
//   node video/notificacoes.mjs                 # vídeo mudo
//   MUSICA=trilha.mp3 node video/notificacoes.mjs   # com uma trilha livre de direitos
//   STILLS=1 node video/notificacoes.mjs        # só quadros de conferência
//
// As notificações são exemplos genéricos, sem cliente, valor ou resultado real.
// Saída: video/out/notificacoes/reels-notificacoes-thierry-studio.mp4
import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const dir = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(dir, '..')
const out = path.join(dir, 'out/notificacoes')
fs.mkdirSync(out, { recursive: true })

const FPS = 30
const { site } = await import(pathToFileURL(path.join(root, 'app/data/site.ts')).href)
const font = (pkg, f) => pathToFileURL(path.join(root, 'node_modules', pkg, 'files', f)).href
const SITE = site.defaultUrl.replace(/^https?:\/\/(www\.)?/, '')
const HANDLE = site.social[0].handle
const logo = fs.readFileSync(path.join(root, 'brand/logos/primary.svg'), 'utf8').replace(/<title>.*?<\/title>/, '')
  .replace(/width="[\d.]+" height="[\d.]+"/, 'style="display:block;width:100%;height:auto"').replaceAll('fill="#0D0D0D"', 'fill="#F3F0EA"')

// Notificações de exemplo: origem, título, detalhe, hora do dia e instante de entrada (s)
const NOTES = [
  ['Catálogo online', 'Novo pedido recebido', '3 itens · retirada na loja', '08:12', 0.5],
  ['Site', 'Agendamento confirmado', 'Avaliação · quinta-feira, 14h', '09:40', 1.8],
  ['Agente de IA · WhatsApp', 'Prazo vence em 30 dias', 'Aviso enviado ao gestor responsável', '11:05', 3.0],
  ['Sistema', 'Pagamento registrado', 'Baixa automática no financeiro', '14:30', 4.1],
  ['Agente de IA · WhatsApp', 'Demanda recebida', 'O setor confirmou o recebimento', '16:45', 5.1],
  ['Site', 'Novo contato pelo WhatsApp', 'Pedido de orçamento com a mensagem pronta', '19:20', 6.0]
]
const LINES = ['Seu negócio', 'funcionando', 'enquanto', 'você faz', 'outra coisa.']
const SERVICES = [['Sites', 'Landing pages e sites institucionais'], ['Sistemas', 'Sob medida para a sua operação'], ['Agentes de IA', 'No WhatsApp da sua equipe']]
const T = { wipe: 7.65, phrase: 8.0, services: 12.0, end: 14.2, total: 17.0 }

const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(${font('@fontsource-variable/archivo', 'archivo-latin-wght-normal.woff2')});font-weight:100 900}
@font-face{font-family:Grotesk;src:url(${font('@fontsource-variable/space-grotesk', 'space-grotesk-latin-wght-normal.woff2')});font-weight:300 700}
@font-face{font-family:Manrope;src:url(${font('@fontsource-variable/manrope', 'manrope-latin-wght-normal.woff2')});font-weight:200 800}
@font-face{font-family:Mono;src:url(${font('@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal.woff2')});font-weight:500}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;overflow:hidden;background:#0D0D0D}
body{--carbon:#0D0D0D;--paper:#F3F0EA;--orange:#FF6A2B;--graphite:#1C1C1C;--mute:#A1A1A1;font-family:Mono;color:var(--paper)}
.sc{position:absolute;inset:0;display:none;overflow:hidden}
.label{font:500 28px/1.3 Mono;letter-spacing:.08em;text-transform:uppercase}
.display{font:900 100px/.95 Archivo;letter-spacing:-.045em;text-transform:uppercase;white-space:nowrap}
.grid{position:absolute;inset:0 80px;display:grid;grid-template-columns:repeat(6,1fr);pointer-events:none}
.grid i{border-left:1px solid currentColor;opacity:.09}.grid i:last-child{border-right:1px solid currentColor}
.sq{display:inline-block;width:20px;height:20px;background:var(--orange);margin-right:16px;vertical-align:-1px}
.dot{display:inline-block;width:.2em;height:.2em;margin-left:.045em;background:var(--dot,var(--orange))}
/* tela de bloqueio */
#lkTop{position:absolute;left:80px;right:80px;top:236px;display:flex;justify-content:space-between;align-items:center}
#clock{position:absolute;left:74px;top:296px;font:900 250px/.86 Archivo;letter-spacing:-.05em}
#day{position:absolute;right:80px;top:318px;text-align:right;color:var(--mute);font-size:22px}
#dayLine{position:absolute;left:80px;right:80px;top:548px;height:2px;background:var(--paper);opacity:.28}
#dayDot{position:absolute;left:80px;top:540px;width:18px;height:18px;background:var(--orange)}
.note{position:absolute;left:80px;top:604px;width:920px;height:140px;background:var(--graphite);border:1px solid rgba(243,240,234,.28);padding:16px 26px 0 40px;visibility:hidden}
.note b{position:absolute;left:0;top:0;bottom:0;width:12px;background:var(--orange)}
.note .app{display:flex;justify-content:space-between;font:500 21px/1.3 Mono;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.note .tt{font:700 36px/1.1 Grotesk;letter-spacing:-.02em;margin-top:8px;white-space:nowrap}
.note .tx{font:500 25px/1.25 Manrope;color:var(--mute);margin-top:6px;white-space:nowrap}
#lkFoot{position:absolute;left:80px;right:80px;top:1532px;display:flex;justify-content:space-between;color:var(--mute);font-size:22px}
#wipe{position:absolute;inset:0;background:var(--orange);transform-origin:50% 100%;display:none;z-index:9}
/* frase */
#s1{background:var(--orange);color:var(--carbon);--dot:var(--paper)}
#s1 .ln{position:absolute;left:76px;font:900 114px/1 Archivo;letter-spacing:-.045em;text-transform:uppercase;white-space:nowrap}
/* serviços */
.sv{position:absolute;left:80px;right:80px;height:250px;border-top:1px solid rgba(243,240,234,.28);padding-top:26px}
.sv .n{color:var(--orange)}
.sv .w{font:900 112px/1 Archivo;letter-spacing:-.045em;text-transform:uppercase;white-space:nowrap;margin-top:18px;margin-left:-4px}
.sv .d{font:500 30px/1.3 Manrope;color:var(--mute);margin-top:10px}
/* chamada */
#eLogo{position:absolute;left:160px;top:420px;width:760px}
#eTag{position:absolute;left:0;right:0;top:800px;text-align:center;color:var(--mute)}
#eCta{position:absolute;left:80px;right:80px;top:940px;height:190px;background:var(--orange);color:var(--carbon);display:flex;align-items:center;justify-content:space-between;padding:0 44px}
#eCta span{font:700 62px/1 Grotesk;letter-spacing:-.025em}
#eCta svg{width:70px;height:70px}
.row{position:absolute;left:80px;right:80px;height:98px;border-bottom:1px solid rgba(243,240,234,.28);display:flex;align-items:center;justify-content:space-between}
.row span:last-child{font:700 40px/1 Grotesk;letter-spacing:-.02em;text-transform:none}
.row span:first-child{color:var(--mute)}
</style></head><body>

<section class="sc" id="s0">
  <div class="grid"><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <div id="lkTop" class="label"><span><i class="sq"></i>Um dia do seu negócio</span><span style="color:var(--mute)" id="count">00</span></div>
  <div id="clock">07:58</div>
  <div id="day" class="label">Segunda-feira</div>
  <div id="dayLine"></div><div id="dayDot"></div>
  ${NOTES.map(([app, tt, tx, hh], i) => `<div class="note" id="n${i}"><b></b><p class="app"><span>${app}</span><span>${hh}</span></p><p class="tt">${tt}</p><p class="tx">${tx}</p></div>`).join('')}
  <div id="lkFoot" class="label"><span>Notificações de exemplo</span><span>${HANDLE}</span></div>
  <div id="wipe"></div>
</section>

<section class="sc" id="s1">
  ${LINES.map((l, i) => `<p class="ln" id="l${i}" style="top:${500 + i * 122}px">${l.endsWith('.') ? l.slice(0, -1) + '<span class="dot"></span>' : l}</p>`).join('')}
</section>

<section class="sc" id="s2">
  <div class="grid"><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <p class="label" style="position:absolute;left:80px;top:300px"><i class="sq"></i>O que eu faço</p>
  ${SERVICES.map(([w, d], i) => `<div class="sv" id="v${i}" style="top:${420 + i * 300}px"><p class="label n">0${i + 1}</p><p class="w">${w}<span class="dot"></span></p><p class="d">${d}</p></div>`).join('')}
</section>

<section class="sc" id="s3">
  <div class="grid"><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <div id="eLogo">${logo}</div>
  <p id="eTag" class="label">${site.tagline}</p>
  <div id="eCta"><span>Chame no WhatsApp</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="square"><path d="M5 19 19 5M8 5h11v11"/></svg></div>
  <div class="row label" id="r0" style="top:1190px"><span>Instagram</span><span>${HANDLE}</span></div>
  <div class="row label" id="r1" style="top:1288px"><span>Site</span><span>${SITE}</span></div>
</section>

<script>
const FPS = ${FPS}, NOTES = ${JSON.stringify(NOTES.map(n => ({ hh: n[3], t: n[4] })))}, T = ${JSON.stringify(T)}
window.TOTAL = T.total
const $ = id => document.getElementById(id)
const clamp = v => Math.max(0, Math.min(1, v))
const expo = p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p))
const at = (t, start, dur = 1) => clamp((t - start) / dur)
const vis = (el, on) => { el.style.visibility = on ? 'visible' : 'hidden' }
const STEP = 152 // altura do cartão + intervalo

window.render = (f) => {
  const t = f / FPS
  const scene = t < T.phrase ? 0 : t < T.services ? 1 : t < T.end ? 2 : 3
  for (let i = 0; i < 4; i++) $('s' + i).style.display = i === scene ? 'block' : 'none'

  if (scene === 0) {
    const arrived = NOTES.filter(n => t >= n.t).length
    $('count').textContent = String(arrived).padStart(2, '0')
    // relógio: troca a hora a cada notificação, com um pequeno salto
    const last = arrived ? NOTES[arrived - 1] : null
    $('clock').textContent = last ? last.hh : '07:58'
    const k = last ? expo(at(t, last.t, 0.3)) : 1
    $('clock').style.transform = 'translate3d(0,' + (-22 * (1 - k)) + 'px,0)'
    $('clock').style.opacity = 0.35 + 0.65 * k
    // linha do dia
    $('dayDot').style.transform = 'translate3d(' + (902 * clamp((t - 0.3) / (NOTES[NOTES.length - 1].t + 0.6))) + 'px,0,0)'
    NOTES.forEach((n, i) => {
      const el = $('n' + i)
      vis(el, t >= n.t)
      if (t < n.t) return
      // desce um degrau a cada notificação mais nova
      let down = 0
      for (let j = i + 1; j < NOTES.length; j++) down += expo(at(t, NOTES[j].t, 0.42)) * STEP
      const k = expo(at(t, n.t, 0.42))
      el.style.transform = 'translate3d(0,' + (down - 70 * (1 - k)) + 'px,0) scale(' + (0.965 + 0.035 * k) + ')'
      const slot = down / STEP
      el.style.opacity = Math.min(at(t, n.t, 0.14), 1 - 0.09 * slot)
      el.firstElementChild.style.opacity = i + 1 < NOTES.length ? 1 - at(t, NOTES[i + 1].t, 0.3) : 1
      el.style.borderColor = slot < 0.5 ? 'rgba(243,240,234,.5)' : 'rgba(243,240,234,.28)'
    })
    const w = $('wipe')
    w.style.display = t >= T.wipe ? 'block' : 'none'
    w.style.transform = 'scaleY(' + expo(at(t, T.wipe, T.phrase - T.wipe)) + ')'
  }

  if (scene === 1) {
    for (let i = 0; i < ${LINES.length}; i++) {
      const start = T.phrase + 0.08 + i * 0.4
      const el = $('l' + i)
      vis(el, t >= start)
      el.style.clipPath = 'inset(-10% ' + (100 - 100 * expo(at(t, start, 0.36))) + '% -10% 0)'
    }
  }

  if (scene === 2) {
    for (let i = 0; i < ${SERVICES.length}; i++) {
      const start = T.services + 0.1 + i * 0.5
      const el = $('v' + i)
      vis(el, t >= start)
      const k = expo(at(t, start, 0.35))
      el.querySelector('.w').style.transform = 'translate3d(' + (-60 * (1 - k)) + 'px,0,0)'
      el.querySelector('.d').style.opacity = at(t, start + 0.15, 0.25)
    }
  }

  if (scene === 3) {
    const k = expo(at(t, T.end, 0.5))
    $('eLogo').style.clipPath = 'inset(0 ' + (100 - 100 * k) + '% 0 0)'
    vis($('eTag'), t >= T.end + 0.45)
    const c = expo(at(t, T.end + 0.7, 0.45))
    vis($('eCta'), t >= T.end + 0.7)
    $('eCta').style.transform = 'translate3d(0,' + (60 * (1 - c)) + 'px,0)'
    vis($('r0'), t >= T.end + 1.1)
    vis($('r1'), t >= T.end + 1.3)
  }
}
</script></body></html>`

const page = path.join(out, 'notificacoes.html')
fs.writeFileSync(page, html)

const browser = await chromium.launch()
const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
p.on('pageerror', (e) => { console.error('PAGEERROR', e); process.exit(1) })
await p.goto(pathToFileURL(page).href, { waitUntil: 'networkidle' })
await p.evaluate(() => document.fonts.ready)
const total = Math.round(FPS * T.total)

if (process.env.STILLS) {
  const times = process.env.STILLS === '1' ? [0.3, 0.9, 3.4, 7.4, 7.8, 9.0, 11.5, 13.6, 16.5] : process.env.STILLS.split(',').map(Number)
  for (const s of times) {
    await p.evaluate(f => window.render(f), Math.round(s * FPS))
    await p.screenshot({ path: path.join(out, `still-${s.toFixed(1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 80 })
  }
  await browser.close()
  console.log(`quadros de conferência em ${path.relative(root, out)}`)
  process.exit(0)
}

const silent = path.join(out, 'notificacoes-mudo.mp4')
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] })
for (let i = 0; i < total; i++) {
  await p.evaluate(f => window.render(f), i)
  const buf = await p.screenshot({ type: 'jpeg', quality: 93 })
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r))
}
ff.stdin.end()
await new Promise(r => ff.on('close', r))
await browser.close()

const final = path.join(out, 'reels-notificacoes-thierry-studio.mp4')
if (process.env.MUSICA) {
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-ss', String(process.env.INICIO || 0), '-i', process.env.MUSICA, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-af', `afade=t=in:d=0.3,afade=t=out:st=${T.total - 1.5}:d=1.5`, '-t', String(T.total), final], { stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status ?? 1)
} else {
  fs.copyFileSync(silent, final)
}
console.log(`vídeo: ${path.relative(root, final)} (${T.total.toFixed(2)} s${process.env.MUSICA ? ', com trilha' : ', mudo'})`)
