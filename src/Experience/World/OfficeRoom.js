import * as THREE from 'three'
import { animate } from 'animejs'
import RoomAvatar, { PassiveWorkerAvatar } from './RoomAvatar.js'

/**
 * Encapsulates an individual isometric agent room with Anime.js hover elevation,
 * TrimGlow emissive boosting, raycast hitbox setup, and 2D badge projection.
 */
export default class OfficeRoom {
  constructor(sceneRoot, config) {
    this.id = config.id
    this.config = config
    this.root = sceneRoot.getObjectByName(`Room_${config.id}`)
    this.trimGlow = sceneRoot.getObjectByName(`Room_${config.id}_TrimGlow`)
    this.hitbox = sceneRoot.getObjectByName(`Hitbox_${config.id}`)
    this.anchorUI = sceneRoot.getObjectByName(`Anchor_UI_${config.id}`)
    this.camTarget = sceneRoot.getObjectByName(`CamTarget_${config.id}`)

    this.baseY = this.root ? this.root.position.y : 0
    this.isHovered = false
    this.isSelected = false
    this._hoverTween = null
    this._flashTween = null
    this._baseEmissive = 1.25
    this._hoverEmissive = 3.2
    this._selectedEmissive = 3.6
    this._flashBoost = 0
    this._anchorWorldPos = new THREE.Vector3()
    this._camTargetWorldPos = new THREE.Vector3()

    this._setupHitbox()
    this._setupMaterials()
    this._setupShadows()
    this._setupAvatars()
  }

  _setupAvatars() {
    this.avatar = this.config.avatar ? new RoomAvatar(this.root, this.config) : null
    this.passiveAvatars = (this.config.passiveWorkers || []).map(
      (npcCfg) => new PassiveWorkerAvatar(this.root, this.config, npcCfg)
    )
  }

  _setupHitbox() {
    if (!this.hitbox) return
    this.hitbox.visible = true
    this.hitbox.castShadow = false
    this.hitbox.receiveShadow = false
    this.hitbox.material = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    })
    this.hitbox.userData.roomId = this.id
  }

  _setupMaterials() {
    this._trimMaterials = []
    if (!this.trimGlow) return

    const c = new THREE.Color(this.config.color)
    const accentLuminance = Math.max(0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, 0.22)
    const lumScale = THREE.MathUtils.clamp(0.55 / accentLuminance, 1.0, 2.35)
    this._baseEmissive = 0.22
    this._hoverEmissive = 3.25 * lumScale
    this._selectedEmissive = 3.65 * lumScale

    this.trimGlow.traverse((child) => {
      if (child.isMesh && child.material) {
        const cloned = Array.isArray(child.material)
          ? child.material.map((m) => m.clone())
          : child.material.clone()
        child.material = cloned
        const list = Array.isArray(cloned) ? cloned : [cloned]
        for (const mat of list) {
          if ('emissiveIntensity' in mat) {
            mat.emissiveIntensity = this._baseEmissive
            this._trimMaterials.push(mat)
          }
        }
      }
    })
  }

  _setupShadows() {
    if (!this.root) return
    this.root.traverse((child) => {
      if (!child.isMesh) return
      if (child === this.hitbox || child.name.endsWith('_TrimGlow')) {
        child.castShadow = false
        child.receiveShadow = false
      } else {
        child.castShadow = true
        child.receiveShadow = true
      }
    })
  }

  setHovered(hovered) {
    if (this.isHovered === hovered) return
    this.isHovered = hovered
    if (this.avatar) this.avatar.setHovered(hovered)
    this._animateState()
  }

  setSelected(selected) {
    if (this.isSelected === selected) return
    this.isSelected = selected
    if (this.avatar) this.avatar.setSelected(selected)
    this._animateState()
  }

  setAgentState(state) {
    if (this.avatar) this.avatar.setState(state)
    const isWorking = state === 'working'
    for (const npc of this.passiveAvatars) {
      npc.setWorkingTempo(isWorking)
    }
  }

  triggerCelebration(durationSec = 1.65) {
    if (this.avatar) this.avatar.triggerCelebration(durationSec)
    for (const npc of this.passiveAvatars) {
      npc.triggerSubtleNod()
    }
  }

  setAvatarSpeed(multiplier) {
    if (this.avatar) this.avatar.setSpeedMultiplier(multiplier)
  }

  update(delta, elapsed) {
    if (this.avatar) this.avatar.update(delta, elapsed)
    for (const npc of this.passiveAvatars) {
      npc.update(delta, elapsed)
    }
  }

  _animateState() {
    if (!this.root) return
    if (this._hoverTween) {
      this._hoverTween.pause()
    }

    const active = this.isHovered || this.isSelected
    const targetY = this.baseY + (this.isSelected ? 0.34 : this.isHovered ? 0.28 : 0)
    const targetGlow = this.isSelected
      ? this._selectedEmissive
      : this.isHovered
        ? this._hoverEmissive
        : this._baseEmissive
    const currentGlow =
      this._trimMaterials.length > 0 ? this._trimMaterials[0].emissiveIntensity : this._baseEmissive

    const state = {
      y: this.root.position.y,
      glow: currentGlow,
    }

    this._hoverTween = animate(state, {
      y: targetY,
      glow: targetGlow,
      duration: active ? 360 : 420,
      ease: active ? 'outBack' : 'outExpo',
      onUpdate: () => {
        this.root.position.y = state.y
        for (const mat of this._trimMaterials) {
          mat.emissiveIntensity = state.glow + this._flashBoost
        }
      },
    })
  }

  flashActivity() {
    if (this._flashTween) {
      this._flashTween.pause()
    }
    const state = { boost: 1.8 }
    this._flashTween = animate(state, {
      boost: 0,
      duration: 650,
      ease: 'outExpo',
      onUpdate: () => {
        this._flashBoost = state.boost
        const base = this.isSelected
          ? this._selectedEmissive
          : this.isHovered
            ? this._hoverEmissive
            : this._baseEmissive
        for (const mat of this._trimMaterials) {
          mat.emissiveIntensity = base + this._flashBoost
        }
      },
    })
  }

  getFocusTarget() {
    if (this.camTarget) {
      this.camTarget.getWorldPosition(this._camTargetWorldPos)
    } else if (this.root) {
      this.root.getWorldPosition(this._camTargetWorldPos)
    }
    return this._camTargetWorldPos.clone()
  }

  getScreenAnchor(camera, width, height) {
    if (this.anchorUI) {
      this.anchorUI.getWorldPosition(this._anchorWorldPos)
    } else if (this.root) {
      this.root.getWorldPosition(this._anchorWorldPos)
      this._anchorWorldPos.y += 3.0
    }
    const projected = this._anchorWorldPos.clone().project(camera)
    return {
      x: (projected.x * 0.5 + 0.5) * width,
      y: (-projected.y * 0.5 + 0.5) * height,
      visible: projected.z < 1,
    }
  }

  destroy() {
    if (this._hoverTween) this._hoverTween.pause()
    if (this._flashTween) this._flashTween.pause()
    if (this.avatar) this.avatar.destroy()
    for (const npc of this.passiveAvatars) npc.destroy()
  }
}
