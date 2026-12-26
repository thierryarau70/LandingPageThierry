{
const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const WA = 'https://wa.me/5595991432677?text='
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const hasGsap = !!window.gsap
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// Projetos publicados no site oficial (app/data/projects.ts), só os visíveis.
const projects = [
  { name: 'Plataforma Prumo', cat: 'Newsletter automatizada com IA', tags: 'Software · Inteligência · Automação', img: 'prumo', vid: 1, url: 'https://www.plataformaprumo.com.br', tint: '#5a3523' },
  { name: 'Agenda Emi', cat: 'Aplicativo por assinatura para dentistas', tags: 'Software · Inteligência · Design', img: 'agenda-emi', vid: 1, url: 'https://www.agendaemi.com.br', tint: '#4b3f43' },
  { name: 'Rômulo Tuan', cat: 'Landing page para personal trainer', tags: 'Design · Software', img: 'romulo-tuan', vid: 1, url: 'https://personalrt.vercel.app', tint: '#2c3c36' },
  { name: 'Dra. Emile Vitória', cat: 'Site para cirurgiã-dentista', tags: 'Design · Software', img: 'emile', vid: 1, url: 'https://www.draemilevitoria.com.br', tint: '#6b5a52' },
  { name: 'Dra. Louise Reis', cat: 'Site para dentista', tags: 'Design · Software', img: 'louise-reis', vid: 1, url: 'https://www.dralouisereis.com.br', tint: '#6e5446' },
  { name: 'Arouche Moda Íntima', cat: 'Catálogo online com pedido pelo WhatsApp', tags: 'Design · Software', img: 'arouche', vid: 1, url: 'https://www.arouchemodaintima.com.br', tint: '#7a3128' },
  { name: 'Marcos', cat: 'Assistente de IA para convênios federais', tags: 'Software · Inteligência · Automação', img: 'agente-marcos', url: 'https://agentemarcos.maoba.com.br/apresentacao', tint: '#173e60' },
  { name: 'Léo', cat: 'Agente de IA para gestão de demandas', tags: 'Software · Inteligência · Automação', img: 'agente-leo', url: 'https://agenteleo.maoba.com.br', tint: '#3d5776' },
  { name: 'Ás', cat: 'Agente de IA para licitações públicas', tags: 'Software · Inteligência · Automação', img: 'agente-as', url: 'https://agenteas.maoba.com.br', tint: '#3e5266' },
  { name: 'Nexo', cat: 'Plataforma de gestão de frotas e combustível', tags: 'Software · Automação', img: 'nexo-frotas', url: 'https://nexo.maoba.com.br', tint: '#3b4c5e' },
  { name: 'Centro de Isoladas', cat: 'Site e plataforma de estudos para cursinho', tags: 'Design · Software', img: 'isoladas', url: 'https://www.centrodeisoladas.com.br', tint: '#5c5047' },
  { name: 'CW Imports', cat: 'Catálogo online com pedido pelo WhatsApp', tags: 'Design · Software', img: 'cw-imports', vid: 1, url: 'https://cw-imports-catalogo.vercel.app', tint: '#3a3633' }
]
const steps = [
  { t: 'Diagnóstico', d: 'Entendimento das necessidades, objetivos e contexto do negócio.', o: 'Problema e objetivo descritos com clareza' },
  { t: 'Estratégia', d: 'Definição da solução, escopo, arquitetura e direção visual.', o: 'Proposta com escopo, prazo e investimento' },
  { t: 'Construção', d: 'Design, implementação, integrações, validações e acompanhamento.', o: 'Versões para revisão e ajustes' },
  { t: 'Entrega', d: 'Publicação, documentação, orientações e suporte conforme contratação.', o: 'Projeto no ar e orientações de uso' }
]
const needs = ['Landing page', 'Site institucional', 'Sistema sob medida', 'Inteligência artificial', 'Automação', 'Outro']

// ---------- montagem do conteúdo ----------
const N = projects.length
const space = $('#space')
space.innerHTML = projects.map((p, i) => {
  const src = `assets/projetos/${p.img}`
  const media = p.vid
    ? `<video muted loop playsinline preload="none" poster="${src}.webp" aria-label="${esc(p.name)}: site em uso"><source src="${src}.mp4" type="video/mp4"></video>`
    : `<img src="${src}.webp" alt="${esc(p.name)}: primeira dobra" loading="lazy">`
  return `<figure class="wc main" data-i="${i}">${media}<figcaption><b>${esc(p.name)}</b><span>${esc(p.cat)}</span><br><a href="${esc(p.url)}" target="_blank" rel="noopener">Ver projeto →</a></figcaption></figure>`
}).join('')

// cartões satélites: posições fixas (semente), imagens dos outros projetos
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const sats = []
projects.forEach((p, i) => {
  for (let k = 0; k < 3; k++) {
    const side = k % 2 ? 1 : -1
    const other = projects[(i + 3 + k * 4) % N]
    sats.push({ i, x: side * (0.3 + rnd() * 0.16), y: (rnd() - 0.5) * 0.62, dz: 260 + rnd() * 900, img: other.img })
  }
})
space.insertAdjacentHTML('beforeend', sats.map(s => `<figure class="wc sat" aria-hidden="true"><img src="assets/projetos/${s.img}.webp" alt="" loading="lazy"></figure>`).join(''))
const mains = $$('.wc.main'), satEls = $$('.wc.sat')
$('#wTot').textContent = String(N).padStart(2, '0')

$('#track').innerHTML = steps.map((s, i) => `<article class="step"><span class="step-n">${String(i + 1).padStart(2, '0')}</span><h3>${s.t}</h3><p>${s.d}</p><p class="out">Entrega: ${s.o}</p></article>`).join('')
$('#opts').innerHTML = needs.map((n, i) => `<label><input type="checkbox" id="need${i}" name="need" value="${n}"><span>${n}</span></label>`).join('')

// ---------- textos divididos em letras ----------
const split = (el, text) => {
  el.innerHTML = text.split(' ').map(w => `<span class="wd">${[...w].map(c => `<span class="ch">${esc(c)}</span>`).join('')}</span>`).join(' ')
  return el.querySelectorAll('.ch')
}

// ---------- formulário ----------
$('#form').addEventListener('submit', e => {
  e.preventDefault()
  const nome = $('#fNome').value.trim(), contato = $('#fContato').value.trim(), msg = $('#fMsg').value.trim()
  const marcados = $$('#opts input:checked').map(i => i.value)
  const out = $('#formOut')
  out.hidden = false
  if (!nome || !contato) { out.textContent = 'Preencha o seu nome e um e-mail ou WhatsApp para eu poder responder.'; return }
  let text = `Olá, Thierry! Sou ${nome} (${contato}).`
  if (marcados.length) text += ` Preciso de: ${marcados.join(', ')}.`
  if (msg) text += ` ${msg}`
  out.innerHTML = `Mensagem pronta. <a href="${WA + encodeURIComponent(text)}" target="_blank" rel="noopener">Abrir no WhatsApp e enviar →</a>`
})

// ---------- vídeos: só toca o que está à vista ----------
const vids = $$('.wc video')
const playOnly = el => vids.forEach(v => { if (v.closest('.wc') === el) { if (v.paused && !reduce) v.play().catch(() => {}) } else if (!v.paused) v.pause() })

// ---------- sem GSAP (ou movimento reduzido): conteúdo estático ----------
const loader = $('.loader')
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return
  e.target.classList.add('in')
  io.unobserve(e.target)
}), { threshold: 0.35 })
$$('.card').forEach(c => io.observe(c))

const countUp = el => {
  const end = +el.dataset.count
  if (!hasGsap || reduce) { el.textContent = end; return }
  const o = { v: 0 }
  gsap.to(o, { v: end, duration: 1.4, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v) } })
}

if (!hasGsap || reduce) {
  loader?.remove()
  $$('[data-count]').forEach(el => { el.textContent = el.dataset.count })
  $('.sign text').style.fill = '#FF6A2B'
  $$('.fw').forEach(el => split(el, el.textContent))
  const p = projects[0]
  split($('#wName'), p.name)
} else {
  gsap.registerPlugin(ScrollTrigger)

  // rolagem suave
  let lenis = null
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1 })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(t => lenis.raf(t * 1000))
    gsap.ticker.lagSmoothing(0)
  }

  // links internos
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]')
    if (!a) return
    const t = a.getAttribute('href') === '#top' ? document.body : $(a.getAttribute('href'))
    if (!t) return
    e.preventDefault()
    closeMenu()
    lenis ? lenis.scrollTo(t === document.body ? 0 : t, { duration: 1.4 }) : t.scrollIntoView({ behavior: 'smooth' })
  })

  // menu
  const menu = $('#menu'), btn = $('#menuBtn')
  let open = false
  function closeMenu () {
    if (!open) return
    open = false
    btn.setAttribute('aria-expanded', 'false')
    gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'power3.inOut', onComplete: () => { menu.hidden = true } })
    lenis?.start()
  }
  btn.addEventListener('click', () => {
    if (open) return closeMenu()
    open = true
    btn.setAttribute('aria-expanded', 'true')
    menu.hidden = false
    lenis?.stop()
    gsap.timeline()
      .to(menu, { clipPath: 'inset(0 0 0% 0)', duration: 0.7, ease: 'power3.inOut' })
      .from('.menu-links span', { yPercent: 105, duration: 0.6, ease: 'power3.out', stagger: 0.06 }, 0.3)
  })
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu() })

  // abertura
  const intro = gsap.timeline({ paused: true })
  intro.from('.hero-title .ln>span', { yPercent: 112, duration: 1.1, ease: 'power4.out', stagger: 0.12 }, 0.2)
    .from('.hero-photo', { y: 140, opacity: 0, duration: 1.3, ease: 'power3.out' }, 0.15)
    .from('.hf', { scale: 0.3, opacity: 0, duration: 1.1, ease: 'back.out(1.5)', stagger: 0.08 }, 0.45)
    .from('.hero-role, .hero-links, .hero-pillars, .hero-meta p', { y: 18, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06 }, 0.75)
    .to('.sign text', { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, 0.9)
    .to('.sign text', { fill: '#FF6A2B', strokeWidth: 0, duration: 0.6 }, 2.4)
  const cnt = $('.loader-count'), c = { v: 0 }
  gsap.to(c, {
    v: 100, duration: 1.2, ease: 'power2.inOut',
    onUpdate: () => { cnt.textContent = String(Math.round(c.v)).padStart(3, '0') },
    onComplete: () => {
      gsap.to(loader, { yPercent: -100, duration: 0.9, ease: 'power4.inOut', onComplete: () => loader.remove() })
      intro.play()
    }
  })

  // telas sobrevoando: deriva contínua e aleatória em cada cartão
  document.documentElement.classList.add('motion')
  $$('.hcard').forEach(cd => {
    const d = +cd.dataset.d, R = gsap.utils.random
    gsap.set(cd, { '--fx': '0px', '--fy': '0px', '--fr': '0deg', '--fs': 1 })
    const drift = () => gsap.to(cd, {
      '--fx': `${R(-1, 1) * (28 + 34 * d)}px`,
      '--fy': `${R(-1, 1) * (22 + 30 * d)}px`,
      '--fr': `${R(-6, 6)}deg`,
      '--fs': R(0.93, 1.07),
      duration: R(2.4, 4.2), ease: 'sine.inOut', onComplete: drift
    })
    gsap.delayedCall(R(0, 0.8), drift)
  })

  // rodapé e nomes: letras
  const fw = $$('.fw').map(el => split(el, el.textContent))

  const mm = gsap.matchMedia()
  mm.add('(min-width: 821px)', () => {
    // hero: parallax do mouse e saída na rolagem
    const cards = $$('.hcard')
    const onMove = e => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5
      cards.forEach(cd => {
        const d = +cd.dataset.d
        gsap.to(cd, { '--px': `${nx * 80 * d}px`, '--py': `${ny * 56 * d}px`, duration: 1.1, ease: 'power3.out' })
      })
      gsap.to('.hero-photo', { x: nx * -14, duration: 1.4, ease: 'power3.out' })
    }
    addEventListener('mousemove', onMove)
    const ht = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    ht.to('.hero-photo', { yPercent: 12, scale: 1.06, ease: 'none' }, 0)
      .to('.hero-text', { y: -120, opacity: 0.2, ease: 'none' }, 0)
      .to('.hero-meta', { y: -60, opacity: 0, ease: 'none' }, 0)
    cards.forEach((cd, k) => ht.to(cd, { '--sy': `${-340 * +cd.dataset.d}px`, '--x': `${parseFloat(cd.style.getPropertyValue('--x')) * 1.35}vw`, ease: 'none' }, 0))

    // manifesto: palavras saem do desfoque, foto abre e vira o fundo do "Sobre"
    const ws = $$('.mf .w'), photo = $('.mf-photo'), l1 = $('.mf-l1')
    const windowClip = () => {
      const r = l1.getBoundingClientRect(), st = $('.mf-stage').getBoundingClientRect()
      const left = r.width + r.left - st.left + innerWidth * 0.03
      const ww = innerWidth, hh = st.height
      const top = r.top - st.top - r.height * 0.02, bottom = hh - (r.top - st.top + r.height * 0.98)
      return `inset(${top}px ${Math.max(ww * 0.035, 32)}px ${bottom}px ${left}px round 14px)`
    }
    gsap.set(ws, { filter: 'blur(18px)', opacity: 0.1 })
    gsap.set('.about > *', { y: 50, opacity: 0 })
    gsap.set(photo, { clipPath: windowClip, '--shade': 0 })
    gsap.set('.mf-photo img', { scale: 1.35 })
    const stats = $$('.mf [data-count]')
    const sv = stats.map(() => ({ v: 0 }))
    const mt = gsap.timeline({ scrollTrigger: { trigger: '.mf', start: 'top top', end: '+=280%', pin: true, scrub: 0.6, invalidateOnRefresh: true } })
    mt.to(ws, { filter: 'blur(0px)', opacity: 1, ease: 'none', stagger: 0.3, duration: 0.6 }, 0)
      .to('.mf-photo img', { scale: 1.15, ease: 'none', duration: 1.5 }, 0)
      .to({}, { duration: 0.4 })
      .fromTo(photo, { clipPath: windowClip }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', ease: 'power2.inOut', duration: 1.1, immediateRender: false }, 1.9)
      .to('.mf-photo img', { scale: 1, ease: 'power2.inOut', duration: 1.1 }, 1.9)
      .to('.mf-words', { opacity: 0, scale: 0.92, ease: 'power2.in', duration: 0.6 }, 1.9)
      .to(photo, { '--shade': 1, ease: 'none', duration: 0.6 }, 2.5)
      .to('.about > *', { y: 0, opacity: 1, stagger: 0.08, ease: 'power3.out', duration: 0.6 }, 2.6)
    stats.forEach((el, k) => mt.to(sv[k], { v: +el.dataset.count, duration: 0.7, ease: 'power1.out', onUpdate: () => { el.textContent = Math.round(sv[k].v) } }, 2.9))
    mt.to({}, { duration: 0.6 })

    // trabalhos: galeria 3D percorrida pela rolagem
    const D = 1500
    const name = $('#wName')
    let cur = -1
    const lerpHex = (a, b, t) => {
      const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
      const ch = sh => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t)
      return `rgb(${ch(16)},${ch(8)},${ch(0)})`
    }
    const place = (el, x, y, z, ry, p) => {
      const t = z + p * D
      let o = 1
      if (t > 250) o = Math.max(0, 1 - (t - 250) / 380)
      else if (t < -3.2 * D) o = Math.max(0, (t + 4.4 * D) / (1.2 * D))
      el.style.opacity = o.toFixed(3)
      el.style.visibility = o <= 0 ? 'hidden' : 'visible'
      if (o > 0) el.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${t}px) rotateY(${ry}deg)`
    }
    const render = p => {
      const W = innerWidth, H = innerHeight
      mains.forEach((el, i) => place(el, 0, 0, -i * D, 0, p))
      satEls.forEach((el, k) => {
        const s = sats[k]
        place(el, s.x * W, s.y * H, -s.i * D - s.dz, s.x > 0 ? -16 : 16, p)
      })
      const a = Math.min(N - 1, Math.max(0, Math.round(p)))
      const f = Math.floor(p), tt = p - f
      $('.works-bg').style.setProperty('--tint', lerpHex(projects[f].tint, projects[Math.min(N - 1, f + 1)].tint, tt))
      $('#wBar').style.width = `${(p / (N - 1)) * 100}%`
      if (a !== cur) {
        cur = a
        const pr = projects[a]
        gsap.fromTo(split(name, pr.name), { yPercent: 115 }, { yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.018 })
        $('#wCat').textContent = pr.cat
        $('#wTags').textContent = pr.tags
        $('#wIdx').textContent = String(a + 1).padStart(2, '0')
        $('#wLink').href = pr.url
        gsap.fromTo('.works-meta p', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.04 })
        playOnly(mains[a])
      }
    }
    render(0)
    ScrollTrigger.create({
      trigger: '.works', start: 'top top', end: () => `+=${innerHeight * (N - 1) * 0.8}`, pin: true, scrub: true, invalidateOnRefresh: true,
      onUpdate: self => render(self.progress * (N - 1)),
      onToggle: self => { if (!self.isActive) vids.forEach(v => v.pause()); else playOnly(mains[cur]) },
      onRefresh: self => render(self.progress * (N - 1))
    })

    // serviços
    gsap.fromTo('.bt1', { x: '-8vw' }, { x: '4vw', ease: 'none', scrollTrigger: { trigger: '.services', start: 'top bottom', end: 'top top', scrub: true } })
    gsap.fromTo('.bt2', { x: '10vw' }, { x: '-2vw', ease: 'none', scrollTrigger: { trigger: '.services', start: 'top bottom', end: 'top top', scrub: true } })
    gsap.set('.card', { y: 80, opacity: 0 })
    ScrollTrigger.batch('.card', { start: 'top 88%', once: true, onEnter: b => gsap.to(b, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.12 }) })

    // processo: faixa horizontal
    const track = $('#track')
    const dist = () => track.scrollWidth - innerWidth
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.process', start: 'top top', end: () => `+=${dist() + innerHeight * 0.4}`, pin: true, scrub: 0.6, invalidateOnRefresh: true } })
    gsap.to('#pLine', { width: '100%', ease: 'none', scrollTrigger: { trigger: '.process', start: 'top top', end: () => `+=${dist() + innerHeight * 0.4}`, scrub: true, invalidateOnRefresh: true } })
    gsap.from('.step', { y: 120, rotate: 4, opacity: 0, stagger: 0.1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.process', start: 'top 70%' } })

    // contato
    gsap.from('.contact-head > *, .form > *, .contact-side > *', { y: 40, opacity: 0, stagger: 0.05, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.contact', start: 'top 70%' } })

    // ímã nos botões
    const mags = $$('.magnetic')
    const magMove = e => {
      const el = e.currentTarget, r = el.getBoundingClientRect()
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.4, ease: 'power3.out' })
    }
    const magOut = e => gsap.to(e.currentTarget, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,0.4)' })
    mags.forEach(m => { m.addEventListener('mousemove', magMove); m.addEventListener('mouseleave', magOut) })

    return () => {
      removeEventListener('mousemove', onMove)
      mags.forEach(m => { m.removeEventListener('mousemove', magMove); m.removeEventListener('mouseleave', magOut) })
      ;[...mains, ...satEls].forEach(el => { el.style.transform = el.style.opacity = el.style.visibility = '' })
      cur = -1
    }
  })

  mm.add('(max-width: 820px)', () => {
    $$('[data-count]').forEach(el => {
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => countUp(el) })
    })
    const vio = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target
      if (e.isIntersecting) v.play().catch(() => {}); else v.pause()
    }), { threshold: 0.5 })
    vids.forEach(v => { v.preload = 'metadata'; vio.observe(v) })
    gsap.utils.toArray('.card, .step, .wc.main, .about > *').forEach(el => gsap.from(el, { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }))
    return () => vio.disconnect()
  })

  // rodapé: letras sobem
  fw.forEach((chs, k) => gsap.fromTo(chs, { yPercent: 105 }, { yPercent: 0, ease: 'none', stagger: 0.04, scrollTrigger: { trigger: '.foot', start: 'top 95%', end: 'bottom bottom', scrub: 0.6 } }))
  addEventListener('load', () => ScrollTrigger.refresh())
}
}
