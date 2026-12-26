// Vídeo motion do portfólio: grava a própria página (sites/portfolio-motion) quadro a quadro.
// O relógio do navegador é controlado (page.clock), então GSAP, Lenis, rolagem, CSS e vídeos
// avançam exatamente 1/30 s por quadro: as animações são as mesmas do site, sem gravação de tela.
//
// Uso: NODE_PATH=$(npm root -g) node render.cjs --url http://localhost:8765/ --saida pasta-dos-quadros [--formato vertical] [--de 0 --ate 9999]
// --formato vertical: 1080×1920 para Reels, com o enquadramento de reels.css injetado só na gravação.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const URL = arg('url', 'http://localhost:8765/')
const OUT = arg('saida', path.join(__dirname, 'quadros'))
const FROM = +arg('de', 0), TO = +arg('ate', 1e9)
const FPS = 30
const BEAT = 60 / 125.02 // Kerala, mesma trilha dos vídeos anteriores
const VERT = arg('formato', 'horizontal') === 'vertical'
// layout de computador nos dois casos (acima de 820 px), saída 1920×1080 ou 1080×1920
const [W, H, DSF] = VERT ? [900, 1600, 1.2] : [1440, 810, 4 / 3]

const ease = {
  io3: t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  ioS: t => -(Math.cos(Math.PI * t) - 1) / 2,
  out3: t => 1 - (1 - t) ** 3,
  lin: t => t
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const b = await chromium.launch()
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DSF })
  page.on('pageerror', e => console.error('erro na página:', e.message))
  if (VERT) {
    const extra = fs.readFileSync(path.join(__dirname, 'reels.css'), 'utf8')
    await page.route('**/css/site.css', async r => {
      const res = await r.fetch()
      await r.fulfill({ response: res, body: (await res.text()) + '\n' + extra, headers: { ...res.headers(), 'content-type': 'text/css' } })
    })
  }
  await page.clock.install({ time: new Date('2026-12-25T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-12-25T12:00:01Z')) // relógio parado: só anda quando o script manda
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)

  // Medidas reais da página (ScrollTrigger já montado)
  await page.clock.runFor(50)
  const m = await page.evaluate(() => {
    const st = c => ScrollTrigger.getAll().find(s => s.trigger.classList.contains(c) && s.pin)
    const top = s => document.querySelector(s).getBoundingClientRect().top + scrollY
    // vídeos: carregar inteiros para poder posicionar quadro a quadro
    document.querySelectorAll('video').forEach(v => { v.preload = 'auto'; v.load() })
    return {
      mf: [st('mf').start, st('mf').end], works: [st('works').start, st('works').end],
      proc: [st('process').start, st('process').end], serv: top('.services'), servH: document.querySelector('.services').offsetHeight,
      contact: top('.contact'), end: document.documentElement.scrollHeight - innerHeight
    }
  })
  console.log('medidas', JSON.stringify(m))

  // Roteiro em batidas: [início, fim, de, até, curva, preparo antes do corte (s)]
  const B = n => n * BEAT
  const mfMid = m.mf[0] + (m.mf[1] - m.mf[0]) * 0.42
  const scenes = [
    { t0: B(0), t1: B(12), y0: 0, y1: 0, e: 'lin', pre: 0 }, // abertura: contador, título, foto, telas
    { t0: B(12), t1: B(20), y0: 0, y1: mfMid, e: 'io3', pre: 0 }, // saída da abertura, manifesto sai do desfoque
    { t0: B(20), t1: B(28), y0: mfMid, y1: m.mf[1] - 40, e: 'io3', pre: 0 }, // foto abre e vira o "Sobre mim"
    { t0: B(28), t1: B(52), y0: m.works[0], y1: m.works[1], e: 'ioS', pre: 1.2 }, // galeria 3D
    { t0: B(52), t1: B(60), y0: m.serv - H * (VERT ? 0.3 : 0.55), y1: VERT ? m.serv + m.servH - H * 1.1 : m.serv + H * 1.05, e: VERT ? 'io3' : 'out3', pre: 0.9 }, // o que faço
    { t0: B(60), t1: B(68), y0: m.proc[0], y1: m.proc[1], e: 'io3', pre: 0.9 }, // processo
    { t0: B(68), t1: B(76), y0: m.contact - H * (VERT ? 0.05 : 0.2), y1: m.end, e: 'io3', pre: 0.9 }, // contato → rodapé
    { t0: B(76), t1: B(80), y0: m.end, y1: m.end, e: 'lin', pre: 0 } // assinatura parada
  ]
  const TOTAL = scenes.at(-1).t1
  const N = Math.round(TOTAL * FPS)
  console.log('duração', TOTAL.toFixed(3), 's,', N, 'quadros')

  // Sincroniza animações CSS e vídeos com o relógio controlado
  await page.evaluate(() => {
    const born = new WeakMap()
    window.__sync = async T => {
      for (const a of document.getAnimations()) {
        if (!(a instanceof CSSAnimation)) continue
        if (!born.has(a)) born.set(a, T)
        a.pause(); a.currentTime = (T - born.get(a)) * 1000
      }
      const waits = []
      for (const v of document.querySelectorAll('video')) {
        if (!v.paused) v.pause()
        const fig = v.closest('.wc'), vis = fig && +getComputedStyle(fig).opacity > 0.02 && getComputedStyle(fig).visibility !== 'hidden'
        if (!vis || !v.duration) continue
        const t = T % v.duration
        if (Math.abs(v.currentTime - t) < 0.004) continue
        waits.push(new Promise(r => { v.addEventListener('seeked', r, { once: true }); setTimeout(r, 1500) }))
        v.currentTime = t
      }
      await Promise.race([Promise.all(waits), new Promise(r => setTimeout(r, 2000))])
    }
    window.__scroll = y => { window.scrollTo(0, y); ScrollTrigger.update() }
  })

  let clockMs = 0, sc = -1

  for (let f = 0; f < N; f++) {
    const T = f / FPS
    const k = scenes.findIndex(s => T >= s.t0 - 1e-9 && T < s.t1 - 1e-9)
    const s = scenes[k === -1 ? scenes.length - 1 : k]
    const p = Math.min(1, Math.max(0, (T - s.t0) / (s.t1 - s.t0)))
    const y = s.y0 + (s.y1 - s.y0) * ease[s.e](p)
    if (k !== sc) {
      // corte seco: posiciona e deixa a página assentar fora do vídeo (o relógio é virtual)
      sc = k
      if (s.pre) {
        await page.evaluate(y => __scroll(y), s.y0)
        await page.clock.runFor(Math.round(s.pre * 1000)); clockMs += Math.round(s.pre * 1000)
      }
    }
    // mouse passeando pela abertura (parallax das telas)
    const mx = W * (0.5 + 0.32 * Math.sin(T * 0.9)), my = H * (0.5 + 0.28 * Math.sin(T * 1.3 + 1))
    await page.mouse.move(mx, my)
    await page.evaluate(y => __scroll(y), y)
    { const d = Math.round((f + 1) * 1000 / FPS) - Math.round(f * 1000 / FPS); await page.clock.runFor(d); clockMs += d }
    await page.evaluate(T => __sync(T), clockMs / 1000)
    if (f >= FROM && f <= TO) await page.screenshot({ path: path.join(OUT, `${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 })
    if (f % 60 === 0) console.log('quadro', f, '/', N)
  }
  await b.close()
})()
