// Desenho 2D das faces impressas (notificações, módulos, nós do fluxo). Tudo vetorial em canvas, fontes da marca.
import { PALETTE, COPY } from '../config'
import { setFont } from '../core/canvas'
import { clamp, ease, invLerp } from '../core/math'

type C = CanvasRenderingContext2D
// tinta mais escura que a da tela: a face impressa recebe luz, reflexo e tone mapping, que clareiam o preto
const P = { ...PALETTE, carbon: '#000000', inkSoft: '#1E1C19' }

export function fitText(ctx: C, text: string, family: string, weight: number, px: number, maxW: number, track = 0) {
  let s = px
  for (; s > 10; s -= 1) { setFont(ctx, family, weight, s, track); if (ctx.measureText(text).width <= maxW) break }
  return s
}

/** Ícone de canal genérico (sem marcas de terceiros), traço Paper sobre quadrado Carbon. */
export function channelGlyph(ctx: C, kind: string, x: number, y: number, s: number) {
  ctx.fillStyle = P.carbon; ctx.fillRect(x, y, s, s)
  ctx.strokeStyle = P.paper; ctx.fillStyle = P.paper; ctx.lineWidth = s * 0.07; ctx.lineJoin = 'miter'
  const u = s / 10, cx = x + s / 2, cy = y + s / 2
  ctx.beginPath()
  if (kind.startsWith('E-MAIL')) { ctx.rect(x + 2.4 * u, y + 3.2 * u, 5.2 * u, 3.6 * u); ctx.moveTo(x + 2.4 * u, y + 3.2 * u); ctx.lineTo(cx, cy + 0.4 * u); ctx.lineTo(x + 7.6 * u, y + 3.2 * u) }
  else if (kind.startsWith('PLANILHA') || kind.startsWith('GRUPO')) { for (let i = 0; i < 3; i++) { ctx.rect(x + 2.6 * u, y + (2.8 + i * 1.6) * u, 4.8 * u, 1.6 * u) } ctx.moveTo(x + 4.4 * u, y + 2.8 * u); ctx.lineTo(x + 4.4 * u, y + 7.6 * u) }
  else if (kind.startsWith('AGENDA')) { ctx.rect(x + 2.6 * u, y + 3 * u, 4.8 * u, 4.4 * u); ctx.moveTo(x + 2.6 * u, y + 4.6 * u); ctx.lineTo(x + 7.4 * u, y + 4.6 * u) }
  else if (kind.startsWith('TAREFAS') || kind.startsWith('NOTA')) { ctx.moveTo(x + 2.8 * u, cy); ctx.lineTo(x + 4.4 * u, y + 6.6 * u); ctx.lineTo(x + 7.4 * u, y + 3.4 * u) }
  else if (kind.startsWith('TELEFONE')) { ctx.rect(x + 3.6 * u, y + 2.4 * u, 2.8 * u, 5.2 * u); ctx.moveTo(x + 4.6 * u, y + 6.6 * u); ctx.lineTo(x + 5.4 * u, y + 6.6 * u) }
  else if (kind.startsWith('COMERCIAL')) { ctx.moveTo(x + 2.6 * u, y + 7 * u); ctx.lineTo(x + 4.4 * u, y + 5 * u); ctx.lineTo(x + 5.6 * u, y + 6 * u); ctx.lineTo(x + 7.4 * u, y + 3.2 * u) }
  else { ctx.rect(x + 2.6 * u, y + 3 * u, 4.8 * u, 3.4 * u); ctx.moveTo(x + 3.8 * u, y + 6.4 * u); ctx.lineTo(x + 3.8 * u, y + 7.6 * u); ctx.lineTo(x + 5 * u, y + 6.4 * u) }
  ctx.stroke()
}

/** Face de notificação. W×H do canvas segue a proporção do cartão. */
export function drawNotification(ctx: C, W: number, H: number, from: string, text: string, main: boolean) {
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = P.card; ctx.fillRect(0, 0, W, H)
  const pad = H * 0.17, ic = H - pad * 2
  channelGlyph(ctx, from, pad, pad, ic)
  const x0 = pad * 2 + ic, maxW = W - x0 - pad * 1.4
  setFont(ctx, 'IBM Plex Mono', 500, H * 0.125, 0.06); ctx.fillStyle = P.inkSoft; ctx.textBaseline = 'alphabetic'
  ctx.fillText(from, x0, pad + H * 0.12)
  ctx.textAlign = 'right'; ctx.fillText('AGORA', W - pad, pad + H * 0.12); ctx.textAlign = 'left'
  const fs = fitText(ctx, text, 'Manrope', 700, H * (main ? 0.2 : 0.19), maxW, -0.01)
  setFont(ctx, 'Manrope', 700, fs, -0.01); ctx.fillStyle = P.carbon
  ctx.fillText(text, x0, H - pad - H * 0.04)
  if (main) { ctx.fillStyle = P.signal; const d = H * 0.055; ctx.fillRect(W - pad - d, pad + H * 0.2, d, d) }
}

/** Nó do fluxo de automação (estado inativo/ativo). */
export function drawFlowNode(ctx: C, W: number, H: number, i: number, label: string, on: number) {
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = P.card; ctx.fillRect(0, 0, W, H)
  const pad = H * 0.2
  setFont(ctx, 'IBM Plex Mono', 500, H * 0.15, 0.06); ctx.fillStyle = P.inkSoft
  ctx.fillText(`0${i + 1}`, pad, pad + H * 0.12)
  const fs = fitText(ctx, label, 'Space Grotesk', 600, H * 0.25, W - pad * 2 - H * 0.3, -0.02)
  setFont(ctx, 'Space Grotesk', 600, fs, -0.02); ctx.fillStyle = on > 0.5 ? P.carbon : '#2B2925'
  ctx.fillText(label, pad, H - pad - H * 0.02)
  // marcador: quadrado vazado → preenchido laranja
  const s = H * 0.16, x = W - pad - s, y = pad
  ctx.strokeStyle = on > 0.5 ? P.signal : '#bdb8ae'; ctx.lineWidth = H * 0.022; ctx.strokeRect(x, y, s, s)
  if (on > 0) { ctx.fillStyle = P.signal; const k = s * clamp(on); ctx.fillRect(x + (s - k) / 2, y + (s - k) / 2, k, k) }
}

/** Módulo do painel: desenhado por quadro (p = segundos desde que encaixou; t = tempo global). */
export function drawModule(ctx: C, W: number, H: number, idx: number, p: number, t: number, power: number) {
  const m = COPY.modules[idx]
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = P.card; ctx.fillRect(0, 0, W, H)
  const pad = H * 0.09, u = H / 100
  setFont(ctx, 'IBM Plex Mono', 500, 6 * u, 0.06); ctx.fillStyle = P.inkSoft
  ctx.fillText(`0${idx + 1} / ${m.title.toUpperCase()}`, pad, pad + 4 * u)
  setFont(ctx, 'Space Grotesk', 600, 10.5 * u, -0.02); ctx.fillStyle = P.carbon
  ctx.fillText(m.title, pad, pad + 19 * u)
  setFont(ctx, 'Manrope', 700, 7.4 * u, 0); ctx.fillStyle = P.inkSoft
  ctx.fillText(m.sub, pad + ctx.measureText(' ').width + measure(ctx, m.title, 10.5 * u), pad + 19 * u)
  // status "ao vivo"
  const live = power > 0.5 && p > 0
  ctx.fillStyle = live ? P.signal : '#c9c4ba'; ctx.fillRect(W - pad - 2.6 * u, pad + 0.6 * u, 2.6 * u, 2.6 * u)
  ctx.strokeStyle = '#e3dfd7'; ctx.lineWidth = Math.max(1, 0.35 * u); ctx.beginPath(); ctx.moveTo(pad, pad + 26 * u); ctx.lineTo(W - pad, pad + 26 * u); ctx.stroke()
  const top = pad + 32 * u, bw = W - pad * 2, bh = H - top - pad
  const a = (d: number) => ease.outCubic(invLerp(0, 0.45, p - d))   // aparição escalonada
  const row = (y: number, h: number, k: number) => { ctx.globalAlpha = k; return y + (1 - k) * 3 * u }
  switch (m.id) {
    case 'inbox': {
      for (let i = 0; i < 3; i++) {
        const y = row(top + i * (bh / 3), bh / 3, a(0.1 + i * 0.12)), done = p > 0.9 + i * 0.45
        ctx.fillStyle = '#e9e5dd'; ctx.fillRect(pad, y + 1 * u, 9 * u, 9 * u)
        ctx.fillStyle = '#cfcac0'; ctx.fillRect(pad + 13 * u, y + 2 * u, bw * 0.38, 2.6 * u); ctx.fillStyle = '#e3dfd7'; ctx.fillRect(pad + 13 * u, y + 6.5 * u, bw * 0.28, 2.2 * u)
        setFont(ctx, 'IBM Plex Mono', 500, 5 * u, 0.04); ctx.textAlign = 'right'
        ctx.fillStyle = done ? P.carbon : '#3A3732'; ctx.fillText(done ? 'RESPONDIDO' : 'NA FILA', W - pad, y + 7 * u); ctx.textAlign = 'left'
        if (done) { setFont(ctx, 'IBM Plex Mono', 500, 5 * u, 0.04); const tw = ctx.measureText('RESPONDIDO').width; ctx.fillStyle = P.signal; ctx.fillRect(W - pad - tw - 4.4 * u, y + 3.8 * u, 2.4 * u, 2.4 * u) }
      }
      break
    }
    case 'pipeline': {
      const cols = ['NOVO', 'CONTATO', 'PROPOSTA', 'FECHADO'], cw = bw / 4
      setFont(ctx, 'IBM Plex Mono', 500, 4.4 * u, 0.04)
      cols.forEach((c, i) => { ctx.globalAlpha = a(i * 0.08); ctx.fillStyle = '#2B2925'; ctx.fillText(c, pad + i * cw, top + 3 * u); ctx.fillStyle = '#f0ede6'; ctx.fillRect(pad + i * cw, top + 6 * u, cw - 2.5 * u, bh - 6 * u) })
      ctx.globalAlpha = 1
      const blocks = [[0, 0], [0, 1], [1, 0], [2, 0], [3, 0]]
      blocks.forEach(([c, r]) => { ctx.globalAlpha = a(0.2 + c * 0.08); ctx.fillStyle = '#d9d4ca'; ctx.fillRect(pad + c * cw + 1.6 * u, top + 8 * u + r * 11 * u, cw - 5.7 * u, 9 * u) })
      // um card atravessa as colunas
      const k = clamp((p - 0.6) / 2.4), pos = ease.inOutCubic(k) * 3
      ctx.globalAlpha = a(0.3); ctx.fillStyle = P.carbon
      ctx.fillRect(pad + pos * cw + 1.6 * u, top + 8 * u + 22 * u, cw - 5.7 * u, 9 * u)
      ctx.fillStyle = P.signal; ctx.fillRect(pad + pos * cw + 3.2 * u, top + 8 * u + 25.3 * u, 2.4 * u, 2.4 * u)
      break
    }
    case 'tasks': {
      for (let i = 0; i < 4; i++) {
        const y = row(top + i * (bh / 4), bh / 4, a(0.1 + i * 0.1)), done = p > 0.8 + i * 0.4
        ctx.strokeStyle = done ? P.carbon : '#bdb8ae'; ctx.lineWidth = 0.7 * u; ctx.strokeRect(pad + 0.4 * u, y + 1.4 * u, 6 * u, 6 * u)
        if (done) { ctx.fillStyle = P.carbon; ctx.fillRect(pad + 1.9 * u, y + 2.9 * u, 3 * u, 3 * u) }
        ctx.fillStyle = done ? '#cfcac0' : '#b3ada2'; ctx.fillRect(pad + 11 * u, y + 3.3 * u, bw * (0.42 + 0.08 * (i % 2)), 2.4 * u)
        ctx.fillStyle = '#ece8e0'; ctx.fillRect(W - pad - 9 * u, y + 1 * u, 9 * u, 7 * u)
        setFont(ctx, 'IBM Plex Mono', 500, 4.4 * u, 0.02); ctx.fillStyle = P.inkSoft; ctx.fillText(['AB', 'CD', 'EF', 'GH'][i], W - pad - 7.6 * u, y + 5.9 * u)
      }
      break
    }
    case 'automation': {
      const n = 4, gap = bw / n, cy = top + bh * 0.45
      ctx.strokeStyle = '#cfcac0'; ctx.lineWidth = 0.8 * u; ctx.beginPath(); ctx.moveTo(pad + 4 * u, cy); ctx.lineTo(pad + bw - 4 * u, cy); ctx.stroke()
      const run = ((t * 0.9) % 1)
      for (let i = 0; i < n; i++) { const x = pad + gap * (i + 0.5); ctx.globalAlpha = a(i * 0.1); ctx.fillStyle = P.card; ctx.fillRect(x - 5 * u, cy - 5 * u, 10 * u, 10 * u); ctx.strokeStyle = P.carbon; ctx.strokeRect(x - 5 * u, cy - 5 * u, 10 * u, 10 * u) }
      ctx.globalAlpha = p > 0.4 ? 1 : 0; ctx.fillStyle = P.signal; ctx.fillRect(pad + 4 * u + run * (bw - 8 * u) - 1.6 * u, cy - 1.6 * u, 3.2 * u, 3.2 * u)
      ctx.globalAlpha = a(0.3); setFont(ctx, 'IBM Plex Mono', 500, 4.4 * u, 0.04); ctx.fillStyle = '#2B2925'
      ctx.fillText('GATILHO → AÇÃO → AVISO', pad, top + bh - 1 * u)
      break
    }
    case 'agenda': {
      const days = ['S', 'T', 'Q', 'Q', 'S'], cw = bw / 5
      setFont(ctx, 'IBM Plex Mono', 500, 4.6 * u, 0.04)
      days.forEach((d, i) => { ctx.globalAlpha = a(i * 0.05); ctx.fillStyle = '#2B2925'; ctx.fillText(d, pad + i * cw, top + 3 * u); ctx.fillStyle = '#f0ede6'; ctx.fillRect(pad + i * cw, top + 6 * u, cw - 2 * u, bh - 6 * u) })
      const slots = [[0, 0.1, 0.25], [1, 0.4, 0.2], [2, 0.05, 0.3], [3, 0.55, 0.25], [4, 0.2, 0.2], [1, 0.05, 0.2], [3, 0.1, 0.3]]
      slots.forEach(([c, y, h], i) => { ctx.globalAlpha = a(0.3 + i * 0.16); ctx.fillStyle = i === 3 ? P.carbon : '#d3cec4'; ctx.fillRect(pad + c * cw + 1.2 * u, top + 7.5 * u + y * (bh - 9 * u), cw - 4.4 * u, h * (bh - 9 * u)) })
      break
    }
    case 'ai': {
      ctx.globalAlpha = a(0.05); ctx.fillStyle = '#f0ede6'; ctx.fillRect(pad, top, bw, 13 * u)
      setFont(ctx, 'Manrope', 700, 5.4 * u, 0); ctx.fillStyle = P.inkSoft
      const msg = '“Oi! Queria um orçamento para…”', shown = Math.floor(clamp((p - 0.2) / 0.9) * msg.length)
      ctx.fillText(msg.slice(0, shown), pad + 3 * u, top + 8.4 * u)
      const tags = ['ORÇAMENTO', 'NOVO LEAD', 'PRIORIDADE']
      setFont(ctx, 'IBM Plex Mono', 500, 4.6 * u, 0.04)
      let x = pad
      tags.forEach((tg, i) => {
        const k = ease.outCubic(invLerp(1.2 + i * 0.3, 1.5 + i * 0.3, p)); const w = ctx.measureText(tg).width + 6 * u
        ctx.globalAlpha = k; ctx.fillStyle = i === 0 ? P.carbon : '#e6e2d9'; ctx.fillRect(x, top + 19 * u, w, 8.5 * u)
        ctx.fillStyle = i === 0 ? P.paper : P.carbon; ctx.fillText(tg, x + 3 * u, top + 24.6 * u); x += w + 2.5 * u
      })
      ctx.globalAlpha = a(0.4); ctx.fillStyle = '#2B2925'; ctx.fillText(p > 1.2 ? 'CLASSIFICADO' : 'CLASSIFICANDO…', pad, top + bh - 1 * u)
      if (p > 1.2) { ctx.fillStyle = P.signal; ctx.fillRect(pad + ctx.measureText('CLASSIFICADO').width + 2 * u, top + bh - 4 * u, 2.4 * u, 2.4 * u) }
      break
    }
  }
  ctx.globalAlpha = 1
  // energia (desligar na revelação): véu escuro
  if (power < 1) { ctx.fillStyle = `rgba(28,28,28,${(1 - power) * 0.92})`; ctx.fillRect(0, 0, W, H) }
}
function measure(ctx: C, s: string, px: number) { setFont(ctx, 'Space Grotesk', 600, px, -0.02); const w = ctx.measureText(s).width; setFont(ctx, 'Manrope', 700, 7.4 * px / 10.5, 0); return w }
