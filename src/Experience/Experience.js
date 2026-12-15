import * as THREE from 'three'
import EventEmitter from './Utils/EventEmitter.js'
import Sizes from './Utils/Sizes.js'
import Time from './Utils/Time.js'
import Resources from './Utils/Resources.js'
import Debug from './Utils/Debug.js'
import Camera from './Camera.js'
import Renderer from './Renderer.js'
import World from './World/World.js'
import SceneModeController from './SceneModeController.js'

const ASSET_SOURCES = [
  {
    name: 'loxicOffice',
    type: 'gltfModel',
    path: `${import.meta.env.BASE_URL}models/loxic_office.glb`,
  },
]

let instance = null

/**
 * Root singleton orchestrating the Three.js scene, renderer, camera, resources, and world.
 */
export default class Experience extends EventEmitter {
  constructor(canvas) {
    super()

    if (instance) {
      return instance
    }
    instance = this

    this.canvas = canvas
    this.debug = new Debug()
    this.sizes = new Sizes()
    this.time = new Time()
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#070b14')
    this.scene.fog = new THREE.FogExp2('#070b14', 0.0115)

    this.resources = new Resources(ASSET_SOURCES)
    this.camera = new Camera(this)
    this.renderer = new Renderer(this)
    this.world = new World(this)
    this.sceneMode = new SceneModeController(this)

    this.sizes.on('resize', () => this._resize())
    this.time.on('tick', () => this._update())
  }

  _resize() {
    this.camera.resize()
    this.renderer.resize()
    this.trigger('resize')
  }

  _update() {
    this.camera.update(this.time.delta)
    this.world.update(this.time.delta, this.time.elapsed)
    this.sceneMode.update(this.time.delta, this.time.elapsed)
    this.renderer.update()
    this.trigger('tick', this.time.delta, this.time.elapsed)
  }

  destroy() {
    this.sceneMode.destroy()
    this.world.destroy()
    this.camera.destroy()
    this.renderer.destroy()
    this.debug.destroy()
    this.sizes.destroy()
    this.time.destroy()
    this.clear()
    instance = null
  }
}
