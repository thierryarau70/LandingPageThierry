// Utilitários determinísticos: nada aqui depende do relógio do sistema. O mesmo t sempre gera o mesmo quadro.
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a))
export const remap = (v: number, a: number, b: number, c: number, d: number) => lerp(c, d, invLerp(a, b, v))
export const smoothstep = (a: number, b: number, v: number) => { const t = invLerp(a, b, v); return t * t * (3 - 2 * t) }

export const ease = {
  linear: (t: number) => t,
  inQuad: (t: number) => t * t,
  inCubic: (t: number) => t * t * t,
  inQuart: (t: number) => t ** 4,
  outCubic: (t: number) => 1 - (1 - t) ** 3,
  outQuart: (t: number) => 1 - (1 - t) ** 4,
  outExpo: (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  inOutQuint: (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2),
  inOutExpo: (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2),
  // "magnético": acelera muito no fim, como algo sendo puxado por um ímã
  magnet: (t: number) => t ** 3.2,
  inBack: (t: number, s = 1.7) => t * t * ((s + 1) * t - s),
}
export type Ease = (t: number) => number

/** Mola amortecida analítica (sub-amortecida): resposta ao degrau de 0 → 1 iniciada em dt = 0. */
export function spring(dt: number, freq = 2.2, damping = 0.45) {
  if (dt <= 0) return 0
  const w = 2 * Math.PI * freq, z = damping, wd = w * Math.sqrt(1 - z * z)
  return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + (z * w / wd) * Math.sin(wd * dt))
}
/** Impulso amortecido: começa em 0, sobe e oscila até parar (reação a um "empurrão"). Pico ≈ 1. */
export function impulse(dt: number, freq = 2.5, damping = 0.35) {
  if (dt <= 0) return 0
  const w = 2 * Math.PI * freq, wd = w * Math.sqrt(1 - damping * damping)
  return Math.exp(-damping * w * dt) * Math.sin(wd * dt) * 1.35
}

/** Gerador pseudoaleatório com semente (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
/** Ruído suave 1D determinístico (soma de senoides incomensuráveis), faixa ≈ [-1, 1]. */
export const wobble = (t: number, seed = 0) =>
  (Math.sin(t * 1.13 + seed * 12.9) * 0.5 + Math.sin(t * 2.37 + seed * 7.3) * 0.3 + Math.sin(t * 4.71 + seed * 3.1) * 0.2)

/** Trilha de quadros-chave numéricos com easing por segmento. */
export type Key<T> = { t: number; v: T; e?: Ease }
export function track(keys: Key<number>[], t: number) {
  if (t <= keys[0].t) return keys[0].v
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i]
    if (t <= b.t) return lerp(a.v, b.v, (b.e ?? ease.inOutCubic)((t - a.t) / (b.t - a.t)))
  }
  return keys[keys.length - 1].v
}
export type V3 = [number, number, number]
export function track3(keys: Key<V3>[], t: number): V3 {
  if (t <= keys[0].t) return [...keys[0].v]
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i]
    if (t <= b.t) { const k = (b.e ?? ease.inOutCubic)((t - a.t) / (b.t - a.t)); return [lerp(a.v[0], b.v[0], k), lerp(a.v[1], b.v[1], k), lerp(a.v[2], b.v[2], k)] }
  }
  return [...keys[keys.length - 1].v]
}
