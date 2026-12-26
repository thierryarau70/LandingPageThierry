// Montagem do filme. A página expõe window.init(formato, escala) e window.capture(t), chamados pelo render.cjs.
import * as THREE from 'three'
import { FORMATS, FormatId, MOTION_BLUR, SHUTTER, FPS } from './config'
import { LAYOUTS } from './layout'
import { loadFonts, makeCanvas } from './core/canvas'
import { StudioScene } from './scene/StudioScene'
import { CinematicBrandReveal, MaterialTransformation } from './scene/CinematicBrandReveal'
import { BrandObject3D } from './objects/BrandObject3D'
import { BrandCharacterRig } from './objects/BrandCharacterRig'
import { NotificationOverload } from './objects/NotificationOverload'
import { Dashboard3D } from './objects/Dashboard3D'
import { WorkflowVisualization } from './objects/WorkflowVisualization'
import { CameraRig } from './camera/CameraRig'
import { KineticTitle } from './overlay/KineticTitle'

let film: ReturnType<typeof build> | null = null

function build(fmt: FormatId, scale: number) {
  const L = LAYOUTS[fmt], W = Math.round(FORMATS[fmt].w * scale), H = Math.round(FORMATS[fmt].h * scale)
  const { c: hudCanvas, ctx: hudCtx } = makeCanvas(W, H)
  const st = new StudioScene(W, H, hudCanvas)
  const brand = new BrandObject3D()
  const dash = new Dashboard3D(L)
  const over = new NotificationOverload(L, dash.targets)
  const rig = new BrandCharacterRig(brand, over.impulses())
  const P = L.panel, panelTop = new THREE.Vector3(...P.c).add(new THREE.Vector3(L.flow.dir === 'down' ? 0.6 : 0.9, P.h / 2, 0.02))
  const panelSide = new THREE.Vector3(...P.c).add(new THREE.Vector3(L.flow.dir === 'down' ? -0.2 : -P.w / 2 * Math.cos(P.ry) + 0.1, L.flow.dir === 'down' ? -P.h / 2 : -0.2, L.flow.dir === 'down' ? 0.08 : 0.4))
  const flow = new WorkflowVisualization(L, panelTop, panelSide)
  const cam = new CameraRig(L.cam)
  const reveal = new CinematicBrandReveal(st), matT = new MaterialTransformation(brand)
  const hud = new KineticTitle(hudCtx, W, H, fmt, L)
  st.scene.add(rig.root, over.group, dash.group, flow.group)

  function setTime(t: number) {
    reveal.update(t); matT.update(t)
    over.update(t)
    for (const it of over.items) if (t > 22.75) it.card.root.visible = false
    dash.update(t, over.items.filter(i => i.main).map(i => i.card))
    const pulse = flow.update(t)
    rig.update(t, pulse)
    cam.apply(t, st)
    st.lights.follow(cam.target.x, 1, Math.min(cam.target.z, 0))
    const hover = rig.root.position.y - 1
    st.contact.position.set(rig.root.position.x, 0.002, 0)
    st.contact.scale.set(3.0 + hover * 1.4, 1.25 + hover * 0.5, 1)
    hud.draw(t)
  }
  const buf = new Uint8Array(W * H * 4), acc = new Uint16Array(W * H * 4)
  async function capture(t: number) {
    const mb = MOTION_BLUR.find(w => t >= w.a && t < w.b)
    const n = mb ? mb.sub : 1
    if (n === 1) { setTime(t); st.render(); st.readPixels(buf); return buf }
    acc.fill(0)
    for (let s = 0; s < n; s++) {
      const ts = t + ((s + 0.5) / n - 0.5) * SHUTTER / FPS
      setTime(ts); st.render(); st.readPixels(buf)
      for (let i = 0; i < buf.length; i++) acc[i] += buf[i]
    }
    for (let i = 0; i < buf.length; i++) buf[i] = Math.round(acc[i] / n)
    return buf
  }
  return { W, H, st, setTime, capture, hud }
}

;(window as any).init = async (fmt: FormatId, scale = 1) => {
  await loadFonts()
  film = build(fmt, scale)
  await film.hud.ready()
  film.setTime(0); film.st.render()
  return { w: film.W, h: film.H }
}
;(window as any).capture = async (t: number, tag = '') => {
  const px = await film!.capture(t)
  await fetch('/frame?' + tag, { method: 'POST', body: px })
  return true
}
;(window as any).ready = true
