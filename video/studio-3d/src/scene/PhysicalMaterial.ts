import * as THREE from 'three'
import { PALETTE } from '../config'
import { grainNormalMap } from '../core/canvas'
import { lerp } from '../core/math'

const grain = () => { const g = grainNormalMap(512, 11, 1.4); g.repeat.set(3, 3); return g }

/** Cerâmica fosca de micro-grão (ato claro) → metal grafite polido (revelação). Um único material, interpolado. */
export class BrandSurface {
  readonly mat: THREE.MeshPhysicalMaterial
  private A = { color: new THREE.Color('#EEEAE3'), rough: 0.6, metal: 0, coat: 0.12, coatRough: 0.55, sheen: 0.35, normal: 0.32 }
  private B = { color: new THREE.Color('#3A3A3C'), rough: 0.26, metal: 1, coat: 0.85, coatRough: 0.16, sheen: 0, normal: 0.06 }
  constructor() {
    this.mat = new THREE.MeshPhysicalMaterial({
      color: this.A.color.clone(), roughness: this.A.rough, metalness: 0, clearcoat: this.A.coat, clearcoatRoughness: this.A.coatRough,
      sheen: this.A.sheen, sheenRoughness: 0.85, sheenColor: new THREE.Color(PALETTE.paper), normalMap: grain(), normalScale: new THREE.Vector2(0.32, 0.32),
    })
  }
  /** k = 0 cerâmica, 1 metal */
  set(k: number) {
    const { A, B, mat } = this
    mat.color.copy(A.color).lerp(B.color, k)
    mat.roughness = lerp(A.rough, B.rough, k); mat.metalness = lerp(A.metal, B.metal, k)
    mat.clearcoat = lerp(A.coat, B.coat, k); mat.clearcoatRoughness = lerp(A.coatRough, B.coatRough, k)
    mat.sheen = lerp(A.sheen, B.sheen, k); const n = lerp(A.normal, B.normal, k); mat.normalScale.set(n, n)
  }
}

export const makeSignal = () => new THREE.MeshPhysicalMaterial({
  color: PALETTE.signal, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: new THREE.Color(PALETTE.signal), emissiveIntensity: 0,
})
export const makeCardMat = () => new THREE.MeshPhysicalMaterial({ color: PALETTE.card, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45, sheen: 0.2, sheenColor: new THREE.Color('#ffffff') })
export const makeGraphite = () => new THREE.MeshPhysicalMaterial({ color: '#202021', roughness: 0.55, metalness: 0.15, clearcoat: 0.3, clearcoatRoughness: 0.5 })
/** Face impressa (texto/UI): tinta fosca sem reflexo especular, para o preto não lavar com o ambiente. */
export const makeFaceMat = (map: THREE.Texture) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.7, specularIntensity: 0, clearcoat: 0, transparent: true })
