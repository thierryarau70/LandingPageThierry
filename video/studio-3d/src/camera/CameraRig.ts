import * as THREE from 'three'
import { CamKey } from '../layout'
import { lerp, wobble, smoothstep } from '../core/math'
import type { StudioScene } from '../scene/StudioScene'

/** Câmera virtual: macro, dolly, órbita, whip e rack focus por quadros-chave; microtremor de câmera na mão. */
export class CameraRig {
  readonly target = new THREE.Vector3()
  readonly focus = new THREE.Vector3()
  constructor(readonly keys: CamKey[]) {
    let f = keys[0].focus!
    for (const k of keys) { if (k.focus) f = k.focus; else k.focus = f }
  }
  sample(t: number) {
    const K = this.keys
    let i = 1; while (i < K.length - 1 && t > K[i].t) i++
    const a = K[i - 1], b = K[i]
    const u = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))
    const e = (b.e ?? ((x: number) => x))(u)
    const L = (p: number[], q: number[]) => [lerp(p[0], q[0], e), lerp(p[1], q[1], e), lerp(p[2], q[2], e)] as [number, number, number]
    return { pos: L(a.pos, b.pos), tgt: L(a.tgt, b.tgt), fov: lerp(a.fov, b.fov, e), ap: lerp(a.ap, b.ap, e), focus: L(a.focus!, b.focus!) }
  }
  apply(t: number, st: StudioScene) {
    const s = this.sample(t), cam = st.camera
    const hand = 0.012 * (1 - smoothstep(22.5, 23.5, t) * 0.6)
    cam.position.set(s.pos[0] + wobble(t * 0.7, 1) * hand, s.pos[1] + wobble(t * 0.6, 2) * hand, s.pos[2])
    this.target.set(...s.tgt); this.focus.set(...s.focus)
    cam.lookAt(this.target)
    cam.fov = s.fov; cam.updateProjectionMatrix()
    st.setFocus(cam.position.distanceTo(this.focus), s.ap, 0.012)
  }
}
