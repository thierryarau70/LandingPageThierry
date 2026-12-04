import * as THREE from 'three'
import { BrandObject3D } from './BrandObject3D'
import { HOVER } from '../layout'
import { localTime, LOCK_TIME, LOCKUP } from '../timeline'
import { clamp, ease, impulse, smoothstep, spring, wobble, invLerp, lerp } from '../core/math'

/**
 * Rig do protagonista (sem rosto): a "atuação" vem de postura, peso e tempo.
 * root (levitação) → squash (escala com volume preservado) → tilt (inclinação) → símbolo centrado.
 * Princípios: antecipação, exagero contido, follow-through (molas), ação secundária (peças e ponto).
 */
export class BrandCharacterRig {
  readonly root = new THREE.Group()
  private squash = new THREE.Group()
  private tilt = new THREE.Group()
  constructor(readonly obj: BrandObject3D, private hits: { t: number; dir: number; amp: number }[]) {
    obj.group.position.y = -1
    this.tilt.add(obj.group); this.squash.add(this.tilt); this.root.add(this.squash)
  }
  update(t: number, flowPulse: number) {
    const tau = localTime(t)
    // --- 01 despertar: dormindo (curvado), estímulo em 1,5 s, antecipação e pulo de atenção
    const wake = spring(t - 1.62, 2.0, 0.38)
    const slump = 1 - clamp(wake)
    let rx = 0.2 * slump, ry = lerp(-0.62, 0, ease.inOutCubic(invLerp(1.55, 2.6, t))), rz = 0
    let sy = 1 - 0.035 * slump, y = HOVER + 1 - 0.1 * slump
    const antic1 = Math.sin(Math.PI * clamp((t - 1.48) / 0.16)) * (t < 1.64 ? 1 : 0)
    sy -= 0.07 * antic1
    sy += 0.06 * impulse(t - 1.64, 2.4, 0.4)
    y += 0.16 * impulse(t - 1.64, 1.6, 0.5)
    // respiração / levitação
    y += Math.sin(tau * 1.55) * 0.028 * smoothstep(1.2, 2.5, t)
    // --- 02 problemas: cada notificação empurra o objeto; ele olha, recua, se recompõe
    for (const h of this.hits) {
      const k = impulse(tau - h.t, 2.6, 0.3) * h.amp
      rz += -h.dir * 0.075 * k; ry += h.dir * 0.09 * k; y += 0.02 * k
    }
    const chaos = smoothstep(7.0, 9.7, Math.min(tau, 9.9)) * (1 - smoothstep(12.0, 12.6, t))
    rx += wobble(tau * 9.3, 2) * 0.03 * chaos; rz += wobble(tau * 11.1, 3) * 0.035 * chaos
    sy -= 0.02 * chaos
    // --- 04 transformação: antecipação (encolhe) e liberação no drop
    const preDrop = smoothstep(11.55, 11.98, t) * (t < 12 ? 1 : 0)
    sy -= 0.085 * preDrop
    sy += 0.09 * impulse(t - 12.0, 2.2, 0.36)
    y += 0.1 * impulse(t - 12.0, 1.5, 0.5)
    // trava final das peças
    sy -= 0.035 * impulse(t - LOCK_TIME, 3.5, 0.35)
    // --- 05 solução: postura segura, leve balanço
    const calm = smoothstep(15.8, 17, t)
    ry += Math.sin(t * 0.9) * 0.1 * calm
    // --- 06 revelação: giro de vitrine
    ry += lerp(0, -0.5, ease.inOutCubic(invLerp(22.4, 25.4, t))) + lerp(0, 0.32, ease.inOutCubic(invLerp(24.6, 27, t)))
    rx += -0.04 * smoothstep(22.4, 24, t)
    // squash com volume preservado
    const sx = 1 / Math.sqrt(Math.max(0.5, sy))
    this.root.position.set(0, y, 0)
    this.squash.scale.set(sx, sy, sx)
    this.tilt.rotation.set(rx, ry, rz)
    // peças: se soltam com o caos e travam no sistema
    const loose = (smoothstep(7.5, 9.7, Math.min(tau, 9.9))) * (1 - ease.inOutCubic(invLerp(12.0, LOCK_TIME, t)))
    const P = this.obj.pieces
    P.t.position.set(-0.05 * loose + wobble(tau * 7, 9) * 0.02 * loose, 0.05 * loose, 0.04 * loose)
    P.s.position.set(0.05 * loose, -0.05 * loose + wobble(tau * 6, 4) * 0.02 * loose, -0.04 * loose)
    P.dot.position.set(0, 0, 0.06 * loose + wobble(tau * 8, 1) * 0.03 * loose)
    P.dot.rotation.z = wobble(tau * 3, 5) * 0.25 * loose
    // ponto laranja: o "núcleo" — acende no estímulo, explode de energia no drop, pulsa com o fluxo
    const sig = this.obj.signal
    sig.emissiveIntensity =
      0.9 * Math.exp(-Math.max(0, t - 1.5) * 4) * (t > 1.5 ? 1 : 0) +
      2.4 * Math.exp(-Math.max(0, t - 12) * 3.2) * (t > 12 ? 1 : 0) +
      0.12 * smoothstep(15.5, 16.5, t) + 0.9 * flowPulse +
      1.4 * Math.exp(-Math.max(0, t - LOCKUP) * 2.5) * (t > LOCKUP ? 1 : 0) + 0.25 * smoothstep(22.4, 23.5, t)
  }
}
