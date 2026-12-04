// Composição por formato: o vertical e o horizontal não são recortes um do outro, cada um tem sua encenação.
import type { FormatId } from './config'
import type { V3, Key } from './core/math'
import { ease } from './core/math'

export const HOVER = 0.32                 // o símbolo levita: base em y = HOVER
export const CORE = (): V3 => [0, HOVER + 1, 0]   // centro do ponto laranja

export type CamKey = { t: number; pos: V3; tgt: V3; fov: number; ap: number; focus?: V3; e?: (t: number) => number }
export type Layout = {
  card: { w: number; h: number; d: number }
  tile: { w: number; h: number; d: number }
  node: { w: number; h: number; d: number }
  main: { p: V3; r: V3 }[]
  noise: { x: [number, number]; y: [number, number]; z: [number, number]; s: number }
  panel: { c: V3; ry: number; w: number; h: number; cols: number }
  flow: { p: V3[]; ry: number; dir: 'down' | 'right' }
  cam: CamKey[]
  hud: { title: number; titleY: number; claimY: number; lockup: { x: number; y: number; w: number; align: 'center' | 'left' } }
}

const io = ease.inOutCubic, oc = ease.outCubic, oq = ease.outQuart, ie = ease.inOutExpo, iq = ease.inOutQuint

export const LAYOUTS: Record<FormatId, Layout> = {
  vertical: {
    card: { w: 1.95, h: 0.56, d: 0.065 }, tile: { w: 1.3, h: 0.86, d: 0.08 }, node: { w: 1.9, h: 0.5, d: 0.08 },
    main: [
      { p: [-0.72, 3.05, 0.2], r: [0.04, 0.2, -0.035] },
      { p: [0.72, 3.7, -0.5], r: [0.06, -0.22, 0.03] },
      { p: [-0.62, 4.4, -0.9], r: [-0.04, 0.16, 0.04] },
      { p: [0.78, 2.55, 0.7], r: [0.02, -0.22, -0.05] },
      { p: [0.45, 5.15, -1.4], r: [0.1, -0.1, 0.02] },
      { p: [-0.05, 0.62, 1.7], r: [-0.06, 0.06, -0.015] },
    ],
    noise: { x: [-2.0, 2.0], y: [0.5, 5.9], z: [-2.8, 1.8], s: 0.8 },
    panel: { c: [0, 3.78, -1.6], ry: 0, w: 2.94, h: 3.1, cols: 2 },
    flow: { p: [0, 1, 2, 3, 4].map(i => [0, 8.95 - i * 0.68, -1.15] as V3), ry: 0, dir: 'down' },
    cam: [
      { t: 0, pos: [-0.66, 1.16, 0.98], tgt: [0.0, 1.22, 0.1], fov: 30, ap: 0.006, focus: [0.0, 1.22, 0.24] },
      { t: 1.25, pos: [-0.6, 1.3, 1.75], tgt: [0.0, 1.28, 0.1], fov: 30, ap: 0.0045, e: io },
      { t: 2.7, pos: [0.15, 2.45, 9.6], tgt: [0, 2.35, 0], fov: 34, ap: 0.0012, focus: [0, 1.3, 0.6], e: oq },
      { t: 9.0, pos: [-0.35, 2.4, 8.4], tgt: [0, 2.4, 0], fov: 34, ap: 0.0014, focus: [0, 1.6, 1.2], e: io },
      { t: 9.8, pos: [-0.2, 2.1, 7.4], tgt: [0, 2.0, 0], fov: 34, ap: 0.0016, focus: [0, 1.4, 0.3], e: io },
      { t: 11.7, pos: [0.3, 1.5, 3.3], tgt: [0, 1.36, 0], fov: 32, ap: 0.0034, focus: [0, 1.33, 0.25], e: iq },
      { t: 12.0, pos: [0.3, 1.5, 3.2], tgt: [0, 1.36, 0], fov: 32, ap: 0.0034, focus: [0, 1.33, 0.25], e: io },
      { t: 13.5, pos: [-1.3, 3.0, 11.0], tgt: [0, 2.75, -0.8], fov: 34, ap: 0.0008, focus: [0, 2.6, -0.6], e: oq },
      { t: 15.9, pos: [1.1, 2.9, 10.4], tgt: [0, 2.75, -0.8], fov: 34, ap: 0.0008, focus: [0, 2.6, -0.6], e: io },
      { t: 16.25, pos: [0.9, 3.55, 6.9], tgt: [0, 3.68, -1.6], fov: 34, ap: 0.0012, focus: [0, 3.78, -1.5], e: oc },
      { t: 17.8, pos: [-0.6, 3.8, 6.4], tgt: [0, 3.72, -1.6], fov: 34, ap: 0.0012, focus: [0, 3.78, -1.5], e: io },
      { t: 18.2, pos: [0, 7.6, 7.4], tgt: [0, 7.6, -1.15], fov: 34, ap: 0.0012, focus: [0, 7.6, -1.1], e: ie },
      { t: 19.9, pos: [0.45, 7.45, 6.9], tgt: [0, 7.55, -1.15], fov: 34, ap: 0.0012, focus: [0, 7.6, -1.1], e: io },
      { t: 20.6, pos: [0, 5.5, 20.0], tgt: [0, 5.45, -0.8], fov: 34, ap: 0.0003, focus: [0, 4.8, -0.8], e: ie },
      { t: 21.9, pos: [0.7, 5.45, 19.2], tgt: [0, 5.4, -0.8], fov: 34, ap: 0.0003, focus: [0, 4.8, -0.8], e: io },
      { t: 22.9, pos: [0, 1.7, 9.0], tgt: [0, 1.9, 0], fov: 32, ap: 0.0012, focus: [0, 1.3, 0.2], e: iq },
      { t: 24.9, pos: [-1.4, 1.75, 8.6], tgt: [0, 1.85, 0], fov: 32, ap: 0.0012, focus: [0, 1.3, 0.2], e: io },
      { t: 25.7, pos: [-0.9, 1.7, 8.4], tgt: [0, 0.35, 0], fov: 32, ap: 0.0008, focus: [0, 1.3, 0.2], e: io },
      { t: 30, pos: [-1.55, 1.7, 8.35], tgt: [0, 0.35, 0], fov: 32, ap: 0.0008, focus: [0, 1.3, 0.2], e: io },
    ],
    hud: { title: 92, titleY: 0.2, claimY: 0.2, lockup: { x: 0.5, y: 0.72, w: 0.78, align: 'center' } },
  },
  horizontal: {
    card: { w: 2.3, h: 0.66, d: 0.07 }, tile: { w: 1.3, h: 0.86, d: 0.08 }, node: { w: 1.3, h: 0.48, d: 0.08 },
    main: [
      { p: [-2.55, 2.8, 0.0], r: [0.04, 0.24, -0.035] },
      { p: [2.6, 2.35, -0.5], r: [0.05, -0.26, 0.03] },
      { p: [-2.45, 1.15, 0.95], r: [-0.06, 0.2, 0.04] },
      { p: [2.45, 0.95, 1.15], r: [-0.04, -0.22, -0.04] },
      { p: [1.6, 3.55, -1.6], r: [0.1, -0.16, 0.02] },
      { p: [0.15, 0.85, 2.8], r: [-0.05, 0.05, -0.015] },
    ],
    noise: { x: [-4.6, 4.6], y: [0.45, 4.1], z: [-2.6, 3.2], s: 0.82 },
    panel: { c: [3.25, 1.78, -1.4], ry: -0.24, w: 4.42, h: 2.08, cols: 3 },
    flow: { p: [0, 1, 2, 3, 4].map(i => [0.55 + i * 1.42, 4.35, -1.05] as V3), ry: -0.12, dir: 'right' },
    cam: [
      { t: 0, pos: [-0.66, 1.16, 0.98], tgt: [0.0, 1.22, 0.1], fov: 22, ap: 0.006, focus: [0.0, 1.22, 0.24] },
      { t: 1.25, pos: [-0.6, 1.3, 1.75], tgt: [0.0, 1.28, 0.1], fov: 22, ap: 0.0045, e: io },
      { t: 2.7, pos: [0.15, 1.75, 10.4], tgt: [0, 1.6, 0], fov: 26, ap: 0.0012, focus: [0, 1.3, 0.6], e: oq },
      { t: 9.0, pos: [-0.4, 1.7, 9.2], tgt: [0, 1.6, 0], fov: 26, ap: 0.0014, focus: [0, 1.5, 1.0], e: io },
      { t: 9.8, pos: [-0.25, 1.6, 8.2], tgt: [0, 1.5, 0], fov: 26, ap: 0.0016, focus: [0, 1.4, 0.3], e: io },
      { t: 11.7, pos: [0.3, 1.45, 3.6], tgt: [0, 1.36, 0], fov: 24, ap: 0.0034, focus: [0, 1.33, 0.25], e: iq },
      { t: 12.0, pos: [0.3, 1.45, 3.5], tgt: [0, 1.36, 0], fov: 24, ap: 0.0034, focus: [0, 1.33, 0.25], e: io },
      { t: 13.5, pos: [0.4, 2.3, 11.2], tgt: [1.9, 1.7, -0.6], fov: 28, ap: 0.0008, focus: [1.5, 1.6, -0.6], e: oq },
      { t: 15.9, pos: [2.6, 2.2, 10.8], tgt: [2.0, 1.7, -0.6], fov: 28, ap: 0.0008, focus: [1.5, 1.6, -0.6], e: io },
      { t: 16.25, pos: [3.9, 2.05, 6.2], tgt: [3.2, 1.8, -1.4], fov: 28, ap: 0.0012, focus: [3.25, 1.78, -1.3], e: oc },
      { t: 17.8, pos: [2.5, 2.2, 5.9], tgt: [3.3, 1.8, -1.4], fov: 28, ap: 0.0012, focus: [3.25, 1.78, -1.3], e: io },
      { t: 18.2, pos: [2.4, 4.65, 7.4], tgt: [3.45, 4.4, -1.05], fov: 30, ap: 0.0012, focus: [3.4, 4.35, -1.0], e: ie },
      { t: 19.9, pos: [3.9, 4.6, 7.2], tgt: [3.5, 4.4, -1.05], fov: 30, ap: 0.0012, focus: [3.4, 4.35, -1.0], e: io },
      { t: 20.6, pos: [2.4, 3.55, 14.6], tgt: [2.3, 3.4, -0.8], fov: 28, ap: 0.0003, focus: [2.9, 2.3, -0.8], e: ie },
      { t: 21.9, pos: [1.9, 3.55, 14.0], tgt: [2.3, 3.4, -0.8], fov: 28, ap: 0.0003, focus: [2.9, 2.3, -0.8], e: io },
      { t: 22.9, pos: [0, 1.55, 7.2], tgt: [0, 1.35, 0], fov: 26, ap: 0.0012, focus: [0, 1.3, 0.2], e: iq },
      { t: 24.65, pos: [-1.5, 1.65, 6.95], tgt: [0, 1.35, 0], fov: 26, ap: 0.0012, focus: [0, 1.3, 0.2], e: io },
      { t: 25.15, pos: [-1.6, 1.6, 7.9], tgt: [1.75, 1.3, 0], fov: 26, ap: 0.0008, focus: [0, 1.3, 0.2], e: io },
      { t: 30, pos: [-2.5, 1.6, 7.6], tgt: [1.75, 1.3, 0], fov: 26, ap: 0.0008, focus: [0, 1.3, 0.2], e: io },
    ],
    hud: { title: 104, titleY: 0.18, claimY: 0.22, lockup: { x: 0.5, y: 0.5, w: 0.4, align: 'left' } },
  },
}
export type { Key }
