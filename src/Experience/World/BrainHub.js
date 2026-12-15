import * as THREE from 'three'
import { animate } from 'animejs'

/**
 * Controls THE BRAIN central hologram animations, emissive hover glow,
 * fast-orbiting particle swarm, data-dispatch surges, and 2D UI anchor projection.
 */
export default class BrainHub {
  constructor(gltf) {
    this.root = gltf.scene.getObjectByName('Hub_Brain')
    this.core = gltf.scene.getObjectByName('Brain_Holo_Core')
    this.lattice = gltf.scene.getObjectByName('Brain_Holo_Lattice')
    this.ringInner = gltf.scene.getObjectByName('Brain_Ring_Inner')
    this.ringOuter = gltf.scene.getObjectByName('Brain_Ring_Outer')
    this.energyNodes = gltf.scene.getObjectByName('Brain_Energy_Nodes')
    this.pedestal = gltf.scene.getObjectByName('Brain_Pedestal_Base')
    this.anchorUI = gltf.scene.getObjectByName('Anchor_UI_Brain')
    this.camTarget = gltf.scene.getObjectByName('CamTarget_Brain')

    this.mixer = null
    this.isHovered = false
    this.isSelected = false
    this._hoverTween = null
    this._pulseTween = null
    this._hoverBoost = 0
    this._surgeBoost = 0
    this._particleAngle = 0
    this._anchorWorldPos = new THREE.Vector3(0, 3.65, 0)
    this._camTargetWorldPos = new THREE.Vector3(0, 1.85, 0)

    this._initHitbox()
    this._initAnimations(gltf)
    this._initMaterials()
    this._initOrbitSwarm()
  }

  _initHitbox() {
    if (!this.root) return
    const geo = new THREE.CylinderGeometry(2.35, 2.45, 3.6, 16)
    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    })
    this.hitbox = new THREE.Mesh(geo, mat)
    this.hitbox.name = 'Hitbox_Brain'
    this.hitbox.position.set(0, 1.75, 0)
    this.hitbox.userData.roomId = 'Brain'
    this.root.add(this.hitbox)
  }

  _initAnimations(gltf) {
    if (gltf.animations && gltf.animations.length > 0 && this.root) {
      this.mixer = new THREE.AnimationMixer(gltf.scene)
      for (const clip of gltf.animations) {
        const action = this.mixer.clipAction(clip)
        action.timeScale = 0.72
        action.play()
      }
    }
  }

  _initMaterials() {
    this._emissiveMats = []
    const targets = [this.core, this.lattice, this.ringInner, this.ringOuter, this.pedestal]
    for (const obj of targets) {
      if (!obj) continue
      obj.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material]
          for (const mat of mats) {
            if ('emissiveIntensity' in mat && mat.emissiveIntensity > 0.2) {
              const baseVal = Math.min(mat.emissiveIntensity, 1.15)
              mat.emissiveIntensity = baseVal
              this._emissiveMats.push({ mat, base: baseVal })
            }
          }
        }
      })
    }
  }

  _initOrbitSwarm() {
    if (!this.root) return
    this.swarmGroup = new THREE.Group()
    this.swarmGroup.name = 'Brain_Orbit_Swarm'
    this.swarmGroup.position.set(0, 2.05, 0)
    this.root.add(this.swarmGroup)

    this._swarmParticles = []
    this._particleGeo = new THREE.SphereGeometry(0.055, 10, 10)
    this._particleMat = new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

    const planes = [
      new THREE.Euler(0.42, 0.2, 0.15),
      new THREE.Euler(-0.55, 0.35, -0.3),
      new THREE.Euler(0.18, -0.45, 0.65),
    ]

    const count = 36
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this._particleGeo, this._particleMat)
      const planeIndex = i % planes.length
      const radius = 1.15 + (i % 5) * 0.19
      const angle = (i / count) * Math.PI * 2
      const speed = (1.1 + (i % 4) * 0.35) * (planeIndex % 2 === 0 ? 1 : -1)
      const scale = 0.65 + (i % 3) * 0.35

      mesh.scale.setScalar(scale)
      this.swarmGroup.add(mesh)
      this._swarmParticles.push({
        mesh,
        radius,
        angle,
        speed,
        baseScale: scale,
        bobAmp: 0.08 + (i % 3) * 0.04,
        bobPhase: i * 0.7,
        quat: new THREE.Quaternion().setFromEuler(planes[planeIndex]),
        vec: new THREE.Vector3(),
      })
    }
  }

  setHovered(hovered) {
    if (this.isHovered === hovered) return
    this.isHovered = hovered
    this._animateState()
  }

  setSelected(selected) {
    if (this.isSelected === selected) return
    this.isSelected = selected
    this._animateState()
  }

  _animateState() {
    if (this._hoverTween) {
      this._hoverTween.pause()
    }
    const active = this.isHovered || this.isSelected
    const targetBoost = this.isSelected ? 1.2 : this.isHovered ? 1.0 : 0.0
    const state = { boost: this._hoverBoost }

    this._hoverTween = animate(state, {
      boost: targetBoost,
      duration: active ? 360 : 480,
      ease: 'outExpo',
      onUpdate: () => {
        this._hoverBoost = state.boost
      },
    })
  }

  triggerPulse() {
    if (this._pulseTween) {
      this._pulseTween.pause()
    }
    const state = { boost: 1.0, scale: 1.1 }
    this._pulseTween = animate(state, {
      boost: 0.0,
      scale: 1.0,
      duration: 620,
      ease: 'outExpo',
      onUpdate: () => {
        this._surgeBoost = state.boost
        if (this.core) {
          this.core.scale.setScalar(state.scale)
        }
      },
    })
  }

  getFocusTarget() {
    if (this.camTarget) {
      this.camTarget.getWorldPosition(this._camTargetWorldPos)
    }
    return this._camTargetWorldPos.clone()
  }

  getScreenAnchor(camera, width, height) {
    if (this.anchorUI) {
      this.anchorUI.getWorldPosition(this._anchorWorldPos)
    }
    const projected = this._anchorWorldPos.clone().project(camera)
    return {
      x: (projected.x * 0.5 + 0.5) * width,
      y: (-projected.y * 0.5 + 0.5) * height,
      visible: projected.z < 1,
    }
  }

  update(delta, elapsed) {
    const energy = this._hoverBoost + this._surgeBoost * 0.85

    if (this.mixer) {
      for (const action of this.mixer._actions) {
        action.timeScale = 0.72 + energy * 1.15
      }
      this.mixer.update(delta)
    }

    const breathe = Math.sin(elapsed * 2.2) * 0.16
    for (const entry of this._emissiveMats) {
      entry.mat.emissiveIntensity = entry.base + breathe + energy * 1.85
    }

    if (this._swarmParticles) {
      const speedMult = 1.0 + this._hoverBoost * 3.4 + this._surgeBoost * 2.0
      this._particleMat.opacity = Math.min(0.68 + energy * 0.32, 1.0)
      this._particleMat.color.set(energy > 0.25 ? '#e0f2fe' : '#38bdf8')

      for (const p of this._swarmParticles) {
        p.angle += delta * p.speed * speedMult
        const r = p.radius * (1.0 + this._hoverBoost * 0.14)
        const yOff = Math.sin(elapsed * 2.6 + p.bobPhase) * p.bobAmp
        p.vec.set(Math.cos(p.angle) * r, yOff, Math.sin(p.angle) * r).applyQuaternion(p.quat)
        p.mesh.position.copy(p.vec)
        p.mesh.scale.setScalar(p.baseScale * (1.0 + energy * 0.45))
      }
    }
  }

  destroy() {
    if (this._hoverTween) this._hoverTween.pause()
    if (this._pulseTween) this._pulseTween.pause()
    if (this.mixer) this.mixer.stopAllAction()
    if (this._particleGeo) this._particleGeo.dispose()
    if (this._particleMat) this._particleMat.dispose()
  }
}
