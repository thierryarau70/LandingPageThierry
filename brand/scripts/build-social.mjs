// Gera os templates de Instagram e a proposta comercial em PNG (brand/social).
// Uso: node brand/scripts/build-social.mjs            → gera tudo
//      node brand/scripts/build-social.mjs posts      → só as peças cujo caminho contém "posts"
//
// Requisitos: Node 22.18+ (importa os .ts de app/data direto) e Playwright com Chromium.
// Para editar: os textos ficam nos blocos "PEÇAS" abaixo; projetos e serviços vêm de app/data.
// Depois de editar, rode o script de novo. Nada aqui publica ou altera o Instagram.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MODULAR, poly, symbol, wordmark } from './geometry.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const out = path.join(root, 'brand/social')
const file = p => pathToFileURL(path.join(root, p)).href

const { findProject } = await import(file('app/data/projects.ts'))
const { services } = await import(file('app/data/services.ts'))
const { site } = await import(file('app/data/site.ts'))
const { processSteps, differentials } = await import(file('app/data/process.ts'))

const SITE = 'thierrystudio.com.br'
const HANDLE = site.social[0].handle
const WHATSAPP = site.contact.whatsappLabel
const COORDS = site.location.coords.label
const BIO = ['Estúdio de engenharia digital de Thierry Araújo', 'Sites • Sistemas • Automações com IA', 'Tecnologia sob medida para empresas.', 'Inicie seu projeto ↓']
const PROFILE_NAME = 'THIERRY. Studio · Sites, Sistemas e IA'

// ---- Base: fontes, tokens e elementos do sistema gráfico -------------------------------------
const font = (family, pkg, f, weight) =>
  `@font-face{font-family:"${family}";src:url("${file(`node_modules/${pkg}/files/${f}`)}") format("woff2");font-weight:${weight};font-display:block}`
const FONTS = [
  font('Archivo', '@fontsource-variable/archivo', 'archivo-latin-wght-normal.woff2', '100 900'),
  font('Space Grotesk', '@fontsource-variable/space-grotesk', 'space-grotesk-latin-wght-normal.woff2', '300 700'),
  font('Manrope', '@fontsource-variable/manrope', 'manrope-latin-wght-normal.woff2', '200 800'),
  font('IBM Plex Mono', '@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2', '400'),
  font('IBM Plex Mono', '@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal.woff2', '500')
].join('\n')

const css = (w, h, m) => `${FONTS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${w}px;height:${h}px}
body{position:relative;overflow:hidden;font-family:Manrope,sans-serif;font-weight:500;-webkit-font-smoothing:antialiased;
  background:var(--bg);color:var(--ink);padding:${m}px;display:flex;flex-direction:column;--m:${m}px}
.carbon{--bg:#0D0D0D;--ink:#F3F0EA;--mute:#A1A1A1;--rule:rgba(243,240,234,.34);--hair:rgba(243,240,234,.08);--dot:#FF6A2B;--soft:#1C1C1C;--accent:#FF6A2B}
.paper{--bg:#F3F0EA;--ink:#0D0D0D;--mute:#55524C;--rule:#0D0D0D;--hair:rgba(13,13,13,.1);--dot:#FF6A2B;--soft:#E4E0D8;--accent:#A83C0C}
.signal{--bg:#FF6A2B;--ink:#0D0D0D;--mute:#3B1503;--rule:#0D0D0D;--hair:rgba(13,13,13,.16);--dot:#F3F0EA;--soft:#E85A1E;--accent:#0D0D0D}
.cols{position:absolute;inset:0 var(--m);pointer-events:none;background:repeating-linear-gradient(to right,var(--hair) 0 1px,transparent 1px calc((100% - 1px)/6))}
body>*:not(.cols):not(.abs){position:relative}
.abs{position:absolute}
.display{font-family:Archivo,sans-serif;font-weight:900;text-transform:uppercase;letter-spacing:-.045em;line-height:.97}
.display .l{display:block;white-space:nowrap}
.fit{width:max-content;max-width:none}
.head{font-family:"Space Grotesk",sans-serif;font-weight:700;letter-spacing:-.02em;line-height:1.12}
.label{font-family:"IBM Plex Mono",monospace;font-weight:500;text-transform:uppercase;letter-spacing:.08em;font-size:21px;line-height:1.3}
.mute{color:var(--mute)}
.dot{display:inline-block;width:.2em;height:.2em;margin-left:.045em;background:var(--dot)}
.sq{display:inline-block;width:14px;height:14px;background:var(--dot);margin-right:16px}
.bar{display:flex;align-items:center;justify-content:space-between;gap:24px}
.bar.top{border-bottom:1px solid var(--rule);padding-bottom:20px}
.bar.bottom{border-top:1px solid var(--rule);padding-top:22px}
.bar span{display:flex;align-items:center}
.grow{flex:1;min-height:0}
.rule-t{border-top:1px solid var(--rule)}
.rule-b{border-bottom:1px solid var(--rule)}
.hatch{background-image:repeating-linear-gradient(-45deg,var(--ink) 0 2px,transparent 2px 15px)}
.shot{display:block;width:100%;height:100%;object-fit:cover;object-position:top center}
.shot.w{height:auto}
.frame{border:1px solid var(--rule);background:var(--soft);overflow:hidden}
.tb{border:1px solid var(--rule);font-family:"Space Grotesk",sans-serif;font-weight:600}
.tb div{display:grid;grid-template-columns:var(--tbw,30%) 1fr;border-bottom:1px solid var(--rule)}
.tb div:last-child{border-bottom:0}
.tb dt{padding:.75em .9em;border-right:1px solid var(--rule);display:flex;align-items:center;font-family:"IBM Plex Mono",monospace;font-weight:500;text-transform:uppercase;letter-spacing:.08em;font-size:.72em;color:var(--mute)}
.tb dd{padding:.62em .9em}
.arrow{display:inline-block;width:1em;height:1em;vertical-align:-.12em}
.reg{position:absolute!important;width:26px;height:26px;background:linear-gradient(var(--mute),var(--mute)) center/100% 1.5px no-repeat,linear-gradient(var(--mute),var(--mute)) center/1.5px 100% no-repeat;opacity:.7}
`

const svg = (w, h, body, style) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" style="display:block;${style}">${body}</svg>`
// Assinatura THIERRY. STUDIO (versão horizontal), lida do arquivo vetorial oficial
const lockupSvg = fs.readFileSync(path.join(root, 'brand/logos/horizontal.svg'), 'utf8').replace(/<title>.*?<\/title>/, '')
const logo = (height = 30, ink = 'currentColor') =>
  lockupSvg.replace(/width="[\d.]+" height="[\d.]+"/, `style="display:block;height:${height}px;width:auto"`).replaceAll('fill="#0D0D0D"', `fill="${ink}"`).replace('fill="#FF6A2B"', 'style="fill:var(--dot)"')
const mark = (height = 120, ink = 'currentColor', dot = 'var(--dot)') => {
  const s = symbol()
  return svg(s.width, s.height, `<path fill="${ink}" d="${s.d}"/><rect x="${s.dot.x}" y="${s.dot.y}" width="${s.dot.size}" height="${s.dot.size}" style="fill:${dot}"/>`, `height:${height}px;width:auto`)
}
const mosaic = (size = 260, dark = 'var(--soft)', signal = '#FF6A2B') =>
  svg(100, 100, `<path style="fill:${dark}" d="${MODULAR.dark.map(c => poly(c)).join('')}"/><path style="fill:${signal}" d="${poly(MODULAR.signal)}"/>`, `width:${size}px;height:${size}px`)
const ARROWS = { right: 'M2 12h19M13 4l8 8-8 8', up: 'M5 19 19 5M8 5h11v11', down: 'M12 2v19M4 13l8 8 8-8' }
const arrow = (dir = 'right') => `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="${ARROWS[dir]}"/></svg>`
const dot = '<span class="dot"></span>'
// Título em linhas. Linhas terminadas em "." recebem o ponto quadrado. `fit` = tamanho máximo (px):
// o script reduz a fonte até a linha mais larga caber na largura disponível.
const title = (lines, fit, { tag = 'h1', ratio = 1, style = '' } = {}) =>
  `<${tag} class="display fit" data-fit="${fit}" data-ratio="${ratio}" style="${style}">${lines.map(l => `<span class="l">${l.endsWith('.') ? l.slice(0, -1) + dot : l}</span>`).join('')}</${tag}>`
const top = (left, right) => `<header class="bar top label"><span><i class="sq"></i>${left}</span><span class="mute">${right}</span></header>`
const bottom = (right = SITE, h = 30) => `<footer class="bar bottom label">${logo(h)}<span class="mute">${right}</span></footer>`
const tb = (rows, style = '') => `<dl class="tb" style="${style}">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
const img = (p, cls = '') => `<img class="shot ${cls}" src="${file('public' + p)}" alt="">`
const doc = (w, h, theme, body, { m = 64, grid = true } = {}) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${css(w, h, m)}</style></head><body class="${theme}">${grid ? '<div class="cols"></div>' : ''}${body}</body></html>`
const domain = url => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')
const esc = s => s.replace(/&/g, '&amp;')

const POST = [1080, 1350]
const STORY = [1080, 1920]
const pieces = []
const add = (name, [w, h], html, opts = {}) => pieces.push({ name, w, h, html, ...opts })

// =============================== PEÇAS ========================================================

// ---- Post institucional (com variações de título, tema e composição) -------------------------
function institutional({ n, theme, lines, fit = 180, art = 'mosaic', kicker = 'Engenharia digital', flip = false }) {
  const arts = {
    mosaic: mosaic(flip ? 400 : 240),
    mark: `<div class="frame" style="width:290px;height:290px;display:grid;place-items:center;background:transparent">${mark(150)}</div>`,
    hatch: `<div style="display:flex;gap:12px"><div class="hatch" style="width:140px;height:290px;border:1px solid var(--rule)"></div><div style="width:140px;height:140px;background:#FF6A2B;align-self:flex-end"></div></div>`,
    diagram: `<div style="display:flex;align-items:center" class="label">
      <span style="border:1px solid var(--rule);padding:26px 24px">Design</span><i style="width:40px;height:1px;background:var(--rule)"></i>
      <span style="background:var(--ink);color:var(--bg);padding:27px 24px">Software</span><i style="width:40px;height:1px;background:var(--rule)"></i>
      <span style="border:1px solid var(--rule);padding:26px 24px">IA</span></div>`
  }
  const sign = `<div>
      <p class="head" style="font-size:44px">Design. Software.<br>Inteligência.</p>
      <p style="font-size:26px;line-height:1.45;margin-top:18px;max-width:500px" class="mute">Sites, sistemas personalizados e soluções com inteligência artificial para empresas.</p>
    </div>`
  const body = flip
    ? `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:40px">${sign}${arts[art]}</div>${title(lines, fit)}`
    : `${title(lines, fit)}<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">${sign}${arts[art]}</div>`
  return doc(...POST, theme, `
    ${top(kicker, `Nº ${n}`)}
    <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:50px 0 44px">${body}</main>
    ${bottom(COORDS)}`)
}
add('posts/institucional-01.png', POST, institutional({ n: '01', theme: 'carbon', lines: ['Seu', 'negócio', 'merece', 'mais que', 'um site.'], fit: 154, art: 'mosaic' }))
add('posts/institucional-02.png', POST, institutional({ n: '06', theme: 'paper', lines: ['Da ideia', 'à', 'engenharia.'], fit: 190, art: 'mosaic', flip: true }))
add('posts/institucional-03.png', POST, institutional({ n: '07', theme: 'carbon', lines: ['Tecnologia', 'para', 'negócios', 'reais.'], fit: 170, art: 'hatch' }))
add('posts/institucional-04.png', POST, institutional({ n: '09', theme: 'carbon', lines: ['Design', 'não é', 'decoração.'], fit: 190, art: 'diagram', flip: true }))

// ---- Apresentação de projeto ------------------------------------------------------------------
function projectPost({ n, slug, theme = 'paper', shot = 'desktop' }) {
  const p = findProject(slug)
  const image = shot === 'cover' ? p.cover.src : p.desktop[0].src
  return doc(...POST, theme, `
    ${top('Projeto no ar', `Nº ${n}`)}
    <main class="grow" style="display:flex;flex-direction:column;padding-top:34px">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:26px">
        <p class="label" style="max-width:560px">${esc(p.category)}</p>
        <p class="label mute">${p.pillars.join(' + ')}</p>
      </div>
      <figure class="frame" style="height:640px;margin-right:calc(var(--m) * -1);border-right:0">${img(image)}</figure>
      <p class="label mute" style="display:flex;justify-content:space-between;margin-top:14px"><span>Fig. 01</span><span>${domain(p.url)}</span></p>
      <div class="grow" style="display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:36px">
        ${title([esc(p.name) + '.'], 104, { tag: 'h1' })}
        <p style="font-size:28px;line-height:1.42;margin-top:22px;max-width:900px" class="mute">${esc(p.summary)}</p>
      </div>
    </main>
    ${bottom(`${p.status} · ${SITE}`)}`)
}
add('posts/projeto-01.png', POST, projectPost({ n: '04', slug: 'prumo' }))
add('posts/projeto-02.png', POST, projectPost({ n: '08', slug: 'emile-vitoria' }))

// ---- Anúncio de serviços (a única peça inteira em laranja do feed) ----------------------------
add('posts/servico-01.png', POST, doc(...POST, 'signal', `
  ${top('Serviços', 'Nº 05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:50px 0 40px">
    ${title(['Software', 'que resolve.'], 170)}
    <ol style="list-style:none" class="rule-t">
      ${services.map(s => `<li class="rule-b" style="display:grid;grid-template-columns:90px 1fr auto;align-items:center;padding:27px 0"><span class="label">${s.number}</span><span class="head" style="font-size:50px">${s.title}</span><span style="font-size:30px">${arrow('up')}</span></li>`).join('')}
    </ol>
    <p class="label" style="display:flex;justify-content:space-between"><span>Inicie seu projeto — link na bio</span><span>${HANDLE}</span></p>
  </main>
  ${bottom(SITE)}`))

// ---- Carrossel educativo: o que um agente de IA faz (4 slides) --------------------------------
const flow = `<div class="label" style="display:flex;align-items:center">
  <span style="border:1px solid var(--rule);padding:26px 26px">01 Entende</span><i style="flex:1;height:1px;background:var(--rule);position:relative"><b style="position:absolute;left:calc(50% - 7px);top:-7px;width:14px;height:14px;background:#FF6A2B"></b></i>
  <span style="background:var(--ink);color:var(--bg);padding:27px 26px">02 Decide</span><i style="flex:1;height:1px;background:var(--rule);position:relative"><b style="position:absolute;left:calc(50% - 7px);top:-7px;width:14px;height:14px;background:#FF6A2B"></b></i>
  <span style="border:1px solid var(--rule);padding:26px 26px">03 Executa</span></div>`
add('posts/carrossel-agente-ia-01.png', POST, doc(...POST, 'paper', `
  ${top('Guia rápido — inteligência artificial', '01/04')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['O que um', 'agente de IA', 'faz.'], 160)}
    <div>
      <p class="head" style="font-size:46px;max-width:820px">Não é o robô do “digite 1 para falar com um atendente”.</p>
      <div style="margin-top:44px">${flow}</div>
    </div>
    <p class="label" style="display:flex;justify-content:flex-end;align-items:center;gap:14px">Arraste ${arrow('right')}</p>
  </main>
  ${bottom(HANDLE)}`))

const steps3 = [
  ['Entende', 'o que o cliente pediu, em linguagem comum.'],
  ['Decide', 'o que precisa ser feito para resolver.'],
  ['Executa', 'a tarefa sozinho, a qualquer hora.']
]
add('posts/carrossel-agente-ia-02.png', POST, doc(...POST, 'carbon', `
  ${top('Como funciona', '02/04')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:46px 0 40px">
    <p class="head" style="font-size:52px;max-width:860px">Um agente de IA faz três coisas, em sequência.</p>
    <ol style="list-style:none" class="rule-t">
      ${steps3.map(([a, b], i) => `<li class="rule-b" style="display:grid;grid-template-columns:280px 1fr;align-items:center;padding:48px 0">
        <span class="display" style="font-size:180px;line-height:.8">0${i + 1}</span>
        <span><span class="display" style="font-size:78px;display:block">${a}${dot}</span><span style="font-size:32px;line-height:1.35;display:block;margin-top:12px" class="mute">${b}</span></span></li>`).join('')}
    </ol>
    <p class="label" style="display:flex;justify-content:flex-end;align-items:center;gap:14px">Arraste ${arrow('right')}</p>
  </main>
  ${bottom(HANDLE)}`))

const cases3 = [
  ['23h', 'Um cliente pede horário.', 'O agente confere a agenda, marca e manda a confirmação.'],
  ['WhatsApp', 'Chega um pedido.', 'O agente monta o orçamento e responde na hora.'],
  ['Fim do dia', 'Você abre o celular.', 'Recebe um resumo dos atendimentos e de quem precisa de retorno.']
]
add('posts/carrossel-agente-ia-03.png', POST, doc(...POST, 'paper', `
  ${top('Na prática', '03/04')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:50px 0 40px">
    ${title(['Na prática.'], 150)}
    <div class="rule-t">
      ${cases3.map(([k, a, b]) => `<div class="rule-b" style="display:grid;grid-template-columns:250px 1fr;gap:24px;padding:46px 0;align-items:start">
        <p class="label" style="display:flex;align-items:center;padding-top:10px"><i class="sq"></i>${k}</p>
        <div><p class="head" style="font-size:50px">${a}</p><p style="font-size:32px;line-height:1.38;margin-top:12px" class="mute">${b}</p></div></div>`).join('')}
    </div>
    <p class="label" style="display:flex;justify-content:flex-end;align-items:center;gap:14px">Arraste ${arrow('right')}</p>
  </main>
  ${bottom(HANDLE)}`))

add('posts/carrossel-agente-ia-04.png', POST, doc(...POST, 'carbon', `
  ${top('Sob medida', '04/04')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Menos', 'processos', 'manuais.', 'Mais', 'inteligência.'], 128)}
    <div style="display:grid;grid-template-columns:1fr 330px;gap:40px;align-items:end">
      <p style="font-size:29px;line-height:1.42">Um agente criado para o seu negócio, integrado ao que você já usa: WhatsApp, Instagram, site, agenda, planilhas e sistema.</p>
      <div style="background:#FF6A2B;color:#0D0D0D;padding:26px 26px 22px">
        <p class="head" style="font-size:38px;line-height:1.05">Inicie seu projeto</p>
        <p class="label" style="margin-top:22px;display:flex;justify-content:space-between;align-items:center">Link na bio ${arrow('up')}</p>
      </div>
    </div>
  </main>
  ${bottom(`${WHATSAPP} · ${SITE}`)}`))

// ---- Case study: Agenda Emi (3 slides, imagens reais) -----------------------------------------
const emi = findProject('agenda-emi')
add('posts/case-agenda-emi-01.png', POST, doc(...POST, 'carbon', `
  ${top('Case study', '01/03')}
  <main class="grow" style="display:grid;grid-template-columns:1fr 470px;gap:44px;padding-top:44px;min-height:0;overflow:hidden">
    <div style="display:flex;flex-direction:column;justify-content:space-between;padding-bottom:44px;min-width:0">
      <div>
        <p class="display" style="font-size:230px;line-height:.8">02</p>
        <p class="label" style="margin-top:34px;display:flex;align-items:center"><i class="sq"></i>${emi.status}</p>
      </div>
      <div>
        ${title(['Agenda', 'Emi.'], 170)}
        <p class="head" style="font-size:34px;margin-top:24px">${emi.category}</p>
        <p class="label mute" style="margin-top:20px">${emi.pillars.join(' + ')}</p>
      </div>
    </div>
    <figure class="frame" style="align-self:start;max-height:100%">${img(emi.mobile[0].src, 'w')}</figure>
  </main>
  ${bottom(domain(emi.url))}`))

add('posts/case-agenda-emi-02.png', POST, doc(...POST, 'paper', `
  ${top('Agenda Emi — do problema à solução', '02/03')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 38px">
    <div style="display:grid;grid-template-columns:230px 1fr;gap:24px">
      <p class="label" style="padding-top:12px">01 / Problema</p>
      <p class="head" style="font-size:42px">Com caderno, prints de Pix e contas de cabeça, o fim do mês nunca fechava.</p>
    </div>
    <figure class="frame" style="height:470px;margin-left:calc(var(--m) * -1);border-left:0">${img(emi.desktop[1].src)}</figure>
    <div style="display:grid;grid-template-columns:230px 1fr;gap:24px">
      <p class="label" style="padding-top:12px;display:flex;align-items:flex-start"><i class="sq" style="margin-top:6px"></i>02 / Solução</p>
      <p class="head" style="font-size:42px">Um aplicativo que reúne agenda e finanças. A parte do profissional sai calculada na hora, sem a taxa do cartão e sem a comissão da clínica.</p>
    </div>
  </main>
  ${bottom(domain(emi.url))}`))

add('posts/case-agenda-emi-03.png', POST, doc(...POST, 'carbon', `
  ${top('Agenda Emi — funcionalidades', '03/03')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:44px 0 40px">
    ${title(['O que foi', 'construído.'], 124)}
    <ol style="list-style:none" class="rule-t">
      ${[emi.features[0], emi.features[1], emi.features[2], 'Assistente com IA que registra consultas e gastos por mensagem', emi.features[6], emi.features[7]].map((f, i) => `<li class="rule-b" style="display:grid;grid-template-columns:70px 1fr;align-items:baseline;padding:17px 0"><span class="label" style="color:#FF6A2B">0${i + 1}</span><span class="head" style="font-size:30px;font-weight:600">${f}</span></li>`).join('')}
    </ol>
    <div style="display:flex;justify-content:space-between;align-items:stretch;gap:30px">
      <p class="head" style="font-size:40px;align-self:center">Quer algo semelhante?</p>
      <p class="label" style="background:#FF6A2B;color:#0D0D0D;padding:24px 26px;display:flex;align-items:center;gap:18px">Link na bio ${arrow('up')}</p>
    </div>
  </main>
  ${bottom(`${emi.status} · ${domain(emi.url)}`)}`))

// ---- Carrossel de rebranding: apresentação da nova identidade (6 slides) -----------------------
// Logo principal empilhada (THIERRY. + fio + STUDIO), lida do arquivo vetorial oficial
const primarySvg = fs.readFileSync(path.join(root, 'brand/logos/primary.svg'), 'utf8').replace(/<title>.*?<\/title>/, '')
const primary = (width, ink = 'currentColor') =>
  primarySvg.replace(/width="[\d.]+" height="[\d.]+"/, `style="display:block;width:${width}px;height:auto"`).replaceAll('fill="#0D0D0D"', `fill="${ink}"`).replace('fill="#FF6A2B"', 'style="fill:var(--dot)"')
const swipe = `<p class="label" style="display:flex;justify-content:flex-end;align-items:center;gap:14px">Arraste ${arrow('right')}</p>`
const PALETTE = [['Carbon', '#0D0D0D'], ['Graphite', '#1C1C1C'], ['Concrete', '#A1A1A1'], ['Paper', '#F3F0EA'], ['Signal Orange', '#FF6A2B'], ['White', '#FFFFFF']]
const TYPE = [
  ['Display', 'Archivo', 'font:900 84px/1 Archivo;letter-spacing:-.045em;text-transform:uppercase'],
  ['Títulos e interface', 'Space Grotesk', 'font:700 62px/1 Space Grotesk;letter-spacing:-.025em'],
  ['Texto', 'Manrope', 'font:500 62px/1 Manrope;letter-spacing:-.01em'],
  ['Rótulos técnicos', 'IBM Plex Mono', 'font:500 46px/1 IBM Plex Mono;letter-spacing:.04em;text-transform:uppercase']
]
const REBRAND_PILLARS = [['Design', 'Sites, landing pages e identidade'], ['Software', 'Sistemas, SaaS e automações'], ['Inteligência', 'Agentes de IA, documentos e atendimento']]

add('posts/rebrand-01.png', POST, doc(...POST, 'carbon', `
  ${top('Nova identidade', '01/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    <div>
      <p class="label mute">Antes</p>
      <p class="head" style="font-size:46px;margin-top:16px;position:relative;display:inline-block;color:var(--mute)">Thierry Araújo — Dev web<i style="position:absolute;left:-10px;right:-10px;top:52%;height:7px;background:#FF6A2B"></i></p>
    </div>
    <div>
      <p class="label" style="display:flex;align-items:center;margin-bottom:40px"><i class="sq"></i>Agora</p>
      ${primary(952)}
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
      <p class="head" style="font-size:44px;max-width:640px">Mesmo profissional.<br>Nova marca.</p>
      ${swipe}
    </div>
  </main>
  ${bottom(HANDLE)}`))

add('posts/rebrand-02.png', POST, doc(...POST, 'paper', `
  ${top('O nome', '02/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Thierry', 'ponto', 'Studio.'], 172)}
    <div>
      <p class="head" style="font-size:44px;max-width:900px">O estúdio de engenharia digital de Thierry Araújo.</p>
      ${tb([['Lê-se', 'Thierry Studio'], ['Assinatura', site.tagline], ['O ponto', 'Quadrado e laranja. Fecha o nome e todos os títulos.'], ['Base', `${site.location.city} — ${site.location.state}`]], 'font-size:30px;margin-top:36px;--tbw:26%')}
    </div>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/rebrand-03.png', POST, doc(...POST, 'carbon', `
  ${top('O símbolo', '03/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['T ponto S.'], 150)}
    <div style="display:grid;grid-template-columns:520px 1fr;gap:56px;align-items:center">
      <div class="frame" style="width:520px;height:520px;display:grid;place-items:center;background:transparent">${mark(330)}</div>
      <ol style="list-style:none" class="rule-t">
        ${[['T', 'Thierry'], ['', 'Ponto'], ['S', 'Studio']].map(([k, v]) => `<li class="rule-b" style="display:grid;grid-template-columns:96px 1fr;align-items:center;padding:34px 0"><span class="display" style="font-size:84px;line-height:.8">${k || '<i style="display:block;width:30px;height:30px;background:#FF6A2B"></i>'}</span><span class="head" style="font-size:44px">${v}</span></li>`).join('')}
      </ol>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
      <p style="font-size:29px;line-height:1.42;max-width:640px" class="mute">O T e o S ficam em diagonal. O ponto quadrado é a dobradiça entre os dois.</p>
      ${swipe}
    </div>
  </main>
  ${bottom(HANDLE)}`))

add('posts/rebrand-04.png', POST, doc(...POST, 'paper', `
  ${top('O sistema', '04/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:46px 0 40px">
    <div>
      <p class="label" style="margin-bottom:18px">01 / Paleta</p>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--rule)">
        ${PALETTE.map(([name, hex], i) => `<div style="height:150px;background:${hex};color:${i < 2 ? '#F3F0EA' : '#0D0D0D'};padding:18px 20px;display:flex;flex-direction:column;justify-content:space-between;${i % 3 ? 'border-left:1px solid #0D0D0D;' : ''}${i > 2 ? 'border-top:1px solid #0D0D0D' : ''}"><span class="head" style="font-size:30px">${name}</span><span class="label">${hex}</span></div>`).join('')}
      </div>
    </div>
    <div>
      <p class="label" style="margin-bottom:18px">02 / Tipografia</p>
      <div class="rule-t">
        ${TYPE.map(([role, name, style]) => `<div class="rule-b" style="display:grid;grid-template-columns:1fr auto;align-items:center;gap:24px;padding:24px 0;white-space:nowrap"><span style="${style}">${name}</span><span class="label mute">${role}</span></div>`).join('')}
      </div>
    </div>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/rebrand-05.png', POST, doc(...POST, 'signal', `
  ${top('O que o estúdio faz', '05/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Design.', 'Software.', 'Inteligência.'], 170)}
    <ol style="list-style:none" class="rule-t">
      ${REBRAND_PILLARS.map(([a, b], i) => `<li class="rule-b" style="display:grid;grid-template-columns:90px 300px 1fr;align-items:center;padding:30px 0"><span class="label">0${i + 1}</span><span class="head" style="font-size:46px">${a}</span><span style="font-size:28px;line-height:1.3;font-weight:600">${b}</span></li>`).join('')}
    </ol>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/rebrand-06.png', POST, doc(...POST, 'carbon', `
  ${top('Contato', '06/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Inicie', 'seu', 'projeto.'], 230)}
    <div style="display:grid;grid-template-columns:1fr 330px;gap:40px;align-items:end">
      ${tb([['Instagram', HANDLE], ['WhatsApp', WHATSAPP], ['Site', SITE]], 'font-size:27px;--tbw:32%')}
      <div style="background:#FF6A2B;color:#0D0D0D;padding:26px 26px 22px">
        <p class="head" style="font-size:38px;line-height:1.05">Inicie seu projeto</p>
        <p class="label" style="margin-top:22px;display:flex;justify-content:space-between;align-items:center">Link na bio ${arrow('up')}</p>
      </div>
    </div>
  </main>
  ${bottom(COORDS)}`))

// ---- Carrossel de venda: do que o negócio precisa até o contato (5 slides) ---------------------
// Sem preço e sem prazo fixos: cada projeto recebe proposta própria. Etapas e diferenciais vêm
// de app/data. Por escolha do autor, o carrossel não mostra projetos.
const CASES = [
  ['“Quero ser encontrado e receber contatos.”', 'Landing page ou site'],
  ['“Quero organizar agenda, finanças e pedidos.”', 'Software sob medida'],
  ['“Quero atender fora do horário comercial.”', 'Agente de IA'],
  ['“Quero parar de repetir a mesma tarefa.”', 'Automação']
]
const SALES_WHY = [0, 1, 4, 6].map(i => differentials[i])

add('posts/venda-01.png', POST, doc(...POST, 'carbon', `
  ${top('Para o seu negócio', '01/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Site,', 'sistema', 'ou IA?'], 240)}
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
      <p class="head" style="font-size:48px;max-width:620px">O que o seu negócio precisa agora.</p>
      ${mosaic(220)}
    </div>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/venda-02.png', POST, doc(...POST, 'paper', `
  ${top('O ponto de partida', '02/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Qual é', 'o seu caso?'], 150)}
    <div class="rule-t">
      ${CASES.map(([need, fix]) => `<div class="rule-b" style="display:grid;grid-template-columns:1fr 330px;gap:28px;align-items:center;padding:30px 0">
        <p class="head" style="font-size:38px">${need}</p>
        <p class="label" style="background:var(--ink);color:var(--bg);padding:22px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px">${fix} ${arrow('right')}</p></div>`).join('')}
    </div>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/venda-03.png', POST, doc(...POST, 'carbon', `
  ${top('O processo', '03/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Como', 'funciona.'], 170)}
    <ol style="list-style:none" class="rule-t">
      ${processSteps.map(st => `<li class="rule-b" style="display:grid;grid-template-columns:170px 1fr;align-items:center;padding:28px 0">
        <span class="display" style="font-size:110px;line-height:.8">${st.number}</span>
        <span><span class="head" style="font-size:46px;display:block">${st.title}</span><span style="font-size:28px;line-height:1.35;display:block;margin-top:8px" class="mute">${st.output}</span></span></li>`).join('')}
    </ol>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/venda-04.png', POST, doc(...POST, 'carbon', `
  ${top('Por que aqui', '04/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Direto', 'com quem', 'faz.'], 180)}
    <ol style="list-style:none" class="rule-t">
      ${SALES_WHY.map((d, i) => `<li class="rule-b" style="display:grid;grid-template-columns:70px 1fr;align-items:baseline;padding:24px 0"><span class="label" style="color:#FF6A2B">0${i + 1}</span><span class="head" style="font-size:38px">${d.title}</span></li>`).join('')}
    </ol>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/venda-05.png', POST, doc(...POST, 'signal', `
  ${top('Próximo passo', '05/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Conte', 'sua ideia.'], 210)}
    <p class="head" style="font-size:46px;max-width:860px">Você recebe uma proposta com escopo, prazo e investimento.</p>
    <div style="display:grid;grid-template-columns:1fr 330px;gap:40px;align-items:end">
      ${tb([['Instagram', HANDLE], ['WhatsApp', WHATSAPP], ['Site', SITE]], 'font-size:27px;--tbw:32%')}
      <div style="background:#0D0D0D;color:#F3F0EA;padding:26px 26px 22px">
        <p class="head" style="font-size:38px;line-height:1.05">Inicie seu projeto</p>
        <p class="label" style="margin-top:22px;display:flex;justify-content:space-between;align-items:center">Link na bio ${arrow('up')}</p>
      </div>
    </div>
  </main>
  ${bottom(COORDS)}`))

// ---- Carrossel dos agentes e do Nexo (6 slides): produtos no ar desenvolvidos para a MAOBA -------
// Textos tirados das páginas públicas de cada produto; a imagem é o painel real da tela de entrada.
const AGENTS = [
  { slug: 'agente-as', kicker: 'Agente de licitações', shot: 'desktop', lead: 'Encontra oportunidades, lê o edital e compara as exigências com os documentos da empresa.', points: [
    ['Encontra as licitações do seu perfil', 'Busca no PNCP todo dia, com o motivo de cada recomendação.'],
    ['Lê o edital com citação', 'Exigências por categoria, com a página de onde vieram.'],
    ['Organiza o que você acompanha', 'Prazos, tarefas, documentos e avisos de vencimento.']] },
  { slug: 'agente-leo', kicker: 'Gestor de demandas', shot: 'desktop', lead: 'Lê as demandas que chegam, organiza por processo e avisa cada pessoa da equipe.', points: [
    ['Lê WhatsApp e e-mail', 'A IA separa o que é trabalho do que é pessoal.'],
    ['Entende os documentos', 'PDFs, fotos e planilhas viram ações, prazos e urgência.'],
    ['Avisa a pessoa certa', 'Cada setor recebe só a sua parte, com confirmação.']] },
  { slug: 'agente-marcos', kicker: 'Assistente de convênios', shot: 'painel', lead: 'Acompanha os convênios federais no TransfereGov e avisa antes que o prazo vença.', points: [
    ['Confere o TransfereGov todo dia', 'Situação, vigência, valores, desembolsos, aditivos e prorrogações.'],
    ['Avisa antes do prazo', 'Por e-mail, no celular e no WhatsApp.'],
    ['Responde em português', 'Você pergunta pelo WhatsApp e recebe os dados oficiais.']] },
  { slug: 'nexo-frotas', kicker: 'Gestão de frotas', shot: 'desktop', lead: 'Frota, combustível e contratos no mesmo lugar, com o registro de quem fez o quê.', points: [
    ['Do pedido à autorização', 'Solicitação, aprovação e autorização com regras fixas.'],
    ['Conferido no posto', 'O posto valida a autorização antes de abastecer.'],
    ['Cada unidade no seu espaço', 'Permissões por secretaria, departamento e setor, com trilha de auditoria.']] }
].map(a => ({ ...a, p: findProject(a.slug) }))
const AGENTS_TOTAL = String(AGENTS.length + 2).padStart(2, '0')

add('posts/agentes-01.png', POST, doc(...POST, 'carbon', `
  ${top('Projetos no ar', `01/${AGENTS_TOTAL}`)}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Agentes', 'de IA', 'no ar.'], 230)}
    <p class="head" style="font-size:44px;max-width:860px">Três agentes e uma plataforma que desenvolvi para a MAOBA.</p>
    <div style="display:grid;grid-template-columns:1fr auto;gap:40px;align-items:end">
      ${tb(AGENTS.map((a, i) => [`0${i + 1}`, `${esc(a.p.name)} — ${a.kicker.toLowerCase()}`]), 'font-size:29px;--tbw:17%')}
      ${swipe}
    </div>
  </main>
  ${bottom(HANDLE)}`))

AGENTS.forEach((a, i) => add(`posts/agentes-0${i + 2}.png`, POST, doc(...POST, i % 2 ? 'carbon' : 'paper', `
  ${top(a.kicker, `0${i + 2}/${AGENTS_TOTAL}`)}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 34px">
    <div style="display:grid;grid-template-columns:minmax(0,1fr) 486px;gap:40px">
      <div style="display:flex;flex-direction:column;justify-content:space-between;min-width:0">
        <div>
          <p class="label" style="display:flex;align-items:center"><i class="sq"></i>${a.p.status}</p>
          ${title([esc(a.p.name) + '.'], 190, { style: 'margin-top:26px' })}
        </div>
        <p class="head" style="font-size:36px;line-height:1.16">${a.lead}</p>
      </div>
      <figure class="frame" style="height:580px"><img src="${file(`public/projetos/${a.slug}/${a.shot}.webp`)}" alt="" style="display:block;height:100%;width:auto;max-width:none"></figure>
    </div>
    <ol style="list-style:none" class="rule-t">
      ${a.points.map(([t, d], n) => `<li class="rule-b" style="display:grid;grid-template-columns:70px 1fr;align-items:baseline;padding:20px 0"><span class="label" style="color:var(--accent)">0${n + 1}</span><span><span class="head" style="font-size:35px;display:block">${t}</span><span class="mute" style="font-size:25px;line-height:1.38;display:block;margin-top:8px">${d}</span></span></li>`).join('')}
    </ol>
  </main>
  ${bottom(domain(a.p.url))}`)))

add(`posts/agentes-${AGENTS_TOTAL}.png`, POST, doc(...POST, 'signal', `
  ${top('Próximo passo', `${AGENTS_TOTAL}/${AGENTS_TOTAL}`)}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 44px">
    ${title(['Quer um', 'agente', 'assim?'], 210)}
    <p class="head" style="font-size:44px;max-width:880px">Conheça estes produtos ou peça um agente feito para o processo da sua empresa.</p>
    <div style="display:grid;grid-template-columns:1fr 330px;gap:40px;align-items:end">
      ${tb([['Instagram', HANDLE], ['WhatsApp', WHATSAPP], ['Site', SITE]], 'font-size:27px;--tbw:32%')}
      <div style="background:#0D0D0D;color:#F3F0EA;padding:26px 26px 22px">
        <p class="head" style="font-size:38px;line-height:1.05">Inicie seu projeto</p>
        <p class="label" style="margin-top:22px;display:flex;justify-content:space-between;align-items:center">Link na bio ${arrow('up')}</p>
      </div>
    </div>
  </main>
  ${bottom(COORDS)}`))

// ---- Anúncio para grupos de WhatsApp (classificados): uma imagem só, legível em miniatura -----
const AD_SERVICES = ['Sites profissionais e landing pages', 'Lojas virtuais e catálogos digitais', 'Sistemas de gestão empresarial', 'Sistemas de agendamento', 'Chatbots e agentes de IA', 'Automação de processos e atendimento', 'Sistemas sob demanda']
const AD_POINTS = ['Design profissional', 'Integração com WhatsApp', 'SEO', 'Suporte técnico']
add('whatsapp/anuncio-grupo.png', POST, doc(...POST, 'carbon', `
  ${top(`${site.location.city} — ${site.location.state}`, 'Atendimento em todo o Brasil')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 36px">
    <div>
      ${title(['Sites,', 'sistemas e IA.'], 150)}
      <p class="head" style="font-size:36px;margin-top:22px">Sob medida para o seu negócio.</p>
    </div>
    <ol style="list-style:none" class="rule-t">
      ${AD_SERVICES.map((t, i) => `<li class="rule-b" style="display:grid;grid-template-columns:70px 1fr;align-items:baseline;padding:11px 0"><span class="label" style="color:#FF6A2B">0${i + 1}</span><span class="head" style="font-size:30px">${t}</span></li>`).join('')}
    </ol>
    <p class="label" style="display:flex;flex-wrap:wrap;gap:10px;font-size:19px">${AD_POINTS.map(t => `<span style="border:1px solid var(--rule);padding:12px 16px">${t}</span>`).join('')}</p>
    <div style="background:#FF6A2B;color:#0D0D0D;padding:26px 30px;display:flex;justify-content:space-between;align-items:center;gap:30px">
      <div style="white-space:nowrap"><p class="label" style="font-size:19px">Orçamento sem compromisso</p><p class="head" style="font-size:34px;margin-top:8px">Chame no WhatsApp</p></div>
      <p class="display" style="font-size:62px;white-space:nowrap">${WHATSAPP}</p>
    </div>
  </main>
  <footer class="bar bottom label" style="font-size:17px;white-space:nowrap">${logo(30)}<span class="mute">${SITE} · ${HANDLE}</span></footer>`))

// ---- Assistência técnica: manutenção de computadores e notebooks ------------------------------
// Sem fotos: as ilustrações são diagramas técnicos em linha (placa-mãe, notebook, ventoinha), com o
// laranja só no componente em destaque. Preço só como "orçamento grátis pelo WhatsApp".
const CITY = `${site.location.city} — ${site.location.state}`
const EMAIL = site.contact.email
const TECH_SERVICES = [
  ['Diagnóstico', 'do defeito'],
  ['Formatação', 'e instalação do sistema'],
  ['Windows e Office', 'instalação e ativação'],
  ['Backup', 'dos seus arquivos'],
  ['Limpeza interna', 'e troca de pasta térmica'],
  ['Montagem', 'de PC sob medida'],
  ['Upgrade', 'de SSD e memória RAM'],
  ['Notebook', 'troca de tela e teclado'],
  ['Remoção de vírus', 'e programas indesejados'],
  ['Rede e impressora', 'instalação e configuração']
]
const pcLabel = (x, y, t, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" style="font:500 15px 'IBM Plex Mono';letter-spacing:.08em;fill:var(--mute)">${t}</text>`
// Placa-mãe em diagrama. `hi` = componentes em laranja: cpu, ram, ssd, gpu, fonte
function placa(width = 520, hi = []) {
  const on = k => hi.includes(k)
  const st = k => on(k) ? 'fill:#FF6A2B;stroke:#FF6A2B' : 'fill:none;stroke:var(--ink)'
  const pins = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => `<rect x="${262 + i * 14}" y="${122 + j * 14}" width="5" height="5" style="fill:${on('cpu') ? '#0D0D0D' : 'var(--ink)'};opacity:${on('cpu') ? .55 : .45}"/>`).join('')).join('')
  const body = `
    <rect x="1" y="1" width="598" height="718" style="fill:none;stroke:var(--ink);stroke-width:2"/>
    <rect x="24" y="44" width="70" height="250" style="fill:none;stroke:var(--ink)"/>
    <rect x="25" y="45" width="68" height="248" class="hatchsvg" style="fill:url(#h);opacity:.5"/>
    ${pcLabel(24, 32, 'I/O')}
    <rect x="240" y="100" width="160" height="160" style="${st('cpu')};stroke-width:2"/>${pins}
    ${pcLabel(320, 90, 'CPU', 'middle')}
    ${[0, 1, 2, 3].map(i => `<rect x="${448 + i * 26}" y="70" width="14" height="250" style="${st('ram')};stroke-width:1.5"/>`).join('')}
    ${pcLabel(492, 58, 'RAM', 'middle')}
    <rect x="130" y="320" width="270" height="30" style="${st('ssd')};stroke-width:1.5"/><circle cx="388" cy="335" r="5" style="fill:none;stroke:${on('ssd') ? '#0D0D0D' : 'var(--ink)'}"/>
    ${pcLabel(130, 374, 'SSD M.2')}
    <rect x="60" y="420" width="400" height="26" style="${st('gpu')};stroke-width:1.5"/>
    ${pcLabel(60, 470, 'PCIE · PLACA DE VÍDEO')}
    <rect x="60" y="520" width="400" height="20" style="fill:none;stroke:var(--ink)"/>
    <rect x="530" y="360" width="40" height="140" style="${st('fonte')};stroke-width:1.5"/>
    ${pcLabel(550, 525, '24P', 'middle')}
    <rect x="360" y="580" width="100" height="100" style="fill:none;stroke:var(--ink)"/><rect x="380" y="600" width="60" height="60" style="fill:none;stroke:var(--ink);opacity:.5"/>
    ${pcLabel(410, 700, 'CHIPSET', 'middle')}
    ${[0, 1, 2, 3].map(i => `<rect x="${505 + (i % 2) * 40}" y="${590 + Math.floor(i / 2) * 40}" width="28" height="24" style="fill:none;stroke:var(--ink)"/>`).join('')}
    <path d="M94 180H240M400 180H448M320 260V320M265 350V420M460 433H530M410 446V580M94 120H170V100M170 100H240" style="fill:none;stroke:var(--ink);opacity:.35;stroke-dasharray:4 5"/>
    <circle cx="40" cy="680" r="18" style="fill:none;stroke:var(--ink)"/>${pcLabel(70, 686, 'BIOS')}`
  return svg(600, 720, `<defs><pattern id="h" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="2" height="12" style="fill:var(--ink)"/></pattern></defs>${body}`, `width:${width}px;height:auto`)
}
// Notebook aberto em linha, com o SSD aparecendo por uma janela de manutenção
function notebook(width = 560) {
  return svg(600, 420, `
    <rect x="80" y="10" width="440" height="290" style="fill:none;stroke:var(--ink);stroke-width:2"/>
    <rect x="100" y="30" width="400" height="250" style="fill:none;stroke:var(--ink);opacity:.5"/>
    <rect x="140" y="180" width="320" height="14" style="fill:none;stroke:var(--ink)"/><rect x="141" y="181" width="300" height="12" style="fill:#FF6A2B"/>
    ${pcLabel(140, 160, 'INICIANDO')}${pcLabel(460, 160, '94%', 'end')}
    <path d="M40 300H560L590 360H10Z" style="fill:none;stroke:var(--ink);stroke-width:2"/>
    ${Array.from({ length: 3 }, (_, r) => Array.from({ length: 12 }, (_, c) => `<rect x="${70 + c * 38 + r * 6}" y="${310 + r * 14}" width="30" height="9" style="fill:none;stroke:var(--ink);opacity:.45"/>`).join('')).join('')}
    <path d="M10 360V376H590V360" style="fill:none;stroke:var(--ink);stroke-width:2"/>
    <rect x="250" y="388" width="100" height="22" style="fill:#FF6A2B"/>${pcLabel(360, 405, 'SSD')}`, `width:${width}px;height:auto`)
}
// Ventoinha (cooler) vista de frente
function ventoinha(size = 420) {
  const pas = Array.from({ length: 7 }, (_, i) => `<path transform="rotate(${i * 360 / 7} 200 200)" d="M200 200 C 214 160, 250 120, 300 104 C 296 150, 262 186, 200 200Z" style="fill:none;stroke:var(--ink);stroke-width:2"/>`).join('')
  return svg(400, 400, `
    <rect x="2" y="2" width="396" height="396" style="fill:none;stroke:var(--ink);stroke-width:2"/>
    ${[[30, 30], [370, 30], [30, 370], [370, 370]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" style="fill:none;stroke:var(--ink)"/>`).join('')}
    <circle cx="200" cy="200" r="182" style="fill:none;stroke:var(--ink);opacity:.5"/>
    ${pas}<circle cx="200" cy="200" r="44" style="fill:#FF6A2B"/>`, `width:${size}px;height:${size}px`)
}
const contactBlock = (big = 64) => `<div style="background:#FF6A2B;color:#0D0D0D;padding:26px 30px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:24px">
      <div style="white-space:nowrap"><p class="label" style="font-size:19px">Orçamento grátis</p><p class="head" style="font-size:34px;margin-top:8px">Chame no WhatsApp</p></div>
      <p class="display" style="font-size:${big}px;white-space:nowrap">${WHATSAPP}</p>
    </div></div>`
const techBottom = `<footer class="bar bottom label" style="font-size:17px;white-space:nowrap">${logo(30)}<span class="mute">${SITE} · ${HANDLE}</span></footer>`

// Carrossel de lançamento (5 slides)
add('posts/assistencia-01.png', POST, doc(...POST, 'carbon', `
  ${top('Assistência técnica', '01/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:44px 0 40px">
    ${title(['Computador', 'e notebook', 'em dia.'], 150)}
    <div style="display:grid;grid-template-columns:1fr 400px;gap:40px;align-items:end">
      <div>
        <p class="head" style="font-size:40px">Manutenção, montagem, limpeza e upgrade.</p>
        <p class="label mute" style="margin-top:24px;display:flex;align-items:center"><i class="sq"></i>${CITY}</p>
      </div>
      ${placa(400, ['cpu'])}
    </div>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/assistencia-02.png', POST, doc(...POST, 'paper', `
  ${top('Serviços', '02/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 34px">
    ${title(['O que', 'fazemos.'], 136)}
    <ol style="list-style:none" class="rule-t">
      ${TECH_SERVICES.map(([a, b], i) => `<li class="rule-b" style="display:grid;grid-template-columns:70px 1fr;align-items:baseline;padding:11px 0"><span class="label" style="color:var(--accent)">${String(i + 1).padStart(2, '0')}</span><span class="head" style="font-size:31px">${a} <span class="mute" style="font-weight:500">${b}</span></span></li>`).join('')}
    </ol>
    <p class="label" style="display:flex;justify-content:space-between;align-items:center"><span>Computadores e notebooks</span><span style="display:flex;align-items:center;gap:14px">Arraste ${arrow('right')}</span></p>
  </main>
  ${bottom(HANDLE)}`))

const SINAIS = ['Demora para ligar ou abrir programas', 'Esquenta ou faz barulho de ventoinha', 'Trava, reinicia ou desliga sozinho', 'Mostra tela azul ou janelas estranhas', 'Vive sem espaço no disco']
add('posts/assistencia-03.png', POST, doc(...POST, 'carbon', `
  ${top('Sinais de alerta', '03/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:44px 0 38px">
    ${title(['Seu PC', 'está pedindo', 'ajuda.'], 150)}
    <ol style="list-style:none" class="rule-t">
      ${SINAIS.map(t => `<li class="rule-b" style="display:grid;grid-template-columns:54px 1fr;align-items:center;padding:22px 0"><i class="sq" style="margin:0"></i><span class="head" style="font-size:36px">${t}</span></li>`).join('')}
    </ol>
    <p class="label" style="display:flex;justify-content:space-between;align-items:center"><span class="mute">Quanto antes olhar, melhor</span><span style="display:flex;align-items:center;gap:14px">Arraste ${arrow('right')}</span></p>
  </main>
  ${bottom(HANDLE)}`))

const TECH_STEPS = [
  ['Chame no WhatsApp', 'Conte o problema ou o que você quer montar.'],
  ['Orçamento grátis', 'Você sabe o valor antes de qualquer serviço.'],
  ['Serviço feito', 'Só começa depois da sua aprovação.'],
  ['Entrega', 'Você recebe o equipamento e tira as dúvidas.']
]
add('posts/assistencia-04.png', POST, doc(...POST, 'paper', `
  ${top('Como funciona', '04/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:44px 0 38px">
    ${title(['Simples', 'assim.'], 170)}
    <ol style="list-style:none" class="rule-t">
      ${TECH_STEPS.map(([a, b], i) => `<li class="rule-b" style="display:grid;grid-template-columns:200px 1fr;align-items:center;padding:30px 0">
        <span class="display" style="font-size:120px;line-height:.8">0${i + 1}</span>
        <span><span class="head" style="font-size:44px;display:block">${a}</span><span style="font-size:28px;line-height:1.35;display:block;margin-top:8px" class="mute">${b}</span></span></li>`).join('')}
    </ol>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

add('posts/assistencia-05.png', POST, doc(...POST, 'carbon', `
  ${top('Contato', '05/05')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:50px 0 40px">
    ${title(['Orçamento', 'grátis.'], 190)}
    ${tb([['WhatsApp', WHATSAPP], ['E-mail', EMAIL], ['Site', SITE], ['Instagram', HANDLE], ['Atendimento', CITY]], 'font-size:30px;--tbw:34%')}
    ${contactBlock(62)}
  </main>
  ${techBottom}`))

// Posts avulsos
add('posts/assistencia-montagem.png', POST, doc(...POST, 'carbon', `
  ${top('Montagem sob medida', 'Assistência técnica')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 34px">
    <div style="display:grid;grid-template-columns:1fr 380px;gap:36px;align-items:start">
      <div>
        ${title(['Seu PC,', 'do seu', 'jeito.'], 140)}
        <p style="font-size:28px;line-height:1.42;margin-top:26px" class="mute">Para trabalho, estudo ou jogos. As peças são escolhidas de acordo com o uso e o seu orçamento.</p>
      </div>
      ${placa(380, ['cpu', 'ram', 'ssd', 'gpu'])}
    </div>
    ${contactBlock(62)}
  </main>
  ${techBottom}`))

add('posts/assistencia-notebook.png', POST, doc(...POST, 'paper', `
  ${top('Notebook', 'Assistência técnica')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 34px">
    ${title(['Notebook', 'lento?'], 190)}
    <div style="display:grid;grid-template-columns:1fr 470px;gap:36px;align-items:center">
      <p style="font-size:30px;line-height:1.42">Formatação, limpeza e troca por <b>SSD</b> ou mais <b>memória</b> podem devolver a velocidade que ele tinha.</p>
      ${notebook(470)}
    </div>
    ${contactBlock(62)}
  </main>
  ${techBottom}`))

add('posts/assistencia-limpeza.png', POST, doc(...POST, 'carbon', `
  ${top('Limpeza e pasta térmica', 'Assistência técnica')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 34px">
    <div style="display:grid;grid-template-columns:1fr 360px;gap:36px;align-items:start">
      <div style="min-width:0">${title(['Poeira', 'esquenta', 'o seu PC.'], 150)}</div>
      ${ventoinha(360)}
    </div>
    <p style="font-size:30px;line-height:1.42;max-width:900px">A limpeza interna e a troca da pasta térmica ajudam a baixar a temperatura e o barulho das ventoinhas, no computador e no notebook.</p>
    ${contactBlock(62)}
  </main>
  ${techBottom}`))

// WhatsApp: status (1080 × 1920, mesma área segura dos stories) e uma arte única para grupos
// (1080 × 1350, tudo numa imagem só, com letra grande porque o WhatsApp comprime a foto).
const statusTop = '<div style="height:190px"></div>'
const statusBottom = '<div style="height:270px"></div>'
add('whatsapp/status-assistencia-01.png', STORY, doc(...STORY, 'carbon', `
  ${statusTop}
  ${top('Assistência técnica', CITY)}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:60px 0 50px">
    ${title(['Computador', 'e notebook', 'em dia.'], 190)}
    <div style="display:flex;justify-content:center">${placa(480, ['cpu'])}</div>
    <p class="head" style="font-size:46px">Manutenção, montagem, limpeza e upgrade. <span style="color:#FF6A2B">Orçamento grátis.</span></p>
  </main>
  ${bottom(HANDLE, 34)}
  ${statusBottom}`))

add('whatsapp/status-assistencia-02.png', STORY, doc(...STORY, 'paper', `
  ${statusTop}
  ${top('Serviços', 'Computador e notebook')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:50px 0 44px">
    ${title(['O que', 'fazemos.'], 170)}
    <ol style="list-style:none" class="rule-t">
      ${TECH_SERVICES.map(([a, b], i) => `<li class="rule-b" style="display:grid;grid-template-columns:76px 1fr;align-items:baseline;padding:17px 0"><span class="label" style="color:var(--accent)">${String(i + 1).padStart(2, '0')}</span><span class="head" style="font-size:36px">${a} <span class="mute" style="font-weight:500">${b}</span></span></li>`).join('')}
    </ol>
  </main>
  ${bottom(HANDLE, 34)}
  ${statusBottom}`))

add('whatsapp/status-assistencia-03.png', STORY, doc(...STORY, 'carbon', `
  ${statusTop}
  ${top('Orçamento grátis', CITY)}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:60px 0 50px">
    ${title(['Chame no', 'WhatsApp.'], 200)}
    <div style="background:#FF6A2B;color:#0D0D0D;padding:40px 44px">
      <p class="label" style="font-size:22px">Orçamento grátis</p>
      <p class="display" style="font-size:100px;white-space:nowrap;margin-top:18px;letter-spacing:-.04em">${WHATSAPP}</p>
    </div>
    ${tb([['E-mail', EMAIL], ['Site', SITE], ['Instagram', HANDLE]], 'font-size:34px;--tbw:32%')}
  </main>
  ${bottom('Computadores e notebooks', 34)}
  ${statusBottom}`))

const TECH_SHORT = ['Diagnóstico do defeito', 'Formatação', 'Windows e Office', 'Backup de arquivos', 'Limpeza e pasta térmica', 'Montagem de PC', 'Upgrade de SSD e RAM', 'Tela e teclado de notebook', 'Remoção de vírus', 'Rede e impressora']
add('whatsapp/grupo-assistencia.png', POST, doc(...POST, 'carbon', `
  ${top('Assistência técnica', CITY)}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:36px 0 30px">
    ${title(['Computador', 'e notebook', 'em dia.'], 118)}
    <ul style="list-style:none;display:grid;grid-template-columns:1fr 1fr;column-gap:36px" class="rule-t">
      ${TECH_SHORT.map(a => `<li class="rule-b" style="display:flex;align-items:center;padding:17px 0"><i class="sq" style="flex:none"></i><span class="head" style="font-size:29px;white-space:nowrap">${a}</span></li>`).join('')}
    </ul>
    ${contactBlock(62)}
  </main>
  ${techBottom}`))

// ---- Case de identidade visual: Pedro Manno Reprodução Bovina (6 slides) ------------------------
// Vetores entregues ao cliente, copiados de brand/clientes/pedro-manno/
const pmSvg = (n, style) => fs.readFileSync(path.join(root, `brand/clientes/pedro-manno/pedro-manno-helice-${n}.svg`), 'utf8')
  .replace(/width="\d+" height="\d+"/, `style="display:block;${style}"`)
const PM = { navy: '#0B2A5B', blue: '#1E6FD9', light: '#7FB3FF' }
const pmCard = (bg, inner, style = '') => `<div style="background:${bg};display:grid;place-items:center;${style}">${inner}</div>`
const pmTag = t => `<p class="label mute" style="font-size:17px;margin-top:12px">${t}</p>`

add('posts/case-pedro-manno-01.png', POST, doc(...POST, 'carbon', `
  ${top('Projeto · Identidade visual', '01/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 36px">
    ${pmCard('#FFFFFF', pmSvg('vertical-positivo', 'width:720px;height:auto'), 'height:640px')}
    <div>
      ${title(['Logo para', 'reprodução bovina.'], 104)}
      <p class="label mute" style="margin-top:22px;display:flex;align-items:center"><i class="sq"></i>Inseminação artificial · Genética · Veterinária</p>
    </div>
    ${swipe}
  </main>
  ${bottom(HANDLE)}`))

const pmMarks = [[50, 60, '01'], [131, 120, '02'], [100, 150, '03']]
const pmIdeas = [['01', 'Chifres', 'O bovino, desenhado no alto do símbolo.'], ['02', 'Dupla hélice', 'O DNA: genética e melhoramento do rebanho.'], ['03', 'Pares de base', 'As faixas em azul completam a fita e trazem a segunda cor da marca.']]
add('posts/case-pedro-manno-02.png', POST, doc(...POST, 'paper', `
  ${top('A ideia', '02/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 36px">
    ${title(['DNA com', 'chifres.'], 170)}
    <div style="display:grid;grid-template-columns:480px 1fr;gap:40px;align-items:center">
      <div style="position:relative;background:#FFFFFF;border:1px solid var(--rule);width:480px;height:480px;padding:36px">
        ${pmSvg('simbolo-positivo', 'width:408px;height:408px')}
        ${svg(200, 200, pmMarks.map(([x, y, n]) => `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" fill="#FF6A2B"/><text x="${x}" y="${y + 3.6}" text-anchor="middle" font-family="IBM Plex Mono" font-weight="500" font-size="10" fill="#0D0D0D">${n.slice(1)}</text>`).join(''), 'position:absolute;left:36px;top:36px;width:408px;height:408px')}
      </div>
      <ol style="list-style:none" class="rule-t">
        ${pmIdeas.map(([n, a, b]) => `<li class="rule-b" style="padding:20px 0"><p class="label" style="color:var(--accent)">${n} / ${a}</p><p class="head" style="font-size:29px;font-weight:600;margin-top:10px">${b}</p></li>`).join('')}
      </ol>
    </div>
    <p class="head" style="font-size:36px">Genética e gado no mesmo símbolo, sem precisar explicar.</p>
  </main>
  ${bottom(HANDLE)}`))

const pmColors = [['Azul-marinho', PM.navy, '#F3F0EA', 'Nome e chifres'], ['Azul', PM.blue, '#F3F0EA', 'Pares de base e subtítulo'], ['Branco', '#FFFFFF', '#0D0D0D', 'Fundo e versão negativa'], ['Azul claro', PM.light, '#0D0D0D', 'Detalhe na versão negativa']]
add('posts/case-pedro-manno-03.png', POST, doc(...POST, 'carbon', `
  ${top('Cores e tipografia', '03/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 36px">
    ${title(['Azul e', 'branco.'], 190)}
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      ${pmColors.map(([n, c, ink, use]) => `<div style="background:${c};color:${ink};height:420px;padding:22px 20px;display:flex;flex-direction:column;justify-content:space-between"><p class="label" style="font-size:17px">${use}</p><div><p class="head" style="font-size:29px">${n}</p><p class="label" style="font-size:19px;margin-top:8px">${c.toUpperCase()}</p></div></div>`).join('')}
    </div>
    ${tb([['Nome', 'Outfit Bold, caixa alta'], ['Subtítulo', 'Outfit Regular, espaçado na largura do nome']], 'font-size:28px;--tbw:26%')}
  </main>
  ${bottom(HANDLE)}`))

add('posts/case-pedro-manno-04.png', POST, doc(...POST, 'paper', `
  ${top('Versões', '04/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 36px">
    ${title(['Uma marca,', 'várias versões.'], 120)}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px 16px">
      <div style="grid-column:1/3">${pmCard('#FFFFFF', pmSvg('horizontal-positivo', 'width:640px;height:auto'), 'height:230px;border:1px solid var(--rule)')}${pmTag('Horizontal · positiva')}</div>
      <div style="grid-column:1/3">${pmCard(PM.navy, pmSvg('horizontal-negativo', 'width:640px;height:auto'), 'height:230px')}${pmTag('Horizontal · negativa')}</div>
      <div>${pmCard('#FFFFFF', pmSvg('simbolo-positivo', 'width:200px;height:200px'), 'height:220px;border:1px solid var(--rule)')}${pmTag('Símbolo · positivo')}</div>
      <div>${pmCard(PM.navy, pmSvg('simbolo-negativo', 'width:200px;height:200px'), 'height:220px')}${pmTag('Símbolo · negativo')}</div>
    </div>
  </main>
  ${bottom(HANDLE)}`))

const pmBizCard = (bg, inner, rot) => `<div style="width:420px;height:240px;background:${bg};display:grid;place-items:center;box-shadow:0 30px 60px rgba(0,0,0,.45);transform:rotate(${rot}deg)">${inner}</div>`
add('posts/case-pedro-manno-05.png', POST, doc(...POST, 'carbon', `
  ${top('Aplicações', '05/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:40px 0 36px">
    ${title(['Na prática.'], 170)}
    <div style="display:grid;grid-template-columns:340px 1fr;gap:36px;align-items:center">
      <div>
        <div style="width:340px;height:340px;border-radius:50%;background:${PM.navy};display:grid;place-items:center">${pmSvg('simbolo-negativo', 'width:250px;height:250px')}</div>
        ${pmTag('Foto de perfil')}
      </div>
      <div>
        <div style="position:relative;height:500px">
          <div class="abs" style="left:0;top:0">${pmBizCard(PM.navy, pmSvg('horizontal-negativo', 'width:360px;height:auto'), -4)}</div>
          <div class="abs" style="right:0;bottom:0">${pmBizCard('#FFFFFF', pmSvg('simbolo-positivo', 'width:170px;height:170px'), 3)}</div>
        </div>
        ${pmTag('Cartão de visita · frente e verso')}
      </div>
    </div>
    <p class="label mute" style="display:flex;align-items:center"><i class="sq"></i>Simulações de uso da marca</p>
  </main>
  ${bottom(HANDLE)}`))

add('posts/case-pedro-manno-06.png', POST, doc(...POST, 'carbon', `
  ${top('THIERRY. Studio', '06/06')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:44px 0 40px">
    ${title(['Sua marca', 'começa', 'aqui.'], 200)}
    <div>
      <p class="head" style="font-size:40px">Logo, identidade visual, sites e sistemas para o seu negócio.</p>
      <p class="label mute" style="margin-top:22px;display:flex;align-items:center"><i class="sq"></i>${CITY}</p>
    </div>
    ${contactBlock(62)}
  </main>
  <footer class="bar bottom label" style="font-size:17px;white-space:nowrap">${logo(30)}<span class="mute">${SITE} · ${HANDLE}</span></footer>`))

// ---- Stories (1080 × 1920; conteúdo entre 250 px do topo e 340 px da base) -------------------
add('stories/story-institucional.png', STORY, doc(...STORY, 'carbon', `
  <div class="abs hatch" style="left:0;right:0;top:0;height:190px;opacity:.14"></div>
  <div style="height:190px"></div>
  ${top('Engenharia digital', COORDS)}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:70px 0 60px">
    ${title(['Software', 'que', 'resolve.'], 230)}
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
      <p class="head" style="font-size:48px;max-width:560px">Sites, sistemas e soluções com IA sob medida para a sua empresa.</p>
      ${mosaic(250)}
    </div>
    <div style="background:#FF6A2B;color:#0D0D0D;padding:36px 40px;display:flex;justify-content:space-between;align-items:center">
      <span class="display" style="font-size:66px">Inicie seu projeto</span><span style="font-size:60px;line-height:0">${arrow('up')}</span>
    </div>
  </main>
  ${bottom(`${WHATSAPP} · ${SITE}`, 34)}
  <div style="height:270px"></div>`))

const iatf = findProject('romulo-tuan') // projeto 03 dos destaques
add('stories/story-projeto.png', STORY, doc(...STORY, 'paper', `
  <div style="height:190px"></div>
  ${top('Projeto no ar', 'Nº 03')}
  <main class="grow" style="display:flex;flex-direction:column;padding:50px 0 44px;min-height:0">
    <div class="grow" style="display:grid;grid-template-columns:1fr 430px;gap:44px;min-height:0;overflow:hidden">
      <div style="display:flex;flex-direction:column;justify-content:space-between;min-width:0;padding-bottom:40px">
        <div>
          <p class="display" style="font-size:250px;line-height:.8">03</p>
          <p class="label" style="margin-top:36px;display:flex;align-items:center"><i class="sq"></i>${iatf.status}</p>
          <p class="label mute" style="margin-top:14px">${iatf.pillars.join(' + ')}</p>
        </div>
        <div>
          <p class="head" style="font-size:40px">${iatf.category}</p>
          <p style="font-size:28px;line-height:1.42;margin-top:18px" class="mute">Método, formação, planos e contratação direta pelo WhatsApp.</p>
        </div>
      </div>
      <figure class="frame" style="min-height:0;border-bottom:0">${img(iatf.mobile[0].src, 'w')}</figure>
    </div>
    <div class="rule-t" style="padding-top:34px">${title(['Rômulo', 'Tuan.'], 180)}</div>
  </main>
  ${bottom(domain(iatf.url), 34)}
  <div style="height:270px"></div>`))

// ---- Capas de reels (1080 × 1920; título dentro da área 1080 × 1350 que aparece no feed) -----
function reel({ n, theme, lines, fit, kicker }) {
  return doc(...STORY, theme, `
    <div class="abs hatch" style="left:0;right:0;top:0;height:285px;opacity:.16"></div>
    <div class="abs hatch" style="left:0;right:0;bottom:0;height:285px;opacity:.16"></div>
    <i class="reg" style="left:19px;top:272px"></i><i class="reg" style="right:19px;top:272px"></i><i class="reg" style="left:19px;bottom:272px"></i><i class="reg" style="right:19px;bottom:272px"></i>
    <div style="height:285px"></div>
    ${top(kicker, `Reels · Nº ${n}`)}
    <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:60px 0 50px">
      ${title(lines, fit)}
      <div style="display:flex;justify-content:space-between;align-items:flex-end">
        <p class="head" style="font-size:44px">Design. Software.<br>Inteligência.</p>
        <div class="frame" style="width:190px;height:190px;display:grid;place-items:center;background:transparent">${mark(96)}</div>
      </div>
    </main>
    ${bottom(HANDLE, 34)}
    <div style="height:285px"></div>`)
}
add('reels/reel-capa-01.png', STORY, reel({ n: '01', theme: 'carbon', lines: ['Design', 'não é', 'decoração.'], fit: 190, kicker: 'Manifesto' }))
add('reels/reel-capa-02.png', STORY, reel({ n: '02', theme: 'paper', lines: ['Tecnologia', 'para', 'negócios', 'reais.'], fit: 180, kicker: 'Engenharia digital' }))

// Capa do Reel de rebranding: nome antigo riscado, título e a assinatura nova, tudo na área do feed.
add('reels/reel-capa-rebranding.png', STORY, doc(...STORY, 'carbon', `
  <div class="abs hatch" style="left:0;right:0;top:0;height:285px;opacity:.16"></div>
  <div class="abs hatch" style="left:0;right:0;bottom:0;height:285px;opacity:.16"></div>
  <i class="reg" style="left:19px;top:272px"></i><i class="reg" style="right:19px;top:272px"></i><i class="reg" style="left:19px;bottom:272px"></i><i class="reg" style="right:19px;bottom:272px"></i>
  <div style="height:285px"></div>
  ${top('Nova identidade', 'Reels · Rebranding')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:54px 0 50px">
    <div>
      <p class="label mute">Antes</p>
      <p class="head" style="font-size:46px;margin-top:16px;position:relative;display:inline-block;color:var(--mute)">Thierry Araújo — Dev web<i style="position:absolute;left:-10px;right:-10px;top:52%;height:7px;background:#FF6A2B"></i></p>
    </div>
    ${title(['Nova', 'marca.'], 250)}
    <div>
      <p class="label" style="display:flex;align-items:center;margin-bottom:36px"><i class="sq"></i>Agora</p>
      ${primary(952)}
    </div>
  </main>
  <footer class="bar bottom label"><span>Design. Software. Inteligência.</span><span class="mute">${HANDLE}</span></footer>
  <div style="height:285px"></div>`))

// Capa do Reel de serviços (video/servicos): o título da peça-manifesto do vídeo, os cinco serviços de app/data e três
// capturas reais, tudo dentro da área do feed.
add('reels/reel-capa-servicos.png', STORY, doc(...STORY, 'carbon', `
  <div class="abs hatch" style="left:0;right:0;top:0;height:285px;opacity:.16"></div>
  <div class="abs hatch" style="left:0;right:0;bottom:0;height:285px;opacity:.16"></div>
  <i class="reg" style="left:19px;top:272px"></i><i class="reg" style="right:19px;top:272px"></i><i class="reg" style="left:19px;bottom:272px"></i><i class="reg" style="right:19px;bottom:272px"></i>
  <div style="height:285px"></div>
  ${top('Serviços', 'Reels · Nº 03')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:48px 0 40px">
    ${title(['O que eu', 'construo.'], 210)}
    <ol class="label" style="list-style:none;font-size:25px;border-top:1px solid var(--rule)">
      ${services.map(sv => `<li style="display:flex;gap:28px;padding:15px 0;border-bottom:1px solid var(--rule)"><b style="font-weight:500;color:#FF6A2B">${sv.number}</b>${sv.title}</li>`).join('')}
    </ol>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
      ${['emile-vitoria', 'agenda-emi', 'agente-marcos'].map(slug => `<figure class="frame" style="aspect-ratio:1.6">${img(findProject(slug).desktop[0].src)}</figure>`).join('')}
    </div>
  </main>
  ${bottom(HANDLE, 34)}
  <div style="height:285px"></div>`))

// ---- Capas de destaques (1080 × 1920; tudo dentro do círculo central de ~540 px) -------------
const highlights = [['01', 'Projetos', 'carbon'], ['02', 'Serviços', 'paper'], ['03', 'Sobre', 'carbon'], ['04', 'Processo', 'paper'], ['05', 'Contato', 'signal']]
for (const [n, name, theme] of highlights) {
  const slug = name.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')
  add(`highlights/destaque-${n}-${slug}.png`, STORY, doc(...STORY, theme, `
    <main class="grow" style="display:flex;flex-direction:column;align-items:center;justify-content:center">
      <p class="display" style="font-size:300px;line-height:.8;letter-spacing:-.06em">${n}${dot}</p>
      <p class="label" style="font-size:34px;margin-top:44px;letter-spacing:.14em">${name}</p>
    </main>`, { grid: false }))
}

// ---- Proposta comercial (A4, 1240 × 1754 @2x = 2480 × 3508) -----------------------------------
const A4 = [1240, 1754]
const blank = (n = 1) => Array.from({ length: n }, () => '<i style="display:block;height:44px;border-bottom:1px solid var(--hair)"></i>').join('')
add('proposal/proposta-capa.png', A4, doc(...A4, 'carbon', `
  <div class="abs hatch" style="left:0;right:0;bottom:0;height:150px;opacity:.12"></div>
  ${top('Proposta comercial', 'Nº ____ / ______')}
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:70px 0 60px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start">
      ${title(['Proposta', 'comercial.'], 150, { ratio: 0.74 })}
      ${mosaic(250)}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:50px;align-items:end">
      <div>
        <p class="label mute">Preparada para</p>
        <p class="head" style="font-size:50px;margin-top:14px">Nome do cliente</p>
        <p style="font-size:26px;margin-top:10px" class="mute">Nome do projeto</p>
      </div>
      ${tb([['Projeto', '—'], ['Data', '—'], ['Validade', '—'], ['Responsável', site.name], ['Folha', '01 / 02']], 'font-size:24px')}
    </div>
  </main>
  <footer class="bar bottom label">${logo(40)}<span class="mute">Engenharia digital · ${COORDS}</span></footer>`, { m: 80 }), { scale: 2 })

const field = (n, name, body) => `<section class="rule-t" style="display:grid;grid-template-columns:300px 1fr;gap:30px;padding:26px 0 30px"><h2 class="label" style="display:flex;align-items:flex-start"><i class="sq" style="margin-top:6px"></i>${n} / ${name}</h2><div>${body}</div></section>`
add('proposal/proposta-interna.png', A4, doc(...A4, 'paper', `
  <header class="bar top label">${logo(30)}<span class="mute">Proposta comercial · Folha 02 / 02</span></header>
  <main class="grow" style="display:flex;flex-direction:column;justify-content:space-between;padding:50px 0 40px">
    ${title(['Escopo,', 'prazo e', 'investimento.'], 104, { tag: 'h1', ratio: 0.8 })}
    <div>
      ${field('01', 'Contexto', `<p class="mute" style="font-size:22px">Resumo do problema e do objetivo do projeto.</p>${blank(2)}`)}
      ${field('02', 'Escopo', tb([['Entrega 01', 'definido na proposta'], ['Entrega 02', 'definido na proposta'], ['Entrega 03', 'definido na proposta'], ['Fora do escopo', 'definido na proposta']], 'font-size:22px'))}
      ${field('03', 'Prazo', tb([['Início', 'após aprovação e recebimento das informações'], ['Cronograma', 'definido na proposta']], 'font-size:22px'))}
      ${field('04', 'Investimento', tb([['Valor', 'definido na proposta'], ['Condições', 'definido na proposta'], ['Suporte', 'conforme contratação']], 'font-size:22px'))}
      ${field('05', 'Etapas', `<ol style="list-style:none;display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--rule)">${processSteps.map((s, i) => `<li style="padding:16px 18px 18px;${i ? 'border-left:1px solid var(--rule)' : ''}"><span class="display" style="font-size:54px;display:block;line-height:.9">${s.number}</span><span class="head" style="font-size:22px;display:block;margin-top:12px">${s.title}</span></li>`).join('')}</ol>`)}
    </div>
  </main>
  <footer class="bar bottom label" style="font-size:18px;white-space:nowrap"><span>${site.name} · CNPJ ${site.cnpj}</span><span class="mute">${WHATSAPP} · ${SITE}</span></footer>`, { m: 80 }), { scale: 2 })

// ---- Prévia do feed (9 publicações em ritmo xadrez Carbon / Paper, com uma peça laranja) ------
const FEED = [
  'posts/institucional-01.png', 'posts/carrossel-agente-ia-01.png', 'posts/case-agenda-emi-01.png',
  'posts/projeto-01.png', 'posts/servico-01.png', 'posts/institucional-02.png',
  'posts/institucional-03.png', 'posts/projeto-02.png', 'posts/institucional-04.png'
]
const feedHtml = () => {
  const badge = `<div style="width:190px;height:190px;border-radius:50%;background:#0D0D0D;display:grid;place-items:center;flex:none;--dot:#FF6A2B">${mark(84, '#F3F0EA')}</div>`
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${css(1080, 1650, 40)}
    body{background:#FFFFFF;color:#0D0D0D;--mute:#55524C;--rule:#0D0D0D;--dot:#FF6A2B;--ink:#0D0D0D}
    .g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.g img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}</style></head><body>
    <header style="display:flex;gap:44px;align-items:center;padding-bottom:34px">
      ${badge}
      <div>
        <p class="head" style="font-size:40px">${HANDLE.replace('@', '')}</p>
        <p style="font-size:24px;margin-top:8px;font-weight:700">${PROFILE_NAME}</p>
        <p style="font-size:23px;line-height:1.4;margin-top:8px;font-weight:500">${BIO.join('<br>')}</p>
        <p class="label mute" style="margin-top:12px;font-size:19px">${SITE}</p>
      </div>
    </header>
    <p class="label mute" style="display:flex;justify-content:space-between;border-top:1px solid #0D0D0D;padding:16px 0;font-size:18px"><span>Prévia do feed · 9 publicações</span><span>Simulação · não publicado</span></p>
    <div class="g">${FEED.map(f => `<img src="${pathToFileURL(path.join(out, f)).href}">`).join('')}</div>
  </body></html>`
}

// =============================== RENDERIZAÇÃO =================================================
const only = process.argv[2]
const { chromium } = createRequire(import.meta.url)('playwright')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'thierry-social-'))
const browser = await chromium.launch()

async function render({ name, w, h, html, scale = 1 }) {
  const target = path.join(out, name)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  const src = path.join(tmp, name.replace(/[\\/]/g, '_') + '.html')
  fs.writeFileSync(src, typeof html === 'function' ? html() : html)
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale })
  await page.goto(pathToFileURL(src).href, { waitUntil: 'load' })
  const report = await page.evaluate(async () => {
    await document.fonts.ready
    // Ajuste automático dos títulos: reduz a fonte até a linha mais larga caber
    for (const el of document.querySelectorAll('[data-fit]')) {
      const avail = el.parentElement.clientWidth * Number(el.dataset.ratio || 1)
      let size = Number(el.dataset.fit)
      el.style.fontSize = size + 'px'
      while (el.offsetWidth > avail && size > 24) { size -= 2; el.style.fontSize = size + 'px' }
    }
    // Aviso se algum bloco passar da área útil
    const main = document.querySelector('main')
    return { overflowY: main ? main.scrollHeight - main.clientHeight : 0, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  })
  if (report.overflowY > 1 || report.overflowX > 1) console.warn('  ! conteúdo excede a área:', name, report)
  await page.screenshot({ path: target })
  await page.close()
  console.log('social', name, `${w * scale}×${h * scale}`)
}

for (const piece of pieces) if (!only || piece.name.includes(only)) await render(piece)
if (!only || 'feed-preview'.includes(only)) await render({ name: 'feed-preview/feed-preview.png', w: 1080, h: 1650, html: feedHtml })
await browser.close()
fs.rmSync(tmp, { recursive: true, force: true })

// Otimização opcional (Pillow): paleta de 256 cores nas peças chapadas; peças com fotografia ficam intactas.
const flat = pieces.filter(p => !/projeto|case-agenda-emi-0[12]|story-projeto/.test(p.name) && (!only || p.name.includes(only))).map(p => path.join(out, p.name))
if (flat.length) {
  const py = 'import sys\nfrom PIL import Image\nfor f in sys.argv[1:]:\n    Image.open(f).convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(f, optimize=True)\n'
  const r = spawnSync('python3', ['-c', py, ...flat], { stdio: 'ignore' })
  console.log(r.status === 0 ? `otimizadas ${flat.length} peças chapadas` : 'Pillow indisponível: PNGs mantidos sem otimização')
}
