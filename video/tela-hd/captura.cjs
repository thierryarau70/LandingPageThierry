// Grava a navegação real do site em 1920x1080: Chromium com janela (sem barras, modo quiosque) numa tela virtual
// (Xvfb), capturada pelo ffmpeg a 30 fps. Ordem: início → TopCars BV → HM Estética, como na filmagem do celular.
const { chromium } = require('playwright')
const { spawn } = require('node:child_process')
const espera = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const b = await chromium.launch({ headless: false, args: ['--kiosk', '--window-position=0,0', '--window-size=1920,1080',
    '--hide-scrollbars', '--force-dark-mode', '--autoplay-policy=no-user-gesture-required', '--disable-infobars', '--no-first-run', '--password-store=basic'] })
  const ctx = await b.newContext({ viewport: null })
  await ctx.addInitScript(() => { const s = document.createElement('style'); s.textContent = '::-webkit-scrollbar{display:none} html{scrollbar-width:none}'
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s)) })
  const p = await ctx.newPage()
  // aquece o cache das três páginas, para o carregamento gravado ser o do próprio site, não o da rede
  for (const u of ['/topcars', '/hm-estetica', '/']) { await p.goto('https://garagempremium.vercel.app' + u, { waitUntil: 'networkidle' }); await espera(1500) }
  await p.mouse.move(1900, 1070)
  await p.goto('https://garagempremium.vercel.app/', { waitUntil: 'networkidle' }); await espera(2500)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'x11grab', '-draw_mouse', '0', '-framerate', '30', '-video_size', '1920x1080', '-i', ':99.0',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', '-pix_fmt', 'yuv444p', 'captura.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] })
  const t0 = Date.now(), marca = n => console.log(`${n}: ${((Date.now() - t0) / 1000).toFixed(2)} s`)
  await espera(11000)
  marca('clique TopCars'); await p.locator('header a[href="/topcars"]:visible').first().click()
  await espera(10500)
  marca('clique HM'); await p.locator('header a[href="/hm-estetica"]:visible').first().click()
  await espera(10500)
  marca('fim')
  ff.stdin.write('q'); await new Promise(r => ff.on('close', r))
  console.log('url final', p.url())
  await b.close()
})()
