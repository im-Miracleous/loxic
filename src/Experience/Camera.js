import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { animate } from 'animejs'
import EventEmitter from './Utils/EventEmitter.js'

const DEFAULT_POSITION = new THREE.Vector3(29.0, 23.5, 24.0)
const DEFAULT_TARGET = new THREE.Vector3(2.3, 0.4, -2.3)
const FOCUS_OFFSET = new THREE.Vector3(11.5, 10.0, 11.5)
const MODE_PRESETS = {
  office: {
    pos: DEFAULT_POSITION,
    target: DEFAULT_TARGET,
    minDist: 12,
    maxDist: 62,
    maxPolar: Math.PI * 0.43,
    panLimit: 14.5,
  },
  tasks: {
    pos: new THREE.Vector3(23.0, 32.5, 23.0),
    target: new THREE.Vector3(0.0, 0.2, -1.0),
    minDist: 12,
    maxDist: 64,
    maxPolar: Math.PI * 0.43,
    panLimit: 14.5,
  },
  calendar: {
    pos: new THREE.Vector3(21.0, 27.0, 25.0),
    target: new THREE.Vector3(0.0, 1.4, -0.5),
    minDist: 12,
    maxDist: 64,
    maxPolar: Math.PI * 0.44,
    panLimit: 14.5,
  },
  memory: {
    pos: new THREE.Vector3(0.0, 5.8, 17.5),
    target: new THREE.Vector3(0.0, 2.1, 0.0),
    minDist: 7.5,
    maxDist: 34,
    maxPolar: Math.PI * 0.62,
    panLimit: 9.0,
  },
}

/**
 * Low-FOV perspective isometric camera with Orbit/Pan controls, keyboard panning,
 * safe boundary clamping, and Anime.js focus transitions.
 */
export default class Camera extends EventEmitter {
  constructor(experience) {
    super()
    this.experience = experience
    this.sizes = experience.sizes
    this.scene = experience.scene
    this.canvas = experience.canvas

    this.mode = 'orbit'
    this.interactive = true
    this._panLimit = MODE_PRESETS.office.panLimit
    this._activeTween = null
    this._pressedKeys = new Set()
    this._panVec = new THREE.Vector3()
    this._fwdVec = new THREE.Vector3()
    this._rightVec = new THREE.Vector3()

    this._initCamera()
    this._initControls()
    this._bindKeyboard()
  }

  _initCamera() {
    this.instance = new THREE.PerspectiveCamera(
      28,
      this.sizes.width / this.sizes.height,
      0.5,
      220
    )
    this.instance.position.copy(DEFAULT_POSITION)
    this.scene.add(this.instance)
  }

  _initControls() {
    this.controls = new OrbitControls(this.instance, this.canvas)
    this.controls.target.copy(DEFAULT_TARGET)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.065
    this.controls.screenSpacePanning = false
    this.controls.rotateSpeed = 0.65
    this.controls.panSpeed = 0.9
    this.controls.zoomSpeed = 0.9
    this.controls.minDistance = 12
    this.controls.maxDistance = 62
    this.controls.minPolarAngle = Math.PI * 0.14
    this.controls.maxPolarAngle = Math.PI * 0.43

    this.controls.addEventListener('start', () => {
      if (this._activeTween) {
        this._activeTween.pause()
        this._activeTween = null
      }
    })
    this.controls.update()
  }

  _bindKeyboard() {
    this._onKeyDown = (e) => {
      if (!this.interactive) return
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      const key = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        if (key === 'd' && !e.shiftKey && !e.ctrlKey) return
        this._pressedKeys.add(key)
      }
      if (key === 'r' || key === 'escape') {
        this.resetView()
        this.trigger('reset')
      }
    }

    this._onKeyUp = (e) => {
      this._pressedKeys.delete(e.key.toLowerCase())
    }

    window.addEventListener('keydown', this._onKeyDown)
    window.addEventListener('keyup', this._onKeyUp)
  }

  setControlMode(mode) {
    this.mode = mode === 'pan' ? 'pan' : 'orbit'
    if (this.mode === 'pan') {
      this.controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      }
    } else {
      this.controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      }
    }
    this.trigger('modeChange', this.mode)
  }

  toggleControlMode() {
    this.setControlMode(this.mode === 'orbit' ? 'pan' : 'orbit')
    return this.mode
  }

  setInteractive(enabled) {
    this.interactive = Boolean(enabled)
    this.controls.enabled = this.interactive
    if (!this.interactive) {
      this._pressedKeys.clear()
    }
  }

  setModePreset(mode, duration = 900) {
    const preset = MODE_PRESETS[mode] || MODE_PRESETS.office
    this.controls.minDistance = preset.minDist
    this.controls.maxDistance = preset.maxDist
    this.controls.maxPolarAngle = preset.maxPolar
    this._panLimit = preset.panLimit
    this._animateTo(preset.pos.clone(), preset.target.clone(), duration)
  }

  focusOn(targetPos, offset = FOCUS_OFFSET, duration = 850) {
    const destTarget = targetPos.clone()
    const destPos = destTarget.clone().add(offset)
    this._animateTo(destPos, destTarget, duration)
  }

  resetView(duration = 850) {
    this._animateTo(DEFAULT_POSITION.clone(), DEFAULT_TARGET.clone(), duration)
  }

  zoomBy(factor) {
    const offset = this.instance.position.clone().sub(this.controls.target)
    const nextDist = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance
    )
    offset.setLength(nextDist)
    const destPos = this.controls.target.clone().add(offset)
    this._animateTo(destPos, this.controls.target.clone(), 380)
  }

  getZoomPercent() {
    const baseDist = DEFAULT_POSITION.distanceTo(DEFAULT_TARGET)
    const currDist = this.instance.position.distanceTo(this.controls.target)
    return Math.round((baseDist / Math.max(currDist, 1)) * 100)
  }

  _animateTo(destPos, destTarget, duration) {
    if (this._activeTween) {
      this._activeTween.pause()
    }

    const state = {
      px: this.instance.position.x,
      py: this.instance.position.y,
      pz: this.instance.position.z,
      tx: this.controls.target.x,
      ty: this.controls.target.y,
      tz: this.controls.target.z,
    }

    this._activeTween = animate(state, {
      px: destPos.x,
      py: destPos.y,
      pz: destPos.z,
      tx: destTarget.x,
      ty: destTarget.y,
      tz: destTarget.z,
      duration,
      ease: 'outExpo',
      onUpdate: () => {
        this.instance.position.set(state.px, state.py, state.pz)
        this.controls.target.set(state.tx, state.ty, state.tz)
      },
      onComplete: () => {
        this._activeTween = null
      },
    })
  }

  _applyKeyboardPan(delta) {
    if (this._pressedKeys.size === 0) return

    let moveX = 0
    let moveZ = 0
    if (this._pressedKeys.has('w') || this._pressedKeys.has('arrowup')) moveZ += 1
    if (this._pressedKeys.has('s') || this._pressedKeys.has('arrowdown')) moveZ -= 1
    if (this._pressedKeys.has('a') || this._pressedKeys.has('arrowleft')) moveX -= 1
    if (this._pressedKeys.has('arrowright')) moveX += 1

    if (moveX === 0 && moveZ === 0) return

    this.instance.getWorldDirection(this._fwdVec)
    this._fwdVec.y = 0
    this._fwdVec.normalize()
    this._rightVec.crossVectors(this._fwdVec, this.instance.up).normalize()

    const speed = 14 * delta
    this._panVec
      .set(0, 0, 0)
      .addScaledVector(this._rightVec, moveX * speed)
      .addScaledVector(this._fwdVec, moveZ * speed)

    this.instance.position.add(this._panVec)
    this.controls.target.add(this._panVec)
  }

  _clampPanBounds() {
    const t = this.controls.target
    const clampedX = THREE.MathUtils.clamp(t.x, -this._panLimit, this._panLimit)
    const clampedZ = THREE.MathUtils.clamp(t.z, -this._panLimit, this._panLimit)
    const clampedY = THREE.MathUtils.clamp(t.y, 0, 5.5)

    const dx = clampedX - t.x
    const dy = clampedY - t.y
    const dz = clampedZ - t.z

    if (dx !== 0 || dy !== 0 || dz !== 0) {
      t.set(clampedX, clampedY, clampedZ)
      this.instance.position.x += dx
      this.instance.position.y += dy
      this.instance.position.z += dz
    }
  }

  resize() {
    this.instance.aspect = this.sizes.width / this.sizes.height
    this.instance.updateProjectionMatrix()
  }

  update(delta) {
    this._applyKeyboardPan(delta)
    this.controls.update()
    this._clampPanBounds()
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown)
    window.removeEventListener('keyup', this._onKeyUp)
    if (this._activeTween) this._activeTween.pause()
    this.controls.dispose()
    this.clear()
  }
}
