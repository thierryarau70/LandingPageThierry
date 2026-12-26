<script setup lang="ts">
// Abertura da página inicial: nome em letra monumental, assinatura desenhada, foto recortada e as telas
// dos projetos publicados sobrevoando em volta (deriva contínua, parallax do mouse e saída na rolagem).
import { site } from '~/data/site'
import { visibleProjects } from '~/data/projects'

// Posição de cada tela em relação ao centro da abertura. d = profundidade (quanto se mexe); far = atrás da foto.
const layout: Record<string, { x: number, y: number, r: number, w: number, d: number, far?: boolean }> = {
  'agenda-emi': { x: -12, y: -31, r: -8, w: 12, d: 1.4 },
  'romulo-tuan': { x: -17, y: 31, r: 6, w: 11, d: 0.8 },
  'prumo': { x: 14, y: -29, r: 7, w: 13, d: 1.8 },
  'louise-reis': { x: 23, y: 7, r: -6, w: 15, d: 1.1 },
  'arouche': { x: 11, y: 30, r: 4, w: 10, d: 0.6 },
  'emile-vitoria': { x: 13, y: -15, r: 3, w: 12, d: 0.35, far: true },
  'agente-leo': { x: -3, y: 15, r: -4, w: 12, d: 0.45, far: true },
  'nexo-frotas': { x: -6, y: -4, r: 5, w: 9, d: 0.3, far: true },
  'agente-marcos': { x: 33, y: -21, r: 5, w: 11, d: 1.3 },
  'agente-as': { x: 30, y: 30, r: -5, w: 11, d: 0.9 },
  'centro-de-isoladas': { x: 21, y: -5, r: -3, w: 10, d: 0.6, far: true },
  'cw-imports': { x: 38, y: -1, r: 7, w: 9, d: 1.5 }
}
const cards = visibleProjects
  .filter(p => layout[p.slug])
  .sort((a, b) => Object.keys(layout).indexOf(a.slug) - Object.keys(layout).indexOf(b.slug))
  .map((p, i) => ({ slug: p.slug, src: p.cover.src, i, ...layout[p.slug]! }))

const instagram = site.social.find(s => s.id === 'instagram')!
const linkedin = site.social.find(s => s.id === 'linkedin')!
const github = site.social.find(s => s.id === 'github')!

const hero = ref<HTMLElement>()
let raf = 0
let io: IntersectionObserver | undefined
let visible = true
const mouse = { x: 0, y: 0, cx: 0, cy: 0 }
const onMove = (e: MouseEvent) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5 }

onMounted(() => {
  const el = hero.value
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const items = [...el.querySelectorAll<HTMLElement>('.hcard')]
  // fases e velocidades próprias para cada tela: o movimento nunca se repete igual entre elas
  const seeds = items.map((_, i) => Array.from({ length: 8 }, (_, k) => Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1))
  const t0 = performance.now()
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!visible) return
    const t = (now - t0) / 1000
    mouse.cx += (mouse.x - mouse.cx) * 0.06
    mouse.cy += (mouse.y - mouse.cy) * 0.06
    const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / el.offsetHeight))
    el.style.setProperty('--p', p.toFixed(4))
    items.forEach((it, i) => {
      const d = cards[i]!.d, s = seeds[i]!
      const fx = Math.sin(t * (0.35 + Math.abs(s[0]!) * 0.3) + s[1]! * 6) * (22 + 26 * d) + Math.sin(t * 0.9 + s[2]! * 6) * 8
      const fy = Math.sin(t * (0.42 + Math.abs(s[3]!) * 0.3) + s[4]! * 6) * (18 + 22 * d) + Math.cos(t * 1.1 + s[5]! * 6) * 6
      const fr = Math.sin(t * 0.5 + s[6]! * 6) * 5
      const fs = 1 + Math.sin(t * 0.6 + s[7]! * 6) * 0.05
      it.style.setProperty('--fx', `${(fx + mouse.cx * 80 * d).toFixed(1)}px`)
      it.style.setProperty('--fy', `${(fy + mouse.cy * 56 * d - 340 * d * p).toFixed(1)}px`)
      it.style.setProperty('--fr', `${fr.toFixed(2)}deg`)
      it.style.setProperty('--fs', fs.toFixed(3))
    })
    el.style.setProperty('--mx', `${(mouse.cx * -14).toFixed(1)}px`)
  }
  raf = requestAnimationFrame(frame)
  io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting })
  io.observe(el)
  window.addEventListener('mousemove', onMove, { passive: true })
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  io?.disconnect()
  window.removeEventListener('mousemove', onMove)
})
</script>

<template>
  <section id="topo" ref="hero" class="hero" aria-labelledby="hero-title">
    <div class="hero-glow" aria-hidden="true" />
    <div class="hero-cards" aria-hidden="true">
      <figure
        v-for="c in cards" :key="c.slug" class="hcard" :class="{ far: c.far }"
        :style="{ '--x': `${c.x}vw`, '--y': `${c.y}vh`, '--r': `${c.r}deg`, '--w': `${c.w}vw`, '--i': c.i }"
      >
        <div class="hf"><img :src="c.src" alt="" width="1200" height="616" decoding="async" :loading="c.i < 5 ? 'eager' : 'lazy'"></div>
      </figure>
    </div>
    <div class="hero-pw">
      <img class="hero-photo" src="/fotos/thierry-recorte.webp" alt="Thierry Araújo, de camisa polo preta, olhando para o alto" width="532" height="1366" fetchpriority="high">
    </div>

    <div class="hero-text">
      <h1 id="hero-title" class="hero-title">
        <span class="ln"><span>THIERRY</span></span>
        <span class="ln"><span>ARAÚJO<span class="dot" aria-hidden="true" /></span></span>
        <span class="sr-only">: {{ site.brand }}, sites, sistemas personalizados e inteligência artificial</span>
        <svg class="sign" viewBox="0 0 520 170" aria-hidden="true"><text x="12" y="120">Thierry</text></svg>
      </h1>
      <p class="hero-role">Desenvolvedor de software<br>e fundador do {{ site.brand }}</p>
      <p class="hero-links">
        <a :href="instagram.url" target="_blank" rel="noopener">Instagram ↗</a>
        <a :href="linkedin.url" target="_blank" rel="noopener">LinkedIn ↗</a>
        <a :href="github.url" target="_blank" rel="noopener">GitHub ↗</a>
      </p>
      <ul class="hero-pillars">
        <li>Design</li><li>Software</li><li>Inteligência</li><li>Automação</li>
      </ul>
    </div>
    <div class="hero-meta">
      <p>Portfólio<br>2026</p>
      <NuxtLink :to="{ path: '/', hash: '#projetos' }" class="hero-scroll">Desliza <span aria-hidden="true">↓</span></NuxtLink>
    </div>
  </section>
</template>

<style>
@font-face { font-family: "Great Vibes"; src: url("/fonts/great-vibes-latin-400-normal.woff2") format("woff2"); font-weight: 400; font-display: swap; }
</style>

<style scoped>
.hero { --pad: var(--gutter); --p: 0; --mx: 0px; position: relative; height: calc(100svh - var(--header-h)); min-height: 36rem; background: var(--color-paper); color: var(--color-carbon); overflow: clip; }
.hero-glow { position: absolute; inset: auto -10% -38% -10%; height: 80%; background: radial-gradient(50% 60% at 50% 100%, #ff6a2b 0%, #ff6a2bb0 30%, #ff6a2b00 72%); pointer-events: none; }

/* foto */
.hero-pw { position: absolute; left: 50%; bottom: 0; z-index: 3; transform: translateX(-46%); }
.hero-photo { height: min(88svh, 1100px); width: auto; max-width: none; filter: drop-shadow(0 30px 40px #0003); transform-origin: 50% 100%; transform: translate(var(--mx), calc(var(--p) * 12%)) scale(calc(1 + var(--p) * 0.06)); animation: photo-in 1.3s var(--ease-brand) 0.1s both; }
@keyframes photo-in { from { opacity: 0; translate: 0 140px; } }

/* telas */
.hero-cards { position: absolute; inset: 0; z-index: 2; }
.hcard { position: absolute; left: 50%; top: 50%; width: var(--w); margin: 0; will-change: transform; transform: translate(-50%, -50%) translate(var(--x), var(--y)) translate3d(var(--fx, 0px), var(--fy, 0px), 0) rotate(calc(var(--r) + var(--fr, 0deg))) scale(var(--fs, 1)); }
.hcard.far { z-index: -1; }
.hf { border-radius: 12px; overflow: hidden; background: #ddd; box-shadow: 0 24px 50px #0d0d0d38; animation: card-in 1.1s cubic-bezier(.34, 1.56, .64, 1) both; animation-delay: calc(0.4s + var(--i) * 0.06s); }
.far .hf { filter: brightness(.92) saturate(.9); box-shadow: 0 16px 34px #0d0d0d30; }
.hf img { display: block; width: 100%; height: auto; aspect-ratio: 1200 / 616; object-fit: cover; }
@keyframes card-in { from { opacity: 0; transform: scale(.3); } }

/* texto */
.hero-text { position: absolute; left: var(--pad); top: 0; bottom: 0; z-index: 4; max-width: 44vw; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; transform: translateY(calc(var(--p) * -120px)); opacity: calc(1 - var(--p) * 0.8); }
.hero-title { position: relative; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: clamp(3.25rem, 7.6vw, 8.25rem); line-height: 0.86; letter-spacing: -0.035em; }
.ln { display: block; overflow: hidden; padding: 0.14em 0 0.04em; margin-top: -0.14em; }
.ln > span { display: block; animation: rise 1.1s var(--ease-brand) both; }
.ln:nth-child(2) > span { animation-delay: 0.12s; }
@keyframes rise { from { transform: translateY(112%); } }
.dot { display: inline-block; width: 0.16em; height: 0.16em; margin-left: 0.06em; background: var(--color-signal); }
.sign { position: absolute; left: 34%; top: 42%; width: clamp(190px, 22vw, 400px); overflow: visible; transform: rotate(-6deg); pointer-events: none; }
.sign text { font: 400 120px "Great Vibes", cursive; fill: transparent; stroke: var(--color-signal); stroke-width: 1.6; stroke-dasharray: 900; stroke-dashoffset: 900; animation: draw 1.8s ease-in-out 0.9s forwards, ink 0.6s ease 2.5s forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
@keyframes ink { to { fill: var(--color-signal); stroke-width: 0; } }
.hero-role { margin: 1.75rem 0 0.6rem; font: 600 0.8125rem/1.5 var(--font-heading); text-transform: uppercase; letter-spacing: 0.04em; }
.hero-links { display: flex; gap: 1rem; margin: 0; font: 600 0.8125rem var(--font-heading); }
.hero-links a { text-decoration: none; border-bottom: 1px solid #0d0d0d40; padding-block: 0.6rem 0.15rem; }
.hero-links a:hover { border-color: var(--color-signal); }
.hero-pillars { display: flex; flex-wrap: wrap; gap: 6px; margin: 1.4rem 0 0; padding: 0; list-style: none; }
.hero-pillars li { font: 600 0.75rem var(--font-heading); padding: 6px 11px; border-radius: 99px; background: var(--color-carbon); color: var(--color-paper); }
.hero-role, .hero-links, .hero-pillars { animation: fade-up 0.7s var(--ease-brand) both; animation-delay: 0.75s; }
.hero-links { animation-delay: 0.82s; }
.hero-pillars { animation-delay: 0.9s; }
@keyframes fade-up { from { opacity: 0; transform: translateY(18px); } }

.hero-meta { position: absolute; right: var(--pad); top: 0; bottom: 0; z-index: 4; display: flex; flex-direction: column; justify-content: space-between; padding: 18vh 0 6vh; text-align: right; font: 500 0.75rem/1.4 var(--font-mono); text-transform: uppercase; opacity: calc(1 - var(--p) * 1.5); }
.hero-meta p { margin: 0; }
.hero-scroll { text-decoration: none; padding: 0.75rem 0; }
.hero-scroll span { display: inline-block; animation: bob 1.6s ease-in-out infinite; }
@keyframes bob { 50% { transform: translateY(5px); } }

@media (width < 52rem) {
  .hero { height: auto; min-height: calc(100svh - var(--header-h)); display: flex; flex-direction: column; }
  .hero-text { order: -1; position: relative; top: auto; bottom: auto; left: auto; max-width: none; padding: 2.5rem var(--pad) 0; }
  .hero-title { font-size: clamp(3rem, 15vw, 5rem); }
  .hero-pillars, .hero-meta { display: none; }
  .hero-pw { position: relative; left: auto; transform: none; margin: 1.25rem auto 0; }
  .hero-photo { height: 60svh; margin: 0 auto; }
  .hero-cards { top: auto; height: 62svh; }
  .hcard { width: calc(var(--w) * 2.3); }
  .hcard:nth-child(1), .hcard:nth-child(3), .hcard:nth-child(n+8) { display: none; }
  .hcard:nth-child(6) { --x: -30vw !important; --y: -14vh !important; }
  .hcard:nth-child(7) { --x: -28vw !important; --y: 12vh !important; }
}
@media (prefers-reduced-motion: reduce) {
  .hero *, .hero *::before { animation: none !important; }
  .sign text { stroke-dashoffset: 0; fill: var(--color-signal); stroke-width: 0; }
}
</style>
