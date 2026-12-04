import * as THREE from 'three'
import { PALETTE } from '../config'
import { POWER_DOWN, DARK } from '../timeline'
import { clamp, ease, invLerp, smoothstep, lerp } from '../core/math'
import type { StudioScene } from './StudioScene'
import type { BrandObject3D } from '../objects/BrandObject3D'

const C = (h: string) => new THREE.Color(h)
const LT = C(PALETTE.studioTop), LB = C(PALETTE.studioBottom), DT = C(PALETTE.studioDarkTop), DB = C(PALETTE.studioDarkBottom)

/** Luz e matéria ao longo do filme: estúdio acende, desliga em três "clacks" e o símbolo vira metal com contraluz. */
export function darkness(t: number) {
  let d = 0
  POWER_DOWN.forEach(p => { d += ease.outCubic(invLerp(p, p + 0.09, t)) * 0.24 })
  return clamp(d + 0.28 * smoothstep(POWER_DOWN[2] + 0.1, DARK.end, t))
}
export class MaterialTransformation {
  constructor(private obj: BrandObject3D) {}
  update(t: number) { this.obj.surface.set(ease.inOutCubic(invLerp(22.35, 23.6, t))) }
}
export class CinematicBrandReveal {
  constructor(private st: StudioScene) {}
  update(t: number) {
    const st = this.st, L = st.lights, d = darkness(t)
    const on = ease.outCubic(invLerp(0.05, 1.1, t))     // estúdio "acorda" junto com o objeto
    st.backdrop.uniforms.top.value.copy(LT).lerp(DT, d)
    st.backdrop.uniforms.bottom.value.copy(LB).lerp(DB, d)
    st.renderer.toneMappingExposure = lerp(0.7, 1.0, on) * lerp(1, 1.05, d)
    L.key.intensity = lerp(3.0, 0.4, d)
    L.fill.intensity = lerp(0.45, 0.0, d)
    L.hemi.intensity = lerp(0.28, 0.03, d)
    st.scene.environmentIntensity = lerp(0.62, 0.42, d)
    L.rim.intensity = lerp(1.0, 6.5, d)
    L.rim2.intensity = lerp(0, 3.2, d)
    st.floor.material.opacity = lerp(0.24, 0.0, d)
    st.contact.material.opacity = lerp(1, 0.35, d)
    // light sweep: softbox retangular atravessa o símbolo duas vezes
    const sw = L.sweep
    const pass = (a: number, b: number) => { const u = invLerp(a, b, t); return { u, on: t > a && t < b ? Math.sin(Math.PI * u) ** 2 : 0 } }
    const p1 = pass(23.3, 24.7), p2 = pass(25.9, 27.4), p3 = pass(28.2, 29.8)
    const p = p1.on > 0 ? p1 : p2.on > 0 ? p2 : p3
    sw.intensity = 22 * (p1.on + p2.on * 0.8 + p3.on * 0.7)
    sw.position.set(lerp(-3.2, 3.2, ease.inOutCubic(p.u)), 2.4, 2.6)
    sw.lookAt(0, 1.3, 0)
  }
}
