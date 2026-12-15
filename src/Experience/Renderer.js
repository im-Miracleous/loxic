import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

/**
 * WebGLRenderer pipeline with ACES Filmic tone mapping and selective UnrealBloomPass.
 */
export default class Renderer {
  constructor(experience) {
    this.experience = experience
    this.canvas = experience.canvas
    this.sizes = experience.sizes
    this.scene = experience.scene
    this.camera = experience.camera

    this._initRenderer()
    this._initPostProcessing()
    this._setupDebug()
  }

  _initRenderer() {
    this.instance = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.instance.setSize(this.sizes.width, this.sizes.height)
    this.instance.setPixelRatio(this.sizes.pixelRatio)
    this.instance.outputColorSpace = THREE.SRGBColorSpace
    this.instance.toneMapping = THREE.ACESFilmicToneMapping
    this.instance.toneMappingExposure = 0.96
    this.instance.shadowMap.enabled = true
    this.instance.shadowMap.type = THREE.PCFSoftShadowMap
    this.instance.setClearColor('#070b14', 1)
  }

  _initPostProcessing() {
    this.composer = new EffectComposer(this.instance)
    this.composer.setPixelRatio(this.sizes.pixelRatio)
    this.composer.setSize(this.sizes.width, this.sizes.height)

    this.renderPass = new RenderPass(this.scene, this.camera.instance)
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.sizes.width, this.sizes.height),
      0.28,
      0.45,
      0.92
    )
    this.outputPass = new OutputPass()

    this.composer.addPass(this.renderPass)
    this.composer.addPass(this.bloomPass)
    this.composer.addPass(this.outputPass)
  }

  _setupDebug() {
    if (!this.experience.debug) return
    const folder = this.experience.debug.addFolder('Bloom & Tone')
    folder.add(this.bloomPass, 'strength', 0, 1.5, 0.02).name('Bloom Strength')
    folder.add(this.bloomPass, 'radius', 0, 1.2, 0.02).name('Bloom Radius')
    folder.add(this.bloomPass, 'threshold', 0.2, 1.5, 0.02).name('Bloom Threshold')
    folder.add(this.instance, 'toneMappingExposure', 0.5, 2.0, 0.02).name('Exposure')
    folder.close()
  }

  resize() {
    this.instance.setSize(this.sizes.width, this.sizes.height)
    this.instance.setPixelRatio(this.sizes.pixelRatio)
    this.composer.setSize(this.sizes.width, this.sizes.height)
    this.composer.setPixelRatio(this.sizes.pixelRatio)
  }

  update() {
    this.composer.render()
  }

  destroy() {
    this.composer.dispose()
    this.instance.dispose()
  }
}
