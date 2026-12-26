// Mapa de batidas e roteiro de eventos. A imagem e o som leem daqui, então ficam sempre em sincronia.
import { BEAT, COPY, FREEZE, DURATION, BPM, SCENES } from './config'

export const NOISE_TIMES = [6.5, 7.25, 7.5, 7.75, 8.0, 8.25, 8.5, 8.625, 8.75, 8.875, 9.0, 9.125, 9.25, 9.375, 9.5, 9.5625, 9.625, 9.6875]
export const MAIN_TIMES = COPY.problems.map(p => p.t)
/** Cartões de ruído são puxados para o núcleo (ponto laranja). */
export const ABSORB = NOISE_TIMES.map((_, i) => ({ start: 12.0 + i * 0.03, dur: 0.42 }))
/** Os 6 cartões principais viram módulos do sistema, um por batida. */
export const SNAP_TIMES = [12.5, 13.0, 13.5, 14.0, 14.5, 15.0]
export const FLIGHT = 0.5
export const PANEL = { start: 12.15, end: 12.9 }
export const LOCK_TIME = 15.5
export const WHIP = { start: 17.8, end: 18.2 }
export const FLOW_TIMES = [0, 1, 2, 3, 4].map(i => 18.375 + i * 0.375)
export const WIDE = { start: 19.9, end: 20.6 }
export const POWER_DOWN = [22.0, 22.25, 22.5]
export const DARK = { start: 22.0, end: 22.9 }
export const CLAIM = { l1: 22.75, l2: 23.25, out: 24.75 }
export const LOCKUP = 25.0
export const SERVICES_T = 25.6
export const URL_T = 26.2

/** Escala de tempo da animação "viva" (congela na sobrecarga e volta no drop). */
export function timeScale(t: number) {
  if (t < FREEZE.start) return 1
  if (t < FREEZE.end) { const k = (t - FREEZE.start) / (FREEZE.end - FREEZE.start); return 1 - k * k * (3 - 2 * k) }
  if (t < 12) return 0.0
  return 1
}
/** Tempo local integrado (τ). Fechado analiticamente para ser determinístico e barato. */
export function localTime(t: number) {
  if (t < FREEZE.start) return t
  const d = FREEZE.end - FREEZE.start
  if (t < FREEZE.end) {
    // ∫ (1 - smoothstep) = k - (k^3 - k^4/2) ... integrado em unidades de d
    const k = (t - FREEZE.start) / d
    return FREEZE.start + d * (k - (k ** 3 - k ** 4 / 2))
  }
  const frozen = FREEZE.start + d * 0.5
  return t < 12 ? frozen : frozen + (t - 12)
}

export type Cue = { t: number; type: string; v?: number; pan?: number; n?: number; dur?: number }
/** Lista de efeitos sonoros (camada independente da trilha). */
export function cues(): Cue[] {
  const c: Cue[] = []
  c.push({ t: 0.05, type: 'air', dur: 2.2 })
  c.push({ t: 0.9, type: 'whooshRev', dur: 1.1, v: 0.5 })
  c.push({ t: 1.5, type: 'ping', v: 0.55, n: 0 })
  COPY.problems.forEach((p, i) => c.push({ t: p.t, type: 'ping', v: 0.8 + i * 0.03, n: i % 3, pan: [-0.4, 0.45, -0.25, 0.35, -0.5, 0.2][i] }))
  NOISE_TIMES.forEach((t, i) => c.push({ t, type: 'pop', v: 0.35 + 0.25 * (i / NOISE_TIMES.length), pan: (i % 2 ? 1 : -1) * (0.3 + (i % 5) * 0.12), n: i }))
  c.push({ t: FREEZE.start, type: 'tapeStop', dur: 0.55 })
  c.push({ t: 10.45, type: 'tick', v: 0.6 })
  c.push({ t: 10.5, type: 'riser', dur: 1.5 })
  c.push({ t: 11.0, type: 'whooshRev', dur: 1.0, v: 0.9 })
  c.push({ t: 12.0, type: 'impact', v: 1 })
  c.push({ t: 12.0, type: 'magnet', dur: 0.75 })
  SNAP_TIMES.forEach((t, i) => c.push({ t, type: 'snap', v: 0.75 + 0.05 * i, pan: [-0.5, 0.5, -0.3, 0.3, -0.15, 0.15][i], n: i }))
  c.push({ t: LOCK_TIME, type: 'lock', v: 0.9 })
  c.push({ t: 16.0, type: 'click', v: 0.6 })
  c.push({ t: WHIP.start, type: 'whoosh', dur: 0.45, v: 0.8 })
  FLOW_TIMES.forEach((t, i) => c.push({ t, type: 'tick', v: 0.55, n: i, pan: -0.6 + i * 0.3 }))
  c.push({ t: FLOW_TIMES[4] + 0.06, type: 'chime', v: 0.55 })
  c.push({ t: WIDE.start, type: 'whoosh', dur: 0.6, v: 0.55 })
  POWER_DOWN.forEach((t, i) => c.push({ t, type: 'clack', v: 0.85 - i * 0.1, pan: [-0.4, 0.4, 0][i] }))
  c.push({ t: 22.75, type: 'sub', v: 0.8 })
  c.push({ t: 23.6, type: 'sweep', dur: 1.2, v: 0.45 })
  c.push({ t: 28.3, type: 'sweep', dur: 1.3, v: 0.3 })
  c.push({ t: LOCKUP - 1.0, type: 'whooshRev', dur: 1.0, v: 0.6 })
  c.push({ t: LOCKUP, type: 'signature', v: 1 })
  return c
}

export const AUDIO_META = { duration: DURATION, bpm: BPM, beat: BEAT, scenes: SCENES, freeze: FREEZE }
