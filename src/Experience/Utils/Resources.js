import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import EventEmitter from './EventEmitter.js'

/**
 * Centralized asset loader managing GLTF models and textures with progress reporting.
 */
export default class Resources extends EventEmitter {
  constructor(sources = []) {
    super()
    this.sources = sources
    this.items = {}
    this.toLoad = sources.length
    this.loaded = 0

    this.loaders = {
      gltfLoader: new GLTFLoader(),
      textureLoader: new THREE.TextureLoader(),
    }

    if (this.toLoad === 0) {
      queueMicrotask(() => this.trigger('ready'))
    } else {
      this._startLoading()
    }
  }

  _startLoading() {
    for (const source of this.sources) {
      if (source.type === 'gltfModel') {
        this.loaders.gltfLoader.load(
          source.path,
          (file) => this._sourceLoaded(source, file),
          (xhr) => {
            if (xhr.total > 0) {
              const ratio = (this.loaded + xhr.loaded / xhr.total) / this.toLoad
              this.trigger('progress', Math.min(ratio, 0.99), source.name)
            }
          },
          (error) => {
            console.error(`[Resources] Failed to load "${source.path}":`, error)
            this.trigger('error', error, source)
          }
        )
      } else if (source.type === 'texture') {
        this.loaders.textureLoader.load(
          source.path,
          (file) => this._sourceLoaded(source, file),
          undefined,
          (error) => this.trigger('error', error, source)
        )
      }
    }
  }

  _sourceLoaded(source, file) {
    this.items[source.name] = file
    this.loaded += 1
    this.trigger('progress', this.loaded / this.toLoad, source.name)

    if (this.loaded === this.toLoad) {
      this.trigger('ready')
    }
  }
}
