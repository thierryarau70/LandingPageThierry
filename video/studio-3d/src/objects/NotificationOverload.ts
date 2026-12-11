import * as THREE from 'three'
import { COPY } from '../config'
import { NOISE_TIMES, ABSORB, SNAP_TIMES, FLIGHT, localTime } from '../timeline'
import { Layout, CORE } from '../layout'
import { FloatingNotification3D } from './FloatingNotification3D'
import { MagneticAssembly } from './MagneticAssembly'
import { clamp, ease, rng, spring, wobble, smoothstep, V3, lerp } from '../core/math'

type Item = { card: FloatingNotification3D; t0: number; p: V3; r: V3; s: number; seed: number; main: boolean; i: number }

/** Acúmulo de notificações: cada vez mais cartões, mais rápido, até a sobrecarga. Depois, a montagem magnética. */
export class NotificationOverload {
  readonly group = new THREE.Group()
  readonly items: Item[] = []
  readonly assembly: MagneticAssembly
  constructor(readonly L: Layout, tileTargets: { p: THREE.Vector3; q: THREE.Quaternion }[]) {
    COPY.problems.forEach((m, i) => {
      const card = new FloatingNotification3D(L.card, m.from, m.text, true, L.tile, i)
      this.items.push({ card, t0: m.t, p: L.main[i].p, r: L.main[i].r, s: 1, seed: i + 1, main: true, i })
    })
    const R = rng(42), N = L.noise
    NOISE_TIMES.forEach((t0, i) => {
      const text = COPY.noise[i % COPY.noise.length], from = COPY.noiseFrom[i % COPY.noiseFrom.length]
      const card = new FloatingNotification3D(L.card, from, text, false)
      // distribui evitando o centro exato do símbolo (de frente para a câmera)
      let x = lerp(N.x[0], N.x[1], R()), y = lerp(N.y[0], N.y[1], R()), z = lerp(N.z[0], N.z[1], R())
      if (Math.abs(x) < 1.2 && z > -0.6 && y < 2.5) x += x < 0 ? -1.2 : 1.2
      this.items.push({ card, t0, p: [x, y, z], r: [(R() - 0.5) * 0.3, (R() - 0.5) * 0.6, (R() - 0.5) * 0.18], s: N.s * (0.9 + R() * 0.2), seed: 100 + i, main: false, i })
    })
    for (const it of this.items) this.group.add(it.card.root)
    this.assembly = new MagneticAssembly(tileTargets)
  }

  /** Pose "viva" (antes da montagem) no tempo t. */
  livePose(it: Item, t: number) {
    const tau = localTime(t), dt = tau - it.t0
    const k = spring(dt, 2.1, 0.42)                       // entrada com mola (overshoot)
    const chaos = smoothstep(7.2, 9.7, Math.min(tau, 9.9))  // nervosismo crescente
    const fl = 0.05 + chaos * 0.06, sd = it.seed
    const pos = new THREE.Vector3(
      it.p[0] + wobble(tau * 0.8, sd) * fl * 0.6 + wobble(tau * 7.5, sd + 3) * chaos * 0.025,
      it.p[1] + (1 - k) * -0.45 + Math.sin(tau * 1.3 + sd) * fl + wobble(tau * 8.1, sd + 5) * chaos * 0.02,
      it.p[2] + (1 - k) * -0.6,
    )
    const rot = new THREE.Euler(
      it.r[0] + (1 - k) * 0.5 + wobble(tau * 0.9, sd + 1) * 0.04,
      it.r[1] + (1 - k) * (sd % 2 ? 0.6 : -0.6) + wobble(tau * 0.7, sd + 2) * 0.05,
      it.r[2] + wobble(tau * 0.6, sd + 4) * 0.03 + wobble(tau * 9, sd + 6) * chaos * 0.02,
    )
    // antecipação do ímã: recuam um pouco antes de serem puxados
    const pre = smoothstep(11.55, 12.0, t) * (1 - smoothstep(12.0, 12.25, t))
    const away = pos.clone().sub(new THREE.Vector3(...CORE())).setY(0).normalize().multiplyScalar(0.18 * pre)
    pos.add(away)
    const part = smoothstep(9.9, 11.5, t) * smoothstep(-0.6, 0.9, it.p[2]) * (t < 12.2 ? 1 : 1 - smoothstep(12.2, 12.6, t))
    if (part > 0) {
      const off = new THREE.Vector3(it.p[0], it.p[1] - CORE()[1], 0)
      if (off.lengthSq() < 0.01) off.set(it.i % 2 ? 1 : -1, 0.4, 0)
      pos.add(off.normalize().multiplyScalar(part * 2.6))
    }
    const sc = it.s * clamp(k, 0, 1.2)
    return { pos, quat: new THREE.Quaternion().setFromEuler(rot), sc, visible: dt > 0 }
  }

  update(t: number) {
    const core = new THREE.Vector3(...CORE())
    for (const it of this.items) {
      const live = this.livePose(it, t), c = it.card, r = c.root
      if (it.main) {
        const snap = SNAP_TIMES[it.i]
        const pose = this.assembly.pose(it.i, t, snap - FLIGHT, snap, live)
        r.position.copy(pose.pos); r.quaternion.copy(pose.quat); r.scale.setScalar(pose.sc)
        c.side(pose.flip)
        r.visible = live.visible
      } else {
        const a = ABSORB[it.i], u = clamp((t - a.start) / a.dur)
        const m = ease.magnet(u)
        r.position.copy(live.pos).lerp(core, m)
        r.quaternion.copy(live.quat)
        r.rotateZ(m * 2.2 * (it.i % 2 ? 1 : -1))
        r.scale.setScalar(live.sc * (1 - ease.inCubic(u)))
        r.visible = live.visible && u < 1
      }
    }
  }
  /** Direção lateral (−1/1) e força dos "empurrões" que o protagonista sente a cada notificação. */
  impulses() {
    return this.items.map(it => ({ t: it.t0, dir: Math.sign(it.p[0] || 0.1), amp: it.main ? 1 : 0.45 }))
  }
}
