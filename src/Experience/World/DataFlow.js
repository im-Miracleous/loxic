import * as THREE from 'three'
import { animate } from 'animejs'
import EventEmitter from '../Utils/EventEmitter.js'
import pulseVertexShader from '../../shaders/pulse.vert.glsl?raw'
import pulseFragmentShader from '../../shaders/pulse.frag.glsl?raw'
import { ROOM_CONFIGS } from '../../ui/officeConfig.js'

/**
 * Manages GLSL cable light-pulse shaders on Conduit_*_Pulse meshes and
 * Anime.js-driven glowing data packets traveling along Path_*_01..03 waypoints.
 */
export default class DataFlow extends EventEmitter {
  constructor(experience, gltfScene, brainHub, roomsMap) {
    super()
    this.experience = experience
    this.scene = experience.scene
    this.brainHub = brainHub
    this.roomsMap = roomsMap

    this.conduits = new Map()
    this.paths = new Map()
    this.packetGroup = new THREE.Group()
    this.packetGroup.name = 'DataFlow_Packets'
    this.scene.add(this.packetGroup)

    this.settings = {
      pulseSpeed: 0.48,
      pulseIntensity: 1.15,
      ambientTraffic: true,
    }

    this._ambientTimer = 0
    this._isWorkflowRunning = false
    this._activeTweens = new Set()
    this._activeTimers = new Set()
    this._headGeo = new THREE.SphereGeometry(0.11, 16, 16)
    this._haloGeo = new THREE.SphereGeometry(0.22, 12, 12)
    this._tailGeo = new THREE.SphereGeometry(0.075, 10, 10)
    this._tailCount = 5

    this._bindConduitsAndPaths(gltfScene)
    this._setupDebug()
  }

  _bindConduitsAndPaths(gltfScene) {
    gltfScene.updateMatrixWorld(true)

    for (const cfg of ROOM_CONFIGS) {
      const color = new THREE.Color(cfg.color)

      const conduitMesh = gltfScene.getObjectByName(`Conduit_${cfg.id}_Pulse`)
      if (conduitMesh && conduitMesh.isMesh) {
        const shaderMat = new THREE.ShaderMaterial({
          vertexShader: pulseVertexShader,
          fragmentShader: pulseFragmentShader,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: Math.random() * 10 },
            uColor: { value: color.clone() },
            uSpeed: { value: this.settings.pulseSpeed },
            uDirection: { value: 1.0 },
            uIntensity: { value: this.settings.pulseIntensity },
            uActive: { value: 0.0 },
            uPacketPos: { value: 0.5 },
            uPacketActive: { value: 0.0 },
          },
        })
        conduitMesh.material = shaderMat
        conduitMesh.renderOrder = 2
        this.conduits.set(cfg.id, { mesh: conduitMesh, material: shaderMat, color })
      }

      const points = []
      for (const idx of ['01', '02', '03']) {
        const wp = gltfScene.getObjectByName(`Path_${cfg.id}_${idx}`)
        if (wp) {
          const pos = new THREE.Vector3()
          wp.getWorldPosition(pos)
          pos.y += 0.14
          points.push(pos)
        }
      }
      if (points.length >= 2) {
        this.paths.set(cfg.id, new THREE.CatmullRomCurve3(points))
      }
    }
  }

  /**
   * Sends a smooth comet-style glowing data packet with trailing beads along the cable curve
   * while synchronizing the underlying GLSL cable flow wave.
   */
  sendPacket(roomId, direction = 'to-brain', options = {}) {
    const curve = this.paths.get(roomId)
    const conduit = this.conduits.get(roomId)
    if (!curve) return Promise.resolve()

    const duration = options.duration ?? 1150
    const color = options.color
      ? new THREE.Color(options.color)
      : conduit
        ? conduit.color.clone()
        : new THREE.Color('#00f0ff')

    if (conduit) {
      conduit.material.uniforms.uDirection.value = direction === 'to-brain' ? 1.0 : -1.0
      const boostState = { active: 1.0 }
      const boostTween = animate(boostState, {
        active: 0.0,
        duration: duration + 500,
        ease: 'outQuad',
        onUpdate: () => {
          conduit.material.uniforms.uActive.value = boostState.active
        },
        onComplete: () => this._activeTweens.delete(boostTween),
      })
      this._activeTweens.add(boostTween)
    }

    const orbGroup = new THREE.Group()
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
    })
    const haloMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

    const coreMesh = new THREE.Mesh(this._headGeo, coreMat)
    const haloMesh = new THREE.Mesh(this._haloGeo, haloMat)
    orbGroup.add(coreMesh, haloMesh)
    this.packetGroup.add(orbGroup)

    const tailNodes = []
    for (let i = 0; i < this._tailCount; i++) {
      const ratio = 1 - i / this._tailCount
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      const mesh = new THREE.Mesh(this._tailGeo, mat)
      mesh.scale.setScalar(0.35 + ratio * 0.65)
      this.packetGroup.add(mesh)
      tailNodes.push({ mesh, mat, lag: (i + 1) * 0.032, ratio })
    }

    const room = this.roomsMap.get(roomId)
    const shouldFlashRoom = options.flashRoom !== false
    if (direction === 'to-brain' && room && shouldFlashRoom) room.flashActivity()
    if (direction === 'from-brain' && this.brainHub) this.brainHub.triggerPulse()

    return new Promise((resolve) => {
      const progress = { t: direction === 'to-brain' ? 0 : 1 }
      const targetT = direction === 'to-brain' ? 1 : 0
      const dirSign = direction === 'to-brain' ? 1 : -1
      const point = new THREE.Vector3()
      const tailPoint = new THREE.Vector3()

      const tween = animate(progress, {
        t: targetT,
        duration,
        ease: 'inOutCubic',
        onUpdate: () => {
          const headT = THREE.MathUtils.clamp(progress.t, 0, 1)
          const travelNorm = direction === 'to-brain' ? headT : 1 - headT
          const envelope =
            THREE.MathUtils.smoothstep(travelNorm, 0.0, 0.14) *
            (1.0 - THREE.MathUtils.smoothstep(travelNorm, 0.84, 1.0))

          curve.getPointAt(headT, point)
          orbGroup.position.copy(point)
          coreMat.opacity = envelope
          haloMat.opacity = envelope * 0.7
          orbGroup.scale.setScalar(0.65 + envelope * 0.45)

          for (const tail of tailNodes) {
            const tt = THREE.MathUtils.clamp(headT - dirSign * tail.lag, 0, 1)
            curve.getPointAt(tt, tailPoint)
            tail.mesh.position.copy(tailPoint)
            tail.mat.opacity = envelope * tail.ratio * 0.52
          }

          if (conduit) {
            conduit.material.uniforms.uPacketPos.value = headT
            conduit.material.uniforms.uPacketActive.value = envelope
          }
        },
        onComplete: () => {
          this.packetGroup.remove(orbGroup)
          coreMat.dispose()
          haloMat.dispose()
          for (const tail of tailNodes) {
            this.packetGroup.remove(tail.mesh)
            tail.mat.dispose()
          }
          if (conduit) {
            conduit.material.uniforms.uPacketActive.value = 0.0
          }
          this._activeTweens.delete(tween)

          if (direction === 'to-brain' && this.brainHub) {
            this.brainHub.triggerPulse()
          } else if (direction === 'from-brain' && room && shouldFlashRoom) {
            room.flashActivity()
          }
          resolve()
        },
      })
      this._activeTweens.add(tween)
    })
  }

  _delay(ms) {
    return new Promise((resolve) => {
      const id = setTimeout(() => {
        this._activeTimers.delete(id)
        resolve()
      }, ms)
      this._activeTimers.add(id)
    })
  }

  _setRoomState(roomId, state) {
    const room = this.roomsMap.get(roomId)
    if (room) room.setAgentState(state)
    this.trigger('agentState', { roomId, state })
  }

  _celebrateAll(durationSec = 1.7) {
    for (const room of this.roomsMap.values()) {
      room.triggerCelebration(durationSec)
    }
  }

  /**
   * Runs a realistic chained multi-agent workflow through THE BRAIN,
   * triggering each room's Hero Chibi active reaction + effects in sequence
   * and a synchronized celebration when complete.
   */
  async runWorkflow(promptText = '') {
    if (this._isWorkflowRunning) return
    this._isWorkflowRunning = true

    const lower = promptText.toLowerCase()
    const topic = promptText.trim() || 'Q2 AI Launch Campaign'

    try {
      this._emitActivity(
        'Brain',
        'Shared Memory',
        `Retrieving semantic context for "${topic}"`,
        '#00f0ff'
      )
      await this.sendPacket('Orchestrator', 'from-brain', { duration: 760, color: '#00f0ff' })

      this._setRoomState('Orchestrator', 'working')
      this._emitActivity(
        'Orchestrator',
        'Task Dispatch',
        `Orchestrator decomposing "${topic}" into specialist subtasks`,
        '#ff9338'
      )
      await this._delay(1000)
      this._setRoomState('Orchestrator', 'idle')
      await this.sendPacket('Orchestrator', 'to-brain', { duration: 720 })

      if (lower.includes('file') || lower.includes('folder') || lower.includes('sort')) {
        await this.sendPacket('Filesystem', 'from-brain', { duration: 820 })
        this._setRoomState('Filesystem', 'working')
        this._emitActivity(
          'Filesystem',
          'Filesystem',
          'Classified local files offline via OpenVINO sandbox',
          '#00f0aa'
        )
        await this._delay(1150)
        this._setRoomState('Filesystem', 'idle')
        await this.sendPacket('Filesystem', 'to-brain', { duration: 800 })
      } else {
        await Promise.all([
          this.sendPacket('Research', 'from-brain', { duration: 840 }),
          this.sendPacket('Writing', 'from-brain', { duration: 920 }),
        ])
        this._setRoomState('Research', 'working')
        this._setRoomState('Writing', 'working')
        this._emitActivity(
          'Research',
          'Research',
          'Collected 4 trending references & verified citations',
          '#00d8ff'
        )
        this._emitActivity(
          'Writing',
          'Writing',
          'Drafted structured brief and 3 social video scripts',
          '#ffc947'
        )
        await this._delay(1250)

        this._setRoomState('Research', 'idle')
        this._setRoomState('Writing', 'idle')
        await Promise.all([
          this.sendPacket('Research', 'to-brain', { duration: 780 }),
          this.sendPacket('Writing', 'to-brain', { duration: 860 }),
        ])

        await Promise.all([
          this.sendPacket('Creative', 'from-brain', { duration: 820 }),
          this.sendPacket('Social', 'from-brain', { duration: 940 }),
        ])
        this._setRoomState('Creative', 'working')
        this._setRoomState('Social', 'working')
        this._emitActivity(
          'Creative',
          'Creative',
          'Generated slide deck visuals & thumbnail assets',
          '#b666ff'
        )
        this._emitActivity(
          'Social',
          'Social',
          'Scheduled cross-platform posts (Shorts, Reels, TikTok)',
          '#fb4fa0'
        )
        await this._delay(1250)

        this._setRoomState('Creative', 'idle')
        this._setRoomState('Social', 'idle')
        await Promise.all([
          this.sendPacket('Creative', 'to-brain', { duration: 780 }),
          this.sendPacket('Social', 'to-brain', { duration: 880 }),
        ])

        await this.sendPacket('Filesystem', 'from-brain', { duration: 760 })
        this._setRoomState('Filesystem', 'working')
        this._emitActivity(
          'Filesystem',
          'Filesystem',
          'Archived project outputs & updated local vector index',
          '#00f0aa'
        )
        await this._delay(1050)
        this._setRoomState('Filesystem', 'idle')
        await this.sendPacket('Filesystem', 'to-brain', { duration: 740 })
      }

      this._emitActivity(
        'Orchestrator',
        'Workflow Complete',
        `All outputs verified and synced to Shared Memory`,
        '#00f0aa'
      )
      this._celebrateAll(1.7)
    } finally {
      for (const cfg of ROOM_CONFIGS) {
        this._setRoomState(cfg.id, 'idle')
      }
      this._isWorkflowRunning = false
    }
  }

  async dispatchSingleAgent(roomId) {
    const cfg = ROOM_CONFIGS.find((r) => r.id === roomId)
    if (!cfg) return
    this._emitActivity(
      cfg.id,
      cfg.name,
      `Dispatching live subtask to ${cfg.name} (${cfg.role})`,
      cfg.color
    )
    await this.sendPacket(roomId, 'from-brain', { duration: 780 })
    this._setRoomState(roomId, 'working')
    await this._delay(1250)
    this._setRoomState(roomId, 'idle')
    await this.sendPacket(roomId, 'to-brain', { duration: 780 })
    const room = this.roomsMap.get(roomId)
    if (room) room.triggerCelebration(1.3)
  }

  _emitActivity(agentId, title, message, color) {
    this.trigger('activity', { agentId, title, message, color, time: 'now' })
  }

  _setupDebug() {
    if (!this.experience.debug) return
    const folder = this.experience.debug.addFolder('Data Flow & Cables')
    folder.add(this.settings, 'pulseSpeed', 0.1, 2.0, 0.05).name('Cable Pulse Speed')
    folder.add(this.settings, 'pulseIntensity', 0.3, 3.0, 0.05).name('Pulse Brightness')
    folder.add(this.settings, 'ambientTraffic').name('Ambient Traffic')
    folder.add({ run: () => this.runWorkflow() }, 'run').name('Run Full Workflow')
    folder.close()
  }

  update(delta) {
    for (const entry of this.conduits.values()) {
      entry.material.uniforms.uTime.value += delta
      entry.material.uniforms.uSpeed.value = this.settings.pulseSpeed
      entry.material.uniforms.uIntensity.value = this.settings.pulseIntensity
    }

    if (this.settings.ambientTraffic && !this._isWorkflowRunning) {
      this._ambientTimer += delta
      if (this._ambientTimer >= 2.2) {
        this._ambientTimer = 0
        const pick = ROOM_CONFIGS[Math.floor(Math.random() * ROOM_CONFIGS.length)]
        const dir = Math.random() > 0.5 ? 'to-brain' : 'from-brain'
        this.sendPacket(pick.id, dir, { duration: 1100, flashRoom: false })
      }
    }
  }

  destroy() {
    for (const tween of this._activeTweens) {
      tween.pause()
    }
    this._activeTweens.clear()
    for (const id of this._activeTimers) {
      clearTimeout(id)
    }
    this._activeTimers.clear()
    this._headGeo.dispose()
    this._haloGeo.dispose()
    this._tailGeo.dispose()
    this.scene.remove(this.packetGroup)
    this.clear()
  }
}
