import * as THREE from 'three'
import { FONTS } from '../config'
import { rng } from './math'

export async function loadFonts(base = 'assets/fonts/') {
  for (const f of Object.values(FONTS)) {
    const face = new FontFace(f.family, `url(${base}${f.file})`, { weight: f.weight })
    await face.load(); (document.fonts as any).add(face)
  }
  await document.fonts.ready
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d')!
  return { c, ctx }
}

export function canvasTexture(c: HTMLCanvasElement, aniso = 8) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}

/** Fonte no formato CSS com tracking (em). Títulos da marca: Archivo 900, caixa alta, -0.045em. */
export function setFont(ctx: CanvasRenderingContext2D, family: string, weight: number | string, px: number, trackingEm = 0) {
  ctx.font = `${weight} ${px}px "${family}"`
  ;(ctx as any).letterSpacing = `${trackingEm * px}px`
}

/** Mapa de normais de micro-grão (cerâmica fosca), gerado por semente. */
export function grainNormalMap(size = 512, seed = 3, strength = 0.9) {
  const r = rng(seed)
  const h = new Float32Array(size * size)
  // ruído de valor em 2 oitavas, suavizado
  for (let i = 0; i < h.length; i++) h[i] = r()
  const blur = (src: Float32Array) => {
    const o = new Float32Array(src.length)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let s = 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += src[((y + dy + size) % size) * size + ((x + dx + size) % size)]
      o[y * size + x] = s / 9
    }
    return o
  }
  const h2 = blur(h)
  const { c, ctx } = makeCanvas(size, size)
  const img = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const dx = (h2[y * size + ((x + 1) % size)] - h2[y * size + ((x - 1 + size) % size)]) * strength
    const dy = (h2[((y + 1) % size) * size + x] - h2[((y - 1 + size) % size) * size + x]) * strength
    const n = new THREE.Vector3(-dx, -dy, 1).normalize()
    img.data[i * 4] = (n.x * 0.5 + 0.5) * 255; img.data[i * 4 + 1] = (n.y * 0.5 + 0.5) * 255; img.data[i * 4 + 2] = (n.z * 0.5 + 0.5) * 255; img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace
  return t
}

/** Sombra de contato (AO falso): gradiente radial escuro para um plano no chão. */
export function contactShadowTexture(size = 256) {
  const { c, ctx } = makeCanvas(size, size)
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.35, 'rgba(0,0,0,0.28)'); g.addColorStop(0.7, 'rgba(0,0,0,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}
