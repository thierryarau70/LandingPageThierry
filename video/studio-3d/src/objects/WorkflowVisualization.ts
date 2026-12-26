import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { COPY } from '../config'
import { Layout, CORE } from '../layout'
import { FLOW_TIMES, WHIP, WIDE, POWER_DOWN } from '../timeline'
import { makeCanvas, canvasTexture } from '../core/canvas'
import { makeCardMat, makeFaceMat, makeGraphite, makeSignal } from '../scene/PhysicalMaterial'
import { drawFlowNode } from './faces'
import { clamp, spring, impulse, ease, invLerp } from '../core/math'

/** Tubo com "preenchimento" laranja que avança (drawRange) e um pulso (cubinho) que percorre o caminho. */
class Conduit {
  readonly group = new THREE.Group()
  readonly curve: THREE.CatmullRomCurve3
  private fill: THREE.Mesh
  private base: THREE.Mesh
  readonly pulse: THREE.Mesh
  private segs = 64; private radial = 8
  constructor(points: THREE.Vector3[], radius = 0.016) {
    this.curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
    this.base = new THREE.Mesh(new THREE.TubeGeometry(this.curve, this.segs, radius, this.radial), makeGraphite())
    this.fill = new THREE.Mesh(new THREE.TubeGeometry(this.curve, this.segs, radius * 1.25, this.radial), sig())
    this.base.castShadow = true
    this.pulse = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.09, 0.09, 2, 0.012), sig())
    this.group.add(this.base, this.fill, this.pulse)
  }
  set(grow: number, fill: number, pulseAt: number | null) {
    const idx = (k: number) => Math.floor(clamp(k) * this.segs) * this.radial * 6
    this.base.geometry.setDrawRange(0, idx(grow)); this.base.visible = grow > 0
    this.fill.geometry.setDrawRange(0, idx(fill)); this.fill.visible = fill > 0
    this.pulse.visible = pulseAt !== null && pulseAt >= 0 && pulseAt <= 1
    if (this.pulse.visible) this.pulse.position.copy(this.curve.getPointAt(clamp(pulseAt!)))
  }
}
let _sig: THREE.MeshPhysicalMaterial | null = null
const sig = () => { if (!_sig) { _sig = makeSignal(); _sig.emissiveIntensity = 0.55 } return _sig }

/** Fluxo de automação: Mensagem → IA identifica → Lead registrado → Tarefa criada → Responsável notificado. */
export class WorkflowVisualization {
  readonly group = new THREE.Group()
  private nodes: { g: THREE.Group; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; w: number; h: number; on: number }[] = []
  private links: Conduit[] = []
  private bridges: Conduit[] = []
  constructor(readonly L: Layout, panelTop: THREE.Vector3, panelSide: THREE.Vector3) {
    const N = L.node, mat = makeCardMat()
    const geo = new RoundedBoxGeometry(N.w, N.h, N.d, 4, 0.028)
    COPY.flow.forEach((label, i) => {
      const g = new THREE.Group(); g.position.set(...L.flow.p[i]); g.rotation.y = L.flow.ry
      const slab = new THREE.Mesh(geo, mat); slab.castShadow = slab.receiveShadow = true; g.add(slab)
      const { c, ctx } = makeCanvas(Math.round(N.w * 520), Math.round(N.h * 520))
      const tex = canvasTexture(c)
      const face = new THREE.Mesh(new THREE.PlaneGeometry(N.w - 0.03, N.h - 0.03), makeFaceMat(tex)); face.position.z = N.d / 2 + 0.0015
      g.add(face); this.group.add(g)
      const node = { g, ctx, tex, w: c.width, h: c.height, on: -1 }
      this.nodes.push(node); this.draw(i, 0)
    })
    // ligações entre os nós
    for (let i = 0; i < 4; i++) {
      const a = new THREE.Vector3(...L.flow.p[i]), b = new THREE.Vector3(...L.flow.p[i + 1])
      let pts: THREE.Vector3[]
      if (L.flow.dir === 'down') { const a2 = a.clone().add(new THREE.Vector3(0, -N.h / 2, 0)), b2 = b.clone().add(new THREE.Vector3(0, N.h / 2, 0)); pts = [a2, a2.clone().lerp(b2, 0.5).add(new THREE.Vector3(0, 0, 0.06)), b2] }
      else { const a2 = a.clone().add(new THREE.Vector3(N.w / 2, 0, 0)), b2 = b.clone().add(new THREE.Vector3(-N.w / 2, 0, 0)); pts = [a2, a2.clone().lerp(b2, 0.5).add(new THREE.Vector3(0, 0.0, 0.05)), b2] }
      const cd = new Conduit(pts); this.links.push(cd); this.group.add(cd.group)
    }
    // pontes do sistema: núcleo (ponto laranja) → painel → fluxo
    const core = new THREE.Vector3(...CORE()).add(new THREE.Vector3(0, 0, -0.25))
    const first = new THREE.Vector3(...L.flow.p[0]), last = new THREE.Vector3(...L.flow.p[4])
    const vertical = L.flow.dir === 'down'
    const toPanel = vertical
      ? [core, new THREE.Vector3(0, core.y + 0.1, -0.9), panelSide]
      : [core, new THREE.Vector3(0.7, core.y - 0.1, -0.9), panelSide]
    const toFlow = vertical
      ? [panelTop, new THREE.Vector3(1.1, panelTop.y + 0.6, -1.3), last.clone().add(new THREE.Vector3(0, -N.h / 2, 0))]
      : [panelTop, new THREE.Vector3(panelTop.x - 0.4, panelTop.y + 0.9, -1.2), first.clone().add(new THREE.Vector3(0, -N.h / 2, 0))]
    for (const pts of [toPanel, toFlow]) { const cd = new Conduit(pts, 0.014); this.bridges.push(cd); this.group.add(cd.group) }
  }
  private draw(i: number, on: number) {
    const n = this.nodes[i]
    const q = Math.round(on * 8) / 8
    if (q === n.on) return
    n.on = q; drawFlowNode(n.ctx, n.w, n.h, i, COPY.flow[i], q); n.tex.needsUpdate = true
  }
  /** Retorna a intensidade de "atividade" do núcleo (para o ponto laranja pulsar junto). */
  update(t: number) {
    const show = t > WHIP.start - 0.15 && t < 22.75
    this.group.visible = show
    if (!show) return 0
    this.nodes.forEach((n, i) => {
      const appear = spring(t - (WHIP.start + 0.12 + i * 0.06), 2.2, 0.5)
      const hit = t > FLOW_TIMES[i] ? impulse(t - FLOW_TIMES[i], 3, 0.35) : 0
      n.g.scale.setScalar(clamp(appear, 0, 1.2) * (1 + 0.05 * hit))
      n.g.position.z = this.L.flow.p[i][2] + 0.08 * hit
      this.draw(i, ease.outCubic(invLerp(FLOW_TIMES[i], FLOW_TIMES[i] + 0.12, t)))
    })
    this.links.forEach((l, i) => {
      const a = FLOW_TIMES[i], b = FLOW_TIMES[i + 1]
      const grow = ease.outCubic(invLerp(WHIP.start + 0.2, WHIP.start + 0.6, t))
      const u = invLerp(a, b, t)
      l.set(grow, u, t > a && t < b ? u : null)
    })
    // pontes crescem na abertura do plano geral e passam a levar pulsos
    const g = ease.inOutCubic(invLerp(WIDE.start, WIDE.end + 0.2, t))
    this.bridges.forEach((br, i) => {
      const off = POWER_DOWN[0]
      const loop = t > WIDE.end ? ((t - WIDE.end) * 0.9 + i * 0.5) % 1 : null
      br.set(g * (t < off ? 1 : 0), 0, t < off ? loop : null)
    })
    return Math.max(...FLOW_TIMES.map(ft => (t > ft ? Math.exp(-(t - ft) * 6) : 0)))
  }
}
