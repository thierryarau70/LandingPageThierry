import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { makeCanvas, canvasTexture } from '../core/canvas'
import { makeCardMat, makeFaceMat } from '../scene/PhysicalMaterial'
import { drawNotification, drawModule } from './faces'

const PX = 520   // pixels de textura por unidade de mundo

/** Placa física (chanfro, espessura, sombra) com face impressa. Frente = notificação; verso opcional = módulo do sistema. */
export class FloatingNotification3D {
  readonly root = new THREE.Group()
  readonly notif = new THREE.Group()
  readonly tile = new THREE.Group()
  private moduleCtx?: CanvasRenderingContext2D
  private moduleTex?: THREE.CanvasTexture
  private mW = 0; private mH = 0
  constructor(size: { w: number; h: number; d: number }, from: string, text: string, main: boolean, tileSize?: { w: number; h: number; d: number }, readonly moduleIndex = -1) {
    this.root.add(this.notif)
    this.notif.add(slab(size))
    const { c, ctx } = makeCanvas(Math.round(size.w * PX), Math.round(size.h * PX))
    drawNotification(ctx, c.width, c.height, from, text, main)
    this.notif.add(face(size, canvasTexture(c)))
    if (tileSize) {
      this.tile.add(slab(tileSize))
      const m = makeCanvas(Math.round(tileSize.w * PX), Math.round(tileSize.h * PX))
      this.moduleCtx = m.ctx; this.mW = m.c.width; this.mH = m.c.height
      this.moduleTex = canvasTexture(m.c)
      this.tile.add(face(tileSize, this.moduleTex))
      this.tile.rotation.y = Math.PI       // verso
      this.tile.visible = false
      this.root.add(this.tile)
      this.drawModule(0, 0, 1)
    }
  }
  /** Lado visível conforme o giro (0 = frente, 1 = verso). */
  side(flip: number) {
    const back = flip >= 0.5
    this.notif.visible = !back; this.tile.visible = back
  }
  drawModule(p: number, t: number, power: number) {
    if (!this.moduleCtx) return
    drawModule(this.moduleCtx, this.mW, this.mH, this.moduleIndex, p, t, power)
    this.moduleTex!.needsUpdate = true
  }
}

const geoCache = new Map<string, THREE.BufferGeometry>()
function slab(s: { w: number; h: number; d: number }) {
  const k = `${s.w}|${s.h}|${s.d}`
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(s.w, s.h, s.d, 4, Math.min(0.028, s.d * 0.42)))
  const m = new THREE.Mesh(geoCache.get(k)!, sharedCard()); m.castShadow = m.receiveShadow = true
  return m
}
let _card: THREE.Material | null = null
const sharedCard = () => (_card ??= makeCardMat())
function face(s: { w: number; h: number; d: number }, tex: THREE.Texture) {
  const inset = 0.03
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w - inset, s.h - inset), makeFaceMat(tex))
  m.position.z = s.d / 2 + 0.0015; m.receiveShadow = true
  return m
}
