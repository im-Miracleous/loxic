import * as THREE from 'three'
import { animate } from 'animejs'
import EventEmitter from '../Utils/EventEmitter.js'
import Environment from './Environment.js'
import BrainHub from './BrainHub.js'
import OfficeRoom from './OfficeRoom.js'
import DataFlow from './DataFlow.js'
import { ROOM_CONFIGS } from '../../ui/officeConfig.js'

/**
 * Coordinates the 3D office model, environment lighting, Brain hub, six rooms,
 * cable data flow, and pointer raycasting interactions.
 */
export default class World extends EventEmitter {
  constructor(experience) {
    super()
    this.experience = experience
    this.scene = experience.scene
    this.resources = experience.resources
    this.camera = experience.camera
    this.canvas = experience.canvas

    this.environment = new Environment(experience)
    this.brainHub = null
    this.rooms = new Map()
    this.dataFlow = null

    this.hoveredRoomId = null
    this.selectedRoomId = null
    this.raycastEnabled = true
    this._officeShellVisible = true
    this._shellTween = null
    this._shellEntries = []
    this._hitboxes = []
    this._raycaster = new THREE.Raycaster()
    this._pointer = new THREE.Vector2(-10, -10)
    this._pointerDownPos = { x: 0, y: 0 }

    this.resources.on('ready', () => this._onResourcesReady())
    this.camera.on('reset', () => this.selectRoom(null, false))
  }

  _onResourcesReady() {
    const gltf = this.resources.items.loxicOffice
    if (!gltf) return

    this.modelRoot = gltf.scene
    this.scene.add(this.modelRoot)
    this._shellEntries = this.modelRoot.children
      .filter((child) => child.name !== 'Hub_Brain' && !child.isLight)
      .map((child) => ({ obj: child, baseY: child.position.y }))
    if (!this._officeShellVisible) {
      for (const entry of this._shellEntries) {
        entry.obj.position.y = entry.baseY - 5.5
        entry.obj.visible = false
      }
    }

    this.environment.calibrateGltfLights(this.modelRoot)
    this._configureGround(this.modelRoot)

    this.brainHub = new BrainHub(gltf)
    if (this.brainHub.hitbox) {
      this._hitboxes.push(this.brainHub.hitbox)
    }

    for (const cfg of ROOM_CONFIGS) {
      const room = new OfficeRoom(this.modelRoot, cfg)
      this.rooms.set(cfg.id, room)
      if (room.hitbox) {
        this._hitboxes.push(room.hitbox)
      }
    }

    this.dataFlow = new DataFlow(this.experience, this.modelRoot, this.brainHub, this.rooms)
    if (!this._officeShellVisible) this.dataFlow.packetGroup.visible = false
    this.dataFlow.on('activity', (event) => this.trigger('activity', event))
    this.dataFlow.on('agentState', (event) => this.trigger('agentState', event))

    this._setupAvatarDebug()
    this._bindPointerEvents()
    this.trigger('ready')
  }

  _setupAvatarDebug() {
    if (!this.experience.debug) return
    const folder = this.experience.debug.addFolder('Chibi Avatars')
    const state = { speed: 1.0 }
    folder
      .add(state, 'speed', 0.2, 2.5, 0.05)
      .name('Animation Speed')
      .onChange((val) => {
        for (const room of this.rooms.values()) room.setAvatarSpeed(val)
      })
    folder
      .add(
        {
          triggerAll: () => {
            for (const room of this.rooms.values()) room.setAgentState('working')
            setTimeout(() => {
              for (const room of this.rooms.values()) room.setAgentState('idle')
            }, 3000)
          },
        },
        'triggerAll'
      )
      .name('Trigger All Working (3s)')
    folder
      .add(
        {
          celebrate: () => {
            for (const room of this.rooms.values()) room.triggerCelebration(1.8)
          },
        },
        'celebrate'
      )
      .name('Trigger Team Celebrate')

    for (const cfg of ROOM_CONFIGS) {
      folder
        .add(
          {
            test: () => {
              if (this.dataFlow) this.dataFlow.dispatchSingleAgent(cfg.id)
            },
          },
          'test'
        )
        .name(`Test ${cfg.name}`)
    }
    folder.close()
  }

  _configureGround(root) {
    const ground = root.getObjectByName('Ground_Base_Plane')
    if (ground && ground.isMesh) {
      ground.receiveShadow = true
      ground.castShadow = false
    }
    for (const name of ['Ground_Grid_Lines', 'Ground_Circuit_Traces']) {
      const obj = root.getObjectByName(name)
      if (obj && obj.isMesh) {
        obj.castShadow = false
        obj.receiveShadow = false
      }
    }
  }

  _bindPointerEvents() {
    this._onPointerMove = (event) => {
      if (!this.raycastEnabled) return
      const rect = this.canvas.getBoundingClientRect()
      this._pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      this._pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      this._updateHover()
    }

    this._onPointerDown = (event) => {
      if (!this.raycastEnabled) return
      this._pointerDownPos.x = event.clientX
      this._pointerDownPos.y = event.clientY
    }

    this._onPointerUp = (event) => {
      if (!this.raycastEnabled) return
      const dist = Math.hypot(
        event.clientX - this._pointerDownPos.x,
        event.clientY - this._pointerDownPos.y
      )
      if (dist > 6) return

      const hitId = this._raycastRoom()
      if (hitId) {
        this.selectRoom(hitId)
      }
    }

    this.canvas.addEventListener('pointermove', this._onPointerMove)
    this.canvas.addEventListener('pointerdown', this._onPointerDown)
    this.canvas.addEventListener('pointerup', this._onPointerUp)
  }

  _raycastRoom() {
    if (this._hitboxes.length === 0) return null
    this._raycaster.setFromCamera(this._pointer, this.camera.instance)
    const hits = this._raycaster.intersectObjects(this._hitboxes, false)
    return hits.length > 0 ? hits[0].object.userData.roomId : null
  }

  _updateHover() {
    const hitId = this._raycastRoom()
    if (hitId === this.hoveredRoomId) return

    if (this.hoveredRoomId === 'Brain' && this.brainHub) {
      this.brainHub.setHovered(false)
    } else if (this.hoveredRoomId && this.rooms.has(this.hoveredRoomId)) {
      this.rooms.get(this.hoveredRoomId).setHovered(false)
    }

    this.hoveredRoomId = hitId

    if (hitId === 'Brain' && this.brainHub) {
      this.brainHub.setHovered(true)
      this.canvas.style.cursor = 'pointer'
    } else if (hitId && this.rooms.has(hitId)) {
      this.rooms.get(hitId).setHovered(true)
      this.canvas.style.cursor = 'pointer'
    } else {
      this.canvas.style.cursor = this.camera.mode === 'pan' ? 'grab' : 'default'
    }

    this.trigger('hover', hitId)
  }

  selectRoom(roomId, animateCamera = true) {
    if (this.selectedRoomId === 'Brain' && this.brainHub) {
      this.brainHub.setSelected(false)
    } else if (this.selectedRoomId && this.rooms.has(this.selectedRoomId)) {
      this.rooms.get(this.selectedRoomId).setSelected(false)
    }

    this.selectedRoomId = roomId

    if (roomId === 'Brain' && this.brainHub) {
      this.brainHub.setSelected(true)
      if (animateCamera) {
        this.camera.focusOn(this.brainHub.getFocusTarget())
      }
      this.brainHub.triggerPulse()
    } else if (roomId && this.rooms.has(roomId)) {
      const room = this.rooms.get(roomId)
      room.setSelected(true)
      if (animateCamera) {
        this.camera.focusOn(room.getFocusTarget())
      }
    } else if (!roomId && animateCamera) {
      this.camera.resetView()
    }

    this.trigger('select', roomId)
  }

  update(delta, elapsed) {
    if (this.brainHub) this.brainHub.update(delta, elapsed)
    for (const room of this.rooms.values()) {
      room.update(delta, elapsed)
    }
    if (this.dataFlow) this.dataFlow.update(delta)
  }

  setRaycastEnabled(enabled) {
    this.raycastEnabled = Boolean(enabled)
    if (!this.raycastEnabled && this.hoveredRoomId) {
      if (this.hoveredRoomId === 'Brain' && this.brainHub) {
        this.brainHub.setHovered(false)
      } else if (this.rooms.has(this.hoveredRoomId)) {
        this.rooms.get(this.hoveredRoomId).setHovered(false)
      }
      this.hoveredRoomId = null
      this.trigger('hover', null)
    }
  }

  /**
   * Smoothly lowers/hides surrounding office rooms while keeping Hub_Brain active (used by /memory).
   */
  setOfficeShellVisible(visible, duration = 680) {
    if (this._officeShellVisible === visible) return
    this._officeShellVisible = visible
    if (!this._shellEntries.length) return
    if (this._shellTween) this._shellTween.pause()

    if (visible) {
      for (const entry of this._shellEntries) entry.obj.visible = true
      if (this.dataFlow) this.dataFlow.packetGroup.visible = true
    }

    const state = { t: visible ? 1 : 0 }
    this._shellTween = animate(state, {
      t: visible ? 0 : 1,
      duration,
      ease: 'outExpo',
      onUpdate: () => {
        const yShift = -5.5 * state.t
        for (const entry of this._shellEntries) {
          entry.obj.position.y = entry.baseY + yShift
        }
      },
      onComplete: () => {
        if (!visible) {
          for (const entry of this._shellEntries) entry.obj.visible = false
          if (this.dataFlow) this.dataFlow.packetGroup.visible = false
        }
        this._shellTween = null
      },
    })
  }

  destroy() {
    if (this._shellTween) this._shellTween.pause()
    if (this._onPointerMove) {
      this.canvas.removeEventListener('pointermove', this._onPointerMove)
      this.canvas.removeEventListener('pointerdown', this._onPointerDown)
      this.canvas.removeEventListener('pointerup', this._onPointerUp)
    }
    for (const room of this.rooms.values()) room.destroy()
    if (this.brainHub) this.brainHub.destroy()
    if (this.dataFlow) this.dataFlow.destroy()
    this.environment.destroy()
    this.clear()
  }
}
