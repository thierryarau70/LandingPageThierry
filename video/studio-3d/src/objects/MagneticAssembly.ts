import * as THREE from 'three'
import { clamp, ease, impulse, smoothstep } from '../core/math'

/**
 * Montagem magnética: o cartão sai da pose viva, faz um arco em direção à câmera, gira 180° (a notificação vira módulo)
 * e encaixa no painel com um "snap" (aceleração no fim + recuo amortecido). Sem explosão de partículas.
 */
export class MagneticAssembly {
  constructor(readonly targets: { p: THREE.Vector3; q: THREE.Quaternion }[]) {}
  pose(i: number, t: number, start: number, snap: number, live: { pos: THREE.Vector3; quat: THREE.Quaternion; sc: number }) {
    const T = this.targets[i]
    if (t < start) return { pos: live.pos, quat: live.quat, sc: live.sc, flip: 0 }
    const u = clamp((t - start) / (snap - start))
    const m = 1 - (1 - ease.inCubic(u)) * (1 - u * 0.15)        // acelera como num ímã
    const pos = live.pos.clone().lerp(T.p, m)
    pos.z += Math.sin(Math.PI * u) * 0.9                         // arco em direção à câmera
    pos.y += Math.sin(Math.PI * u) * 0.25
    const flip = smoothstep(0.15, 0.85, u)
    // gira em torno do próprio eixo vertical; ao fim, o verso (módulo) fica de frente para fora do painel
    const quat = live.quat.clone().slerp(T.q, ease.outCubic(u)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI * flip))
    // encaixe: recuo para dentro do painel e pequena compressão
    const dt = t - snap
    const kick = dt > 0 ? impulse(dt, 3.2, 0.32) : 0
    const back = new THREE.Vector3(0, 0, -1).applyQuaternion(T.q).multiplyScalar(0.07 * kick)
    if (dt > 0) pos.copy(T.p).add(back)
    const sc = live.sc + (1 - live.sc) * u - 0.04 * kick
    return { pos, quat, sc, flip }
  }
}
