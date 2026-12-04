import * as THREE from 'three'
import { BrandSurface, makeSignal } from '../scene/PhysicalMaterial'

// Símbolo T.S oficial (viewBox 200×200), apenas retas. Extrudado com chanfro: o protagonista do filme.
const T_PATH = 'M0 0L78 0L78 22L52 22L52 100L26 100L26 22L0 22Z'
const S_PATH = 'M136 100L200 100L200 122L148 122L148 139L186 139L200 153L200 186L186 200L122 200L122 178L174 178L174 161L136 161L122 147L122 114Z'
const DOT = { x: 87, y: 87, s: 26 }
export const SYMBOL = { size: 2, depth: 0.42, unit: 0.01 }

function shapeFrom(d: string) {
  const nums = d.replace(/[MLZ]/g, ' ').trim().split(/\s+/).map(Number)
  const s = new THREE.Shape()
  for (let i = 0; i < nums.length; i += 2) {
    const x = nums[i] * SYMBOL.unit - 1, y = 2 - nums[i + 1] * SYMBOL.unit
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)
  }
  s.closePath(); return s
}
function extrude(shape: THREE.Shape, depth: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelOffset: -bevel * 0.85, bevelSegments: 6, curveSegments: 1 })
  g.translate(0, 0, -(depth - bevel * 2) / 2); g.computeVertexNormals(); return g
}

export class BrandObject3D {
  readonly group = new THREE.Group()
  readonly pieces: { t: THREE.Group; s: THREE.Group; dot: THREE.Group }
  readonly surface = new BrandSurface()
  readonly signal = makeSignal()
  readonly dotCenter = new THREE.Vector3(0, 1, 0)
  constructor() {
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); this.group.add(g); return g }
    const t = mk(extrude(shapeFrom(T_PATH), SYMBOL.depth, 0.035), this.surface.mat)
    const s = mk(extrude(shapeFrom(S_PATH), SYMBOL.depth, 0.035), this.surface.mat)
    const d = DOT, sq = new THREE.Shape()
    const x0 = d.x * SYMBOL.unit - 1, y0 = 2 - (d.y + d.s) * SYMBOL.unit, w = d.s * SYMBOL.unit
    sq.moveTo(x0, y0); sq.lineTo(x0 + w, y0); sq.lineTo(x0 + w, y0 + w); sq.lineTo(x0, y0 + w); sq.closePath()
    const dot = mk(extrude(sq, SYMBOL.depth + 0.03, 0.03), this.signal)
    this.pieces = { t, s, dot }
  }
}
