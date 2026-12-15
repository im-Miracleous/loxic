import * as THREE from 'three'

/**
 * Sets up lightweight 60fps WebGL lighting (1 shadow-casting key light + ambient fills)
 * and calibrates exported Blender point lights for physically accurate WebGL rendering.
 */
export default class Environment {
  constructor(experience) {
    this.experience = experience
    this.scene = experience.scene
    this.roomLights = []

    this._initLights()
    this._setupDebug()
  }

  _initLights() {
    this.ambientLight = new THREE.AmbientLight('#b8d4ff', 0.52)
    this.scene.add(this.ambientLight)

    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#0f172a', 0.72)
    this.hemiLight.position.set(0, 20, 0)
    this.scene.add(this.hemiLight)

    this.keyLight = new THREE.DirectionalLight('#e2eeff', 1.2)
    this.keyLight.position.set(16, 26, 14)
    this.keyLight.castShadow = true
    this.keyLight.shadow.mapSize.set(1024, 1024)
    this.keyLight.shadow.camera.near = 4
    this.keyLight.shadow.camera.far = 65
    this.keyLight.shadow.camera.left = -18
    this.keyLight.shadow.camera.right = 18
    this.keyLight.shadow.camera.top = 18
    this.keyLight.shadow.camera.bottom = -18
    this.keyLight.shadow.bias = -0.0005
    this.scene.add(this.keyLight)

    this.rimLight = new THREE.DirectionalLight('#7dd3fc', 0.45)
    this.rimLight.position.set(-18, 12, -16)
    this.scene.add(this.rimLight)
  }

  calibrateGltfLights(root) {
    const visitedMats = new Set()

    root.traverse((child) => {
      if (child.isPointLight) {
        child.castShadow = false
        child.decay = 1.8
        if (child.name === 'Light_Brain_Core') {
          child.intensity = 7.5
          child.distance = 9
        } else {
          child.intensity = 5.5
          child.distance = 7
        }
        this.roomLights.push(child)
      }

      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material]
        for (const mat of mats) {
          if (visitedMats.has(mat)) continue
          visitedMats.add(mat)
          if ('emissiveIntensity' in mat && mat.emissiveIntensity > 0.1) {
            if (mat.name.endsWith('_Glow') || mat.name.endsWith('_Screen')) {
              mat.emissiveIntensity = 0.45
            } else if (mat.emissiveIntensity > 1.2) {
              mat.emissiveIntensity = Math.min(mat.emissiveIntensity * 0.34, 1.35)
            }
          }
        }
      }
    })
  }

  _setupDebug() {
    if (!this.experience.debug) return
    const folder = this.experience.debug.addFolder('Lighting')
    folder.add(this.keyLight, 'intensity', 0, 4, 0.05).name('Key Light')
    folder.add(this.ambientLight, 'intensity', 0, 2, 0.05).name('Ambient')
    folder.add(this.hemiLight, 'intensity', 0, 2, 0.05).name('Hemisphere')
    folder.close()
  }

  destroy() {
    this.scene.remove(this.ambientLight, this.hemiLight, this.keyLight, this.rimLight)
  }
}
