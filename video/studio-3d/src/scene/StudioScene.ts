import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { StudioLighting } from './StudioLighting'
import { contactShadowTexture } from '../core/canvas'
import { PALETTE } from '../config'

/** Estúdio infinito (ciclorama sem emenda), renderer físico e pós-processamento. */
export class StudioScene {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  readonly lights: StudioLighting
  readonly composer: EffectComposer
  readonly bokeh: BokehPass
  readonly backdrop: THREE.ShaderMaterial
  readonly floor: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>
  readonly contact: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  readonly hud: { scene: THREE.Scene; cam: THREE.OrthographicCamera; tex: THREE.CanvasTexture; canvas: HTMLCanvasElement }
  constructor(readonly w: number, readonly h: number, hudCanvas: HTMLCanvasElement) {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    r.setPixelRatio(1); r.setSize(w, h)
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0
    r.outputColorSpace = THREE.SRGBColorSpace
    document.body.appendChild(r.domElement)

    const pm = new THREE.PMREMGenerator(r)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture
    this.camera = new THREE.PerspectiveCamera(30, w / h, 0.05, 200)

    // fundo: esfera com degradê vertical + vinheta (não passa pelo tone mapping: cor exata da marca)
    this.backdrop = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, toneMapped: false,
      uniforms: { top: { value: new THREE.Color(PALETTE.studioTop) }, bottom: { value: new THREE.Color(PALETTE.studioBottom) }, mid: { value: 0.0 } },
      vertexShader: 'varying vec3 vd; void main(){ vd = normalize((modelMatrix*vec4(position,1.)).xyz - cameraPosition); gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform float mid; varying vec3 vd;
        void main(){ float k = smoothstep(-0.35, 0.45, vd.y + mid); vec3 c = mix(bottom, top, k); gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    })
    const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24), this.backdrop)
    sky.frustumCulled = false; sky.renderOrder = -10; this.scene.add(sky)

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ color: '#2a2016', opacity: 0.2 }))
    this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.scene.add(this.floor)
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false, toneMapped: false }))
    this.contact.rotation.x = -Math.PI / 2; this.contact.position.y = 0.002; this.contact.scale.set(3.2, 1.3, 1); this.scene.add(this.contact)

    this.lights = new StudioLighting(this.scene)

    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })
    this.composer = new EffectComposer(r, rt)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bokeh = new BokehPass(this.scene, this.camera, { focus: 9, aperture: 0.0008, maxblur: 0.008 })
    this.composer.addPass(this.bokeh)
    this.composer.addPass(new OutputPass())

    const hs = new THREE.Scene(), hc = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1)
    const tex = new THREE.CanvasTexture(hudCanvas); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthTest: false }))
    hs.add(q); this.hud = { scene: hs, cam: hc, tex, canvas: hudCanvas }
  }
  setFocus(dist: number, aperture: number, maxblur = 0.01) {
    const u = (this.bokeh as any).uniforms
    u.focus.value = dist; u.aperture.value = aperture; u.maxblur.value = maxblur
  }
  render() {
    const r = this.renderer
    this.composer.render()
    r.autoClear = false
    this.hud.tex.needsUpdate = true
    r.setRenderTarget(null); r.render(this.hud.scene, this.hud.cam)
    r.autoClear = true
  }
  readPixels(out: Uint8Array) {
    const gl = this.renderer.getContext()
    gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.UNSIGNED_BYTE, out)
  }
}
