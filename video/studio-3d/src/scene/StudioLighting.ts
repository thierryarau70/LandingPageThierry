import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'

/** Luz de estúdio: key com sombra suave, fill, rim (contraluz) e um softbox retangular para o "light sweep". */
export class StudioLighting {
  readonly key = new THREE.DirectionalLight('#fff6ec', 2.6)
  readonly fill = new THREE.DirectionalLight('#eef2ff', 0.55)
  readonly rim = new THREE.DirectionalLight('#ffffff', 0.9)
  readonly rim2 = new THREE.DirectionalLight('#ffd9c4', 0)
  readonly hemi = new THREE.HemisphereLight('#f6f2ea', '#3a3630', 0.35)
  readonly sweep: THREE.RectAreaLight
  constructor(scene: THREE.Scene) {
    RectAreaLightUniformsLib.init()
    const k = this.key
    k.position.set(-4.5, 9, 7); k.castShadow = true
    k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02
    const sc = k.shadow.camera as THREE.OrthographicCamera
    sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40
    scene.add(k, k.target)
    this.fill.position.set(6, 3, 5)
    this.rim.position.set(1.5, 5, -7)
    this.rim2.position.set(-5, 2, -5)
    scene.add(this.fill, this.rim, this.rim2, this.hemi)
    this.sweep = new THREE.RectAreaLight('#ffffff', 0, 0.6, 6)
    scene.add(this.sweep)
  }
  /** Centraliza a sombra na região de interesse. */
  follow(x: number, y: number, z: number) {
    this.key.target.position.set(x, y, z)
    this.key.position.set(x - 4.5, y + 9, z + 7)
  }
}
