import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Layout } from '../layout'
import { makeGraphite } from '../scene/PhysicalMaterial'
import { PANEL, SNAP_TIMES, POWER_DOWN } from '../timeline'
import { clamp, spring, ease, invLerp } from '../core/math'
import type { FloatingNotification3D } from './FloatingNotification3D'

/** Painel conceitual do sistema: base grafite onde os módulos (ex-notificações) encaixam. */
export class Dashboard3D {
  readonly group = new THREE.Group()
  readonly base: THREE.Mesh
  readonly targets: { p: THREE.Vector3; q: THREE.Quaternion }[] = []
  readonly gap = 0.1
  constructor(readonly L: Layout) {
    const P = L.panel, depth = 0.14
    this.group.position.set(...P.c); this.group.rotation.y = P.ry
    this.base = new THREE.Mesh(new RoundedBoxGeometry(P.w, P.h, depth, 4, 0.04), makeGraphite())
    this.base.castShadow = this.base.receiveShadow = true
    this.group.add(this.base)
    this.group.updateMatrixWorld(true)
    const rows = Math.ceil(6 / P.cols), T = L.tile
    for (let i = 0; i < 6; i++) {
      const c = i % P.cols, r = Math.floor(i / P.cols)
      const local = new THREE.Vector3((c - (P.cols - 1) / 2) * (T.w + this.gap), ((rows - 1) / 2 - r) * (T.h + this.gap), depth / 2 + T.d / 2 + 0.004)
      this.targets.push({ p: local.applyMatrix4(this.group.matrixWorld), q: this.group.quaternion.clone() })
    }
  }
  update(t: number, cards: FloatingNotification3D[]) {
    const k = spring(t - PANEL.start, 1.6, 0.55)
    const s = clamp(k, 0, 1.15)
    this.base.scale.set(s, clamp(k * 1.05, 0, 1.15), 1)
    this.base.visible = t > PANEL.start
    // módulos vivos: redesenha só quando estão à vista
    if (t > SNAP_TIMES[0] - 0.3 && t < 22.75) {
      cards.forEach((c, i) => {
        const p = t - SNAP_TIMES[i]
        const power = 1 - ease.inOutCubic(invLerp(POWER_DOWN[Math.floor(i / 2)], POWER_DOWN[Math.floor(i / 2)] + 0.12, t))
        c.drawModule(Math.max(0, p), t, power)
      })
    }
    this.group.visible = t < 22.75
  }
}
