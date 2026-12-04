// Camada tipográfica 2D (composta sobre o 3D sem tone mapping, cores exatas da marca).
import { COPY, PALETTE, SCENE_LIST, FormatId } from '../config'
import { Layout } from '../layout'
import { CLAIM, LOCKUP, SERVICES_T, URL_T } from '../timeline'
import { setFont } from '../core/canvas'
import { clamp, ease, invLerp, smoothstep } from '../core/math'

type C = CanvasRenderingContext2D
const P = PALETTE

/** Título da marca: Archivo 900, caixa alta, -0.045em, terminando no quadrado laranja. Revelação por máscara + desfoque. */
function title(ctx: C, text: string, cx: number, y: number, px: number, inK: number, outK: number, color: string, align: 'center' | 'left' = 'center') {
  const words = text.toUpperCase().split(' ')
  setFont(ctx, 'Archivo', 900, px, -0.045)
  const space = px * 0.24
  const widths = words.map(w => ctx.measureText(w).width)
  const capH = ctx.measureText('H').actualBoundingBoxAscent
  const dot = capH * 0.26, gap = capH * 0.07
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1) + gap + dot
  let x = align === 'center' ? cx - total / 2 : cx
  words.forEach((w, i) => {
    const k = ease.outQuart(clamp(inK * (words.length + 1.2) - i * 1.0))
    const o = ease.inCubic(clamp(outK * (words.length + 1) - i * 0.6))
    const off = (1 - k) * px * 0.95 - o * px * 0.95
    ctx.save()
    ctx.beginPath(); ctx.rect(x - px * 0.1, y - capH - px * 0.12, widths[i] + px * 0.2, capH + px * 0.3); ctx.clip()
    const blur = (1 - k) * px * 0.06 + o * px * 0.06
    ctx.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : 'none'
    ctx.fillStyle = color; ctx.globalAlpha = clamp(k * 1.4) * (1 - o)
    ctx.fillText(w, x, y + off)
    ctx.restore()
    x += widths[i] + (i < words.length - 1 ? space : gap)
  })
  // ponto final laranja (entra por último, com escala)
  const kd = ease.outQuart(clamp(inK * (words.length + 1.2) - words.length * 1.0 + 0.2)), od = ease.inCubic(clamp(outK * (words.length + 1) - words.length * 0.6))
  const s = dot * kd * (1 - od)
  ctx.fillStyle = P.signal; ctx.fillRect(x + (dot - s) / 2, y - dot + (dot - s) / 2, s, s)
}

function mono(ctx: C, text: string, x: number, y: number, px: number, color: string, alpha: number, align: CanvasTextAlign = 'left') {
  if (alpha <= 0) return
  setFont(ctx, 'IBM Plex Mono', 500, px, 0.08); ctx.textAlign = align; ctx.fillStyle = color; ctx.globalAlpha = alpha
  ctx.fillText(text, x, y); ctx.globalAlpha = 1; ctx.textAlign = 'left'
}

export class KineticTitle {
  private logo: HTMLImageElement
  constructor(readonly ctx: C, readonly W: number, readonly H: number, readonly fmt: FormatId, readonly L: Layout) {
    this.logo = new Image(); this.logo.src = 'assets/logos/horizontal-on-dark.svg'
  }
  ready() { return this.logo.decode() }
  draw(t: number) {
    const { ctx, W, H, L } = this, u = Math.min(W, H) / 1080, vert = this.fmt === 'vertical'
    ctx.clearRect(0, 0, W, H)
    ctx.textBaseline = 'alphabetic'
    const m = 56 * u
    // --- moldura editorial (cenas 02–05)
    const chrome = smoothstep(2.2, 2.8, t) * (1 - smoothstep(21.7, 22.0, t))
    if (chrome > 0) {
      const sc = SCENE_LIST.find(s => t >= s.a && t < s.b) ?? SCENE_LIST[0]
      const px = 19 * u, top = m + px
      mono(ctx, COPY.title, m, top, px, P.inkSoft, chrome)
      mono(ctx, `0${sc.n} / 06`, W - m, top, px, P.inkSoft, chrome, 'right')
      ctx.globalAlpha = chrome * 0.5; ctx.fillStyle = P.inkSoft
      const draw = ease.inOutCubic(invLerp(2.2, 3.2, t)); ctx.fillRect(m, top + 14 * u, (W - 2 * m) * draw, Math.max(1, u))
      ctx.globalAlpha = 1
      mono(ctx, COPY.coords, m, H - m, px, P.inkSoft, chrome * 0.9)
    }
    // --- sobrecarga
    const tp = L.hud.title * u
    { const a = 10.42, b = 11.72
      if (t > a - 0.05 && t < b + 0.4) {
        const lines = vert ? ['Chega de', 'improviso'] : ['Chega de improviso']
        const y0 = H * (vert ? 0.19 : 0.2)
        lines.forEach((ln, i) => {
          const isLast = i === lines.length - 1
          const inK = invLerp(a + i * 0.25, a + i * 0.25 + 0.55, t), outK = invLerp(b, b + 0.3, t)
          if (isLast) title(ctx, ln, W / 2, y0 + i * tp * 0.98, tp * (vert ? 1.15 : 1.1), inK, outK, P.carbon)
          else titleNoDot(ctx, ln, W / 2, y0 + i * tp * 0.98, tp * (vert ? 1.15 : 1.1), inK, outK, P.carbon)
        })
      }
    }
    // --- verbos
    COPY.verbs.forEach((v, i) => {
      const a = [16.08, 18.2, 20.1][i], b = [17.62, 19.78, 21.72][i]
      if (t > a - 0.05 && t < b + 0.35) {
        const px = tp * (vert ? 1.2 : 1.15)
        const x = vert ? W / 2 : m * 1.6, y = vert ? H * 0.135 : H * 0.2
        title(ctx, v, x, y, px, invLerp(a, a + 0.5, t), invLerp(b, b + 0.3, t), P.carbon, vert ? 'center' : 'left')
      }
    })
    // aviso conceitual
    { const k = smoothstep(16.3, 16.8, t) * (1 - smoothstep(21.6, 21.9, t))
      mono(ctx, COPY.concept, vert ? W / 2 : W - m, H - m, 18 * u, P.inkSoft, k, vert ? 'center' : 'right') }
    // --- afirmação final (sobre o escuro)
    { const px = tp * (vert ? 0.98 : 0.9), y0 = vert ? H * 0.16 : H * 0.17
      if (t > CLAIM.l1 - 0.05 && t < CLAIM.out + 0.4) {
        const outK = invLerp(CLAIM.out, CLAIM.out + 0.3, t)
        if (vert) {
          title(ctx, COPY.claim[0], W / 2, y0, px, invLerp(CLAIM.l1, CLAIM.l1 + 0.5, t), outK, P.paper)
          title(ctx, COPY.claim[1], W / 2, y0 + px * 1.05, px, invLerp(CLAIM.l2, CLAIM.l2 + 0.5, t), outK, P.paper)
        } else {
          title(ctx, COPY.claim[0], W / 2, y0, px, invLerp(CLAIM.l1, CLAIM.l1 + 0.5, t), outK, P.paper)
          title(ctx, COPY.claim[1], W / 2, H - y0 + px * 0.4, px, invLerp(CLAIM.l2, CLAIM.l2 + 0.5, t), outK, P.paper)
        }
      }
    }
    // --- assinatura
    if (t > LOCKUP - 0.05) {
      const lk = L.hud.lockup, lw = W * lk.w, lh = lw * (104 / 1120.2)
      const x0 = lk.align === 'center' ? W * lk.x - lw / 2 : W * lk.x, y0 = H * lk.y - lh / 2
      const k = ease.inOutQuint(invLerp(LOCKUP, LOCKUP + 0.7, t))
      ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, y0 - lh, (lw + 8) * k, lh * 3); ctx.clip()
      ctx.drawImage(this.logo, x0, y0, lw, lh); ctx.restore()
      // régua 1px desenhando
      ctx.fillStyle = P.concrete; ctx.globalAlpha = 0.55
      ctx.fillRect(x0, y0 + lh + 34 * u, lw * ease.inOutCubic(invLerp(LOCKUP + 0.4, LOCKUP + 1.0, t)), Math.max(1, u)); ctx.globalAlpha = 1
      const sp = vert ? 23 * u : 19 * u
      const ax = lk.align === 'center' ? W * lk.x : x0, al: CanvasTextAlign = lk.align === 'center' ? 'center' : 'left'
      const sk = ease.outCubic(invLerp(SERVICES_T, SERVICES_T + 0.5, t))
      const services = vert ? COPY.services.split(' · ') : [COPY.services]
      services.forEach((s, i) => mono(ctx, s + (vert && i < services.length - 1 ? '' : ''), ax, y0 + lh + 84 * u + i * sp * 1.7 + (1 - sk) * 10 * u, sp, P.concrete, sk * clamp(sk * 3 - i * 0.5), al))
      const uk = ease.outCubic(invLerp(URL_T, URL_T + 0.5, t))
      const yU = y0 + lh + 84 * u + services.length * sp * 1.7 + 40 * u
      setFont(ctx, 'Space Grotesk', 500, (vert ? 34 : 33) * u, -0.01); ctx.textAlign = al; ctx.fillStyle = P.paper; ctx.globalAlpha = uk
      ctx.fillText(COPY.url, ax, yU + (1 - uk) * 10 * u)
      ctx.fillStyle = P.concrete; setFont(ctx, 'Space Grotesk', 500, (vert ? 26 : 24) * u, -0.01)
      ctx.fillText(COPY.handle, ax, yU + 44 * u + (1 - uk) * 10 * u)
      ctx.globalAlpha = 1; ctx.textAlign = 'left'
    }
  }
}
function titleNoDot(ctx: C, text: string, cx: number, y: number, px: number, inK: number, outK: number, color: string) {
  // mesma revelação, sem o ponto (primeira linha de um título quebrado)
  const words = text.toUpperCase().split(' ')
  setFont(ctx, 'Archivo', 900, px, -0.045)
  const space = px * 0.24, widths = words.map(w => ctx.measureText(w).width), capH = ctx.measureText('H').actualBoundingBoxAscent
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1)
  let x = cx - total / 2
  words.forEach((w, i) => {
    const k = ease.outQuart(clamp(inK * (words.length + 1.2) - i)), o = ease.inCubic(clamp(outK * (words.length + 1) - i * 0.6))
    ctx.save(); ctx.beginPath(); ctx.rect(x - px * 0.1, y - capH - px * 0.12, widths[i] + px * 0.2, capH + px * 0.3); ctx.clip()
    const blur = (1 - k) * px * 0.06 + o * px * 0.06; ctx.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : 'none'
    ctx.fillStyle = color; ctx.globalAlpha = clamp(k * 1.4) * (1 - o); ctx.fillText(w, x, y + (1 - k) * px * 0.95 - o * px * 0.95); ctx.restore()
    x += widths[i] + space
  })
}
