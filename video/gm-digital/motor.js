// Motor de animação (cópia do de video/servicos, sem a moldura fixa obrigatória). Tudo é calculado a partir do tempo em window.setTime(segundos): nada de
// transition, animation ou temporizador. Usa BPM, V, LARGURA, ALTURA, TELAS, PASTA_TELAS e as tabelas CAMERAS, CURSOR,
// SONS_EXTRA e EXTRAS definidas no index.html.
const BATIDA = 60 / BPM
const CENAS = [...document.querySelectorAll('.cena')]
let soma = 0
for (const c of CENAS) { c.dataset.ini = soma; soma += Number(c.dataset.dur); c.dataset.fim = soma }
window.DURACAO = soma * BATIDA
window.BPM = BPM
window.CENAS_TEMPOS = CENAS.map(c => ({ id: c.id, ini: Number(c.dataset.ini) * BATIDA, fim: Number(c.dataset.fim) * BATIDA, musica: c.dataset.musica || '', conceito: c.classList.contains('conceito') }))

const limite = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const sair = p => 1 - Math.pow(1 - limite(p), 3)
const vaiEVolta = (p) => { p = limite(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2 }
const pop = (p) => { p = limite(p); const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2) }
const visivel = el => el.getClientRects().length > 0

// Frases: cada palavra vira um item que entra na sua vez
for (const frase of document.querySelectorAll('.palavras')) {
  let b = Number(frase.dataset.b)
  const passo = Number(frase.dataset.passo || 0.4)
  const quebrar = (no, dentroDeEm) => {
    for (const filho of [...no.childNodes]) {
      if (filho.nodeType === 3) {
        const pedaco = document.createDocumentFragment()
        for (const parte of filho.textContent.split(/(\s+)/)) {
          if (!parte) continue
          if (/^\s+$/.test(parte)) { pedaco.append(' '); continue }
          const w = document.createElement('span')
          w.className = 'w'; w.dataset.b = b.toFixed(3); w.dataset.fx = 'palavra'; b += passo
          if (dentroDeEm) { const em = document.createElement('em'); em.textContent = parte; w.append(em) } else w.textContent = parte
          pedaco.append(w)
        }
        filho.replaceWith(pedaco)
      } else if (filho.tagName === 'EM') {
        quebrar(filho, true); filho.replaceWith(...filho.childNodes)
      } else if (filho.tagName !== 'BR') {
        filho.dataset.b = b.toFixed(3); filho.dataset.fx = 'pop'; b += passo
      }
    }
  }
  quebrar(frase, false)
  delete frase.dataset.b
  frase.style.opacity = 1
}

function entre(quadros, b) {
  if (b <= quadros[0][0]) return quadros[0]
  for (let i = 1; i < quadros.length; i++) {
    if (b <= quadros[i][0]) {
      const a = quadros[i - 1], z = quadros[i]
      const p = vaiEVolta((b - a[0]) / (z[0] - a[0]))
      return a.map((v, k) => v + (z[k] - v) * p)
    }
  }
  return quadros.at(-1)
}

// Alvos por seletor viram coordenadas na primeira chamada (com as fontes carregadas e nada transformado)
let CAM = null, CUR = null
function ponto(cena, alvo, dx = 0, dy = 0) {
  if (alvo === 'centro') return [LARGURA / 2 + dx, ALTURA / 2 + dy]
  if (Array.isArray(alvo)) return [alvo[0] * LARGURA + dx, alvo[1] * ALTURA + dy]
  const [sel, fr] = alvo.split('@')
  const [fx, fy] = fr ? fr.split(',').map(Number) : [0.5, 0.5]
  const el = [...cena.querySelectorAll(sel)].find(visivel)
  if (!el) throw new Error(`Alvo "${alvo}" não encontrado na cena ${cena.id}`)
  const r = el.getBoundingClientRect()
  return [r.left + r.width * fx + dx, r.top + r.height * fy + dy]
}
// Títulos com data-cabe="larguraH,larguraV": a fonte diminui até a linha mais longa caber
function ajustarTitulos() {
  for (const el of document.querySelectorAll('[data-cabe]')) {
    const max = Number(el.dataset.cabe.split(',')[V ? 1 : 0])
    const medida = document.createElement('span')
    Object.assign(medida.style, { position: 'absolute', left: 0, top: 0, visibility: 'hidden', whiteSpace: 'nowrap' })
    medida.innerHTML = el.dataset.texto.replace(/\|/g, '<br>') + '<i class="ponto"></i>'
    el.append(medida)
    const atual = parseFloat(getComputedStyle(el).fontSize)
    if (medida.offsetWidth > max) el.style.fontSize = Math.floor(atual * max / medida.offsetWidth) + 'px'
    medida.remove()
  }
}
function resolver() {
  ajustarTitulos()
  CAM = {}; CUR = {}
  for (const cena of CENAS) {
    if (!cena.querySelector('.camera')) continue
    const lista = CAMERAS[cena.id] || [[0, 'centro', 1.05], [Number(cena.dataset.dur), 'centro', 1]]
    CAM[cena.id || cena.dataset.ini] = lista.map(([b, alvo, z, dx, dy]) => [b, ...ponto(cena, alvo, dx, dy), z])
    const cur = CURSOR[cena.id]
    if (cur) CUR[cena.id] = { cliques: cur.cliques, caminho: cur.caminho.map(([b, alvo, dx, dy]) => [b, ...ponto(cena, alvo, dx, dy)]) }
  }
  calcularSons()
}

// Lista de efeitos sonoros (em segundos) tirada dos próprios atributos: o audio.cjs lê window.SONS
function calcularSons() {
  const S = []
  CENAS.forEach((c, i) => {
    const T = b => (Number(c.dataset.ini) + b) * BATIDA
    const add = (b, tipo, extra = {}) => S.push({ t: Math.max(0, T(b)), tipo, ...extra })
    if (i > 0) add(-0.04, 'whoosh', { forte: c.dataset.flash ? 1 : 0 })
    for (const el of c.querySelectorAll('[data-b]')) {
      if (!visivel(el)) continue
      const som = el.dataset.som ?? (el.classList.contains('w') ? 'tick' : el.dataset.fx === 'pop' ? 'pop' : el.dataset.fx === 'fade' ? 'none' : 'swish')
      if (som !== 'none') add(Number(el.dataset.b), som)
    }
    for (const el of c.querySelectorAll('[data-digita]')) {
      if (!visivel(el)) continue
      const txt = el.dataset.digita.replace(/\|/g, ''), b0 = Number(el.dataset.b0), b1 = Number(el.dataset.b1)
      ;[...txt].forEach((ch, k) => { if (ch !== ' ') add(b0 + (b1 - b0) * (k + 0.5) / txt.length, 'tecla') })
    }
    for (const el of c.querySelectorAll('[data-traco]')) {
      if (!visivel(el)) continue
      const [b0, b1] = el.dataset.traco.split(',').map(Number)
      add(b0, 'traco', { dur: (b1 - b0) * BATIDA })
    }
    for (const el of c.querySelectorAll('.revela')) add(Number(el.dataset.r0), 'traco', { dur: (Number(el.dataset.r1) - Number(el.dataset.r0)) * BATIDA, forte: 1 })
    for (const el of c.querySelectorAll('[data-som-liga]')) if (visivel(el)) add(Number(el.dataset.liga), el.dataset.somLiga)
    for (const el of c.querySelectorAll('[data-conta]')) {
      const n = Number(el.dataset.conta), cb = Number(el.dataset.cb), cd = Number(el.dataset.cd)
      for (let k = 1; k <= n; k++) add(cb + cd * (1 - Math.cbrt(1 - k / n)), 'tick')
    }
    if (CURSOR[c.id]) CURSOR[c.id].cliques.forEach(b => add(b, 'clique'))
    for (const [b, tipo, extra] of SONS_EXTRA[c.id] || []) add(b, tipo, extra)
  })
  S.sort((a, b) => a.t - b.t)
  window.SONS = S.filter((s, i) => !S.slice(Math.max(0, i - 6), i).some(o => o.tipo === s.tipo && s.t - o.t < 0.05))
}

const ENTRADAS = {
  cima: e => `translateY(${(1 - e) * 44}px)`,
  baixo: e => `translateY(${(e - 1) * 40}px)`,
  direita: e => `translateX(${(1 - e) * 90}px)`,
  sobe: e => `translateY(${(1 - e) * 105}%)`,            // sobe de dentro de uma .mascara
  'sobe-px': e => `translateY(${(1 - e) * 80}px)`,
  esquerda: e => `translateX(${(e - 1) * 90}px)`,
  fade: () => 'none',
}

function desenharItem(el, lb) {
  const fx = el.dataset.fx || 'cima'
  const p = ((lb - Number(el.dataset.b)) * BATIDA) / Number(el.dataset.d || 0.5)
  let opacidade = sair(p * 1.6)
  if (el.dataset.sai && lb >= Number(el.dataset.sai)) opacidade = 0
  el.style.opacity = opacidade
  let pulso = 1
  if (el.dataset.pulsa && lb > Number(el.dataset.pulsa)) pulso = 1 + 0.045 * Math.pow(1 - (lb % 1), 3)
  if (fx === 'palavra') {
    const e = sair(p)
    el.style.transform = `translateY(${(1 - e) * 0.5}em) rotate(${(1 - e) * 7}deg)`
    el.style.filter = e < 1 ? `blur(${(1 - e) * 10}px)` : 'none'
  } else if (fx === 'pop') el.style.transform = `scale(${(p <= 0 ? 0.6 : 0.6 + 0.4 * pop(p)) * pulso})`
  else el.style.transform = ENTRADAS[fx](sair(p)) + (pulso !== 1 ? ` scale(${pulso})` : '')
}

function desenharCena(cena, t, promessas) {
  const lb = t / BATIDA - Number(cena.dataset.ini)
  const ativa = lb >= 0 && t / BATIDA < Number(cena.dataset.fim)
  cena.style.visibility = ativa ? 'visible' : 'hidden'
  if (!ativa) return
  for (const el of cena.querySelectorAll('[data-b]')) desenharItem(el, lb)
  for (const el of cena.querySelectorAll('[data-digita]')) {
    const texto = el.dataset.digita
    const b0 = Number(el.dataset.b0)
    const p = limite((lb - b0) / (Number(el.dataset.b1) - b0))
    const n = Math.round(texto.length * p)
    const pisca = p >= 1 || p <= 0 ? Math.floor(lb * 2) % 2 === 0 : true
    el.innerHTML = texto.slice(0, n).replace(/ /g, '&nbsp;').replace(/\|/g, '<br>') + `<i class="cursor-texto" style="opacity:${pisca ? 1 : 0}"></i>`
  }
  for (const el of cena.querySelectorAll('[data-conta]')) {
    const p = sair((lb - Number(el.dataset.cb)) / Number(el.dataset.cd))
    el.textContent = String(Math.round(Number(el.dataset.conta) * p)).padStart(Number(el.dataset.pad || 1), '0')
  }
  for (const el of cena.querySelectorAll('[data-liga]')) el.classList.toggle('ligado', lb >= Number(el.dataset.liga))
  for (const el of cena.querySelectorAll('[data-traco]')) {
    const [b0, b1] = el.dataset.traco.split(',').map(Number)
    el.style.strokeDasharray = 1
    el.style.opacity = lb > b0 ? 1 : 0
    el.style.strokeDashoffset = 1 - vaiEVolta((lb - b0) / (b1 - b0))
  }
  for (const el of cena.querySelectorAll('.revela')) {   // revela da esquerda para a direita, com a luz na borda
    const p = vaiEVolta((lb - Number(el.dataset.r0)) / (Number(el.dataset.r1) - Number(el.dataset.r0)))
    el.style.clipPath = `inset(-20% ${(1 - p) * 100}% -20% -20%)`
    const luz = el.querySelector('.luz')
    if (luz) { luz.style.left = p * 100 + '%'; luz.style.opacity = p > 0 && p < 1 ? 1 : 0 }
  }
  for (const img of cena.querySelectorAll('img[data-video]')) {   // telas reais: o quadro da gravação naquele instante
    const nome = img.dataset.video, n = TELAS[nome] || 1
    const seg = Math.max(0, (lb - Number(img.dataset.v0 || 0)) * BATIDA) + Number(img.dataset.ini || 0)
    const src = `${PASTA_TELAS}/${nome}/${String(Math.min(n, Math.floor(seg * 30) + 1)).padStart(4, '0')}.jpg`
    if (img.dataset.atual !== src) { img.dataset.atual = src; img.src = src; promessas.push(img.decode().catch(() => {})) }
  }
  const camera = cena.querySelector('.camera')
  const cam = CAM[cena.id || cena.dataset.ini]
  if (camera && cam) {
    const [, x, y, z] = entre(cam, lb)
    camera.style.transform = `translate(${LARGURA / 2 - x * z}px, ${ALTURA / 2 - y * z}px) scale(${z})`
  }
  const cursor = CUR[cena.id]
  if (cursor) {
    const [, x, y] = entre(cursor.caminho, lb)
    const seta = cena.querySelector('.seta'), anel = cena.querySelector('.clique')
    const ultimo = cursor.cliques.at(-1)
    const perto = Math.min(...cursor.cliques.map(c => Math.abs(lb - c)))
    seta.style.opacity = sair((lb - cursor.caminho[0][0]) * 3) * (lb > ultimo + 1.2 ? 1 - sair((lb - ultimo - 1.2) * 2) : 1)
    seta.style.transform = `translate(${x}px, ${y}px) scale(${1 - 0.18 * Math.max(0, 1 - perto / 0.25)})`
    const desde = Math.min(...cursor.cliques.map(c => (lb >= c ? lb - c : 99))) / 0.9
    anel.style.opacity = desde < 1 ? 1 - desde : 0
    anel.style.transform = `translate(${x + 6}px, ${y + 4}px) scale(${0.3 + sair(desde) * 0.9})`
  }
  EXTRAS[cena.id]?.(cena, lb)
}

const moldura = document.getElementById('moldura'), fol = document.getElementById('fol')
const pontinho = document.getElementById('pontinho'), flash = document.getElementById('flash')
function desenharMoldura(t) {
  if (!moldura) return                 // vídeo sem moldura fixa
  const b = t / BATIDA
  const cena = CENAS.find(c => b >= Number(c.dataset.ini) && b < Number(c.dataset.fim)) || CENAS.at(-1)
  moldura.className = 't-' + ['carbon', 'paper', 'signal'].find(k => cena.classList.contains(k))
  fol.textContent = cena.dataset.fol || ''
  pontinho.style.transform = `translateX(${(LARGURA - 176) * limite(t / window.DURACAO)}px)`
  // a grade se desenha coluna a coluna no começo; o topo e a linha do tempo aparecem em seguida
  document.querySelectorAll('#grade i').forEach((col, k) => { col.style.transform = `scaleY(${sair((b - 0.1 - k * 0.1) / 1.2)})` })
  for (const id of ['topo', 'linha', 'pontinho']) document.getElementById(id).style.opacity = sair((b - 1.2) / 0.8)
  // clarão laranja de um quadro e meio nos cortes marcados com data-flash
  flash.style.visibility = cena.dataset.flash && t - Number(cena.dataset.ini) * BATIDA < 0.05 ? 'visible' : 'hidden'
}

window.setTime = async (t) => {
  if (!CAM) { await document.fonts.ready; resolver() }
  const promessas = []
  desenharMoldura(t)
  for (const cena of CENAS) desenharCena(cena, t, promessas)
  await Promise.all(promessas)
}
