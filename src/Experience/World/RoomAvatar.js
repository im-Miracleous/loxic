import * as THREE from 'three'
import { buildChibiRig } from './ChibiRig.js'
import AvatarEffects from './AvatarEffects.js'

const ROLE_PHASE = {
  Orchestrator: 0.3,
  Research: 1.7,
  Writing: 3.1,
  Social: 4.4,
  Filesystem: 5.6,
  Creative: 2.3,
}

/**
 * Hero Chibi avatar controller for an individual agent room.
 * Handles smooth blending across idle, hover acknowledgment, active workflow
 * processing (+ 3D effects), and synchronized celebration states.
 */
export default class RoomAvatar {
  constructor(roomRoot, config) {
    this.id = config.id
    this.config = config
    this.avatarCfg = config.avatar
    this.roomRoot = roomRoot

    this.state = 'idle'
    this.speedMultiplier = 1.0
    this._workWeight = 0
    this._celebrateWeight = 0
    this._celebrateTimer = 0
    this._greetWeight = 0
    this._isHovered = false
    this._isSelected = false
    this._phase = ROLE_PHASE[this.id] ?? Math.random() * 6.28
    this._localTime = this._phase

    // Natural eye-blink timers
    this._blinkCooldown = 2.0 + Math.random() * 2.5
    this._blinkElapsed = -1

    this.rig = buildChibiRig({
      roleId: this.id,
      tier: 'hero',
      posture: this.avatarCfg.posture,
    })

    this.group = new THREE.Group()
    this.group.name = `Avatar_Hero_${this.id}`
    this.group.position.set(...this.avatarCfg.position)
    this.group.rotation.y = this.avatarCfg.rotationY
    this.group.add(this.rig.root)

    this.effects = new AvatarEffects(this.id, config.color)
    this.group.add(this.effects.group)

    this._baseHipsY = this.rig.joints.hips.position.y

    if (roomRoot) {
      roomRoot.add(this.group)
    }
  }

  setHovered(hovered) {
    this._isHovered = hovered
  }

  setSelected(selected) {
    this._isSelected = selected
  }

  setState(nextState) {
    this.state = nextState === 'working' ? 'working' : 'idle'
  }

  triggerCelebration(durationSec = 1.65) {
    this._celebrateTimer = Math.max(this._celebrateTimer, durationSec)
  }

  setSpeedMultiplier(val) {
    this.speedMultiplier = val
  }

  update(delta) {
    const dt = Math.min(delta, 0.05) * this.speedMultiplier
    this._localTime += dt
    const t = this._localTime

    // Smooth blend weights
    const targetWork = this.state === 'working' ? 1 : 0
    const workLerp = 1 - Math.exp(-dt * 7.5)
    this._workWeight = THREE.MathUtils.lerp(this._workWeight, targetWork, workLerp)

    if (this._celebrateTimer > 0) {
      this._celebrateTimer = Math.max(0, this._celebrateTimer - delta)
    }
    const targetCelebrate = this._celebrateTimer > 0 ? 1 : 0
    const celebLerp = 1 - Math.exp(-dt * 9.0)
    this._celebrateWeight = THREE.MathUtils.lerp(this._celebrateWeight, targetCelebrate, celebLerp)

    const targetGreet =
      (this._isHovered || this._isSelected) && this._workWeight < 0.25 && this._celebrateWeight < 0.25
        ? 1
        : 0
    this._greetWeight = THREE.MathUtils.lerp(this._greetWeight, targetGreet, 1 - Math.exp(-dt * 6.5))

    this._updateBlink(dt)
    this._updateExpression()
    this._applyPose(t)

    // Emissive boost on signature glowing props & accessories
    this.rig.setEmissiveBoost(this._workWeight * 1.35 + this._celebrateWeight * 0.85)
    this.effects.update(dt, Math.max(this._workWeight, this._celebrateWeight * 0.55))
  }

  _updateBlink(dt) {
    if (this._blinkElapsed >= 0) {
      this._blinkElapsed += dt
      const blinkDur = 0.14
      if (this._blinkElapsed >= blinkDur) {
        this._blinkElapsed = -1
        this.rig.setBlink(0)
        this._blinkCooldown = 2.6 + Math.random() * 2.8
      } else {
        const closed = Math.sin((this._blinkElapsed / blinkDur) * Math.PI)
        this.rig.setBlink(closed)
      }
    } else {
      this._blinkCooldown -= dt
      if (this._blinkCooldown <= 0) {
        this._blinkElapsed = 0
      }
    }
  }

  _updateExpression() {
    if (this._celebrateWeight > 0.35 || (this.id === 'Social' && this._workWeight > 0.45)) {
      this.rig.setExpression('happy')
    } else if (this._workWeight > 0.4) {
      this.rig.setExpression('focused')
    } else {
      this.rig.setExpression('normal')
    }
  }

  _applyPose(t) {
    const j = this.rig.joints
    const w = this._workWeight
    const c = this._celebrateWeight
    const g = this._greetWeight

    // Reset baseline transforms before choreography
    let hipsY = this._baseHipsY
    let hipsRotY = 0
    let torsoRotX = 0
    let torsoRotZ = 0
    let headRotX = 0
    let headRotY = 0
    let headRotZ = 0
    let armLX = -0.15
    let armLY = 0
    let armLZ = 0.16
    let armRX = -0.15
    let armRY = 0
    let armRZ = -0.16

    if (this.id === 'Orchestrator') {
      // Talking on phone (right hand to ear, left hand gesturing & dispatching)
      const idleSwivel = Math.sin(t * 0.85) * 0.16
      const workSwivel = Math.sin(t * 3.8) * 0.12
      hipsRotY = THREE.MathUtils.lerp(idleSwivel, workSwivel, w)
      hipsY += Math.sin(t * (2.2 + w * 4.5)) * (0.012 + w * 0.015)

      torsoRotX = THREE.MathUtils.lerp(0.05 + Math.sin(t * 1.4) * 0.03, 0.2, w)
      torsoRotZ = Math.sin(t * 1.6) * 0.04

      // Right arm holds smartphone to right ear
      armRX = -2.05 + Math.sin(t * (2.5 + w * 4.0)) * 0.06
      armRZ = -0.34 - w * 0.08
      armRY = 0.22

      // Left arm gestures conversationally -> sweeps outward dispatching commands when working
      armLX = THREE.MathUtils.lerp(
        -0.88 + Math.sin(t * 2.6) * 0.22,
        -1.62 + Math.sin(t * 7.8) * 0.34,
        w
      )
      armLZ = THREE.MathUtils.lerp(
        0.28 + Math.cos(t * 2.1) * 0.14,
        0.58 + Math.cos(t * 5.2) * 0.18,
        w
      )

      // Conversational nods -> crisp dispatch nods
      headRotX = Math.sin(t * (3.6 + w * 5.0)) * (0.09 + w * 0.08)
      headRotY = Math.sin(t * 1.1) * 0.14 * (1 - w * 0.5)
      headRotZ = -0.07 + Math.sin(t * 1.7) * 0.05
    } else if (this.id === 'Research') {
      // Scanning dual monitors + holo-tablet in left hand, keyboard/chin tap in right
      const scanFreq = 1.15 + w * 3.2
      headRotY = Math.sin(t * scanFreq) * (0.3 + w * 0.12)
      headRotX = -0.06 + Math.sin(t * (2.4 + w * 6.5)) * (0.06 + w * 0.12)
      headRotZ = Math.cos(t * 1.3) * 0.05

      torsoRotX = THREE.MathUtils.lerp(0.1, 0.22, w)
      hipsY += Math.sin(t * (2.2 + w * 5.5)) * (0.01 + w * 0.016)

      // Left hand holds glowing holo-tablet, raises excitedly on Eureka
      armLX = THREE.MathUtils.lerp(-1.05 + Math.sin(t * 1.8) * 0.08, -1.52 + Math.sin(t * 6.5) * 0.18, w)
      armLZ = THREE.MathUtils.lerp(-0.14, 0.18, w)

      // Right hand types/taps desk, periodically taps chin -> excited pointer during work
      const thinkCycle = (t * 0.18) % 1
      const isThinking = thinkCycle > 0.76 && w < 0.3
      armRX = isThinking
        ? -1.85 + Math.sin(t * 4.0) * 0.06
        : THREE.MathUtils.lerp(-1.12 + Math.sin(t * 7.5) * 0.12, -1.42 + Math.cos(t * 11.0) * 0.22, w)
      armRZ = isThinking ? -0.35 : -0.08
    } else if (this.id === 'Writing') {
      // Rhythmic alternating keyboard typing + periodic thinking beat -> turbo-typing frenzy
      const thinkCycle = (t * 0.14) % 1
      const thinkWeight = w < 0.25 && thinkCycle > 0.78 ? Math.sin(((thinkCycle - 0.78) / 0.22) * Math.PI) : 0

      const typeFreq = THREE.MathUtils.lerp(9.5, 22.0, w)
      const typeAmp = THREE.MathUtils.lerp(0.13, 0.24, w)

      const typeLX = -1.16 + Math.sin(t * typeFreq) * typeAmp
      const typeRX = -1.16 + Math.cos(t * typeFreq) * typeAmp

      armLX = THREE.MathUtils.lerp(typeLX, -0.82, thinkWeight)
      armRX = THREE.MathUtils.lerp(typeRX, -1.86 + Math.sin(t * 3.5) * 0.05, thinkWeight)
      armLZ = -0.14
      armRZ = THREE.MathUtils.lerp(0.14, -0.32, thinkWeight)

      torsoRotX = THREE.MathUtils.lerp(0.14, 0.24, w) * (1 - thinkWeight * 0.75)
      hipsY += Math.abs(Math.sin(t * (3.2 + w * 7.0))) * (0.01 + w * 0.024)
      headRotX = 0.08 + Math.sin(t * (3.2 + w * 6.5)) * (0.05 + w * 0.06) - thinkWeight * 0.18
      headRotY = Math.sin(t * 1.4) * 0.12
      headRotZ = thinkWeight * 0.18
    } else if (this.id === 'Social') {
      // Standing creator vlogging with gimbal (L) and mic (R) -> energetic ON-AIR wave/hop
      const bounceFreq = 3.2 + w * 4.5
      hipsY += Math.abs(Math.sin(t * bounceFreq)) * (0.04 + w * 0.085)
      hipsRotY = Math.sin(t * (1.5 + w * 2.2)) * (0.16 + w * 0.14)

      torsoRotZ = Math.sin(t * (2.2 + w * 2.8)) * (0.07 + w * 0.06)
      torsoRotX = -0.03 + Math.sin(t * bounceFreq) * 0.04

      // Left hand holds smartphone gimbal forward at vlogging angle
      armLX = THREE.MathUtils.lerp(-1.42 + Math.sin(t * 2.0) * 0.1, -1.58 + Math.sin(t * 5.2) * 0.16, w)
      armLZ = 0.22 + Math.sin(t * 1.7) * 0.08

      // Right hand gestures with mic -> enthusiastic overhead wave on LIVE workflow
      const waveCycle = (t * 0.22) % 1
      const idleWave = waveCycle > 0.72 ? Math.sin(((waveCycle - 0.72) / 0.28) * Math.PI) : 0
      const liveWave = Math.max(idleWave * 0.75, w)

      armRX = THREE.MathUtils.lerp(
        -1.22 + Math.sin(t * 3.8) * 0.24,
        -2.22 + Math.sin(t * 10.5) * 0.28,
        liveWave
      )
      armRZ = THREE.MathUtils.lerp(-0.18, -0.45 + Math.cos(t * 10.5) * 0.18, liveWave)

      headRotZ = Math.sin(t * (2.5 + w * 3.5)) * (0.12 + w * 0.06)
      headRotY = Math.sin(t * 1.6) * 0.16
      headRotX = Math.sin(t * 3.2) * 0.05
    } else if (this.id === 'Filesystem') {
      // Standing archivist scanning glowing folder over console & checking server racks
      const scanFreq = 1.9 + w * 5.8
      hipsRotY = Math.sin(t * (0.75 + w * 2.8)) * (0.14 + w * 0.18)
      hipsY += Math.abs(Math.sin(t * (2.4 + w * 4.8))) * (0.015 + w * 0.03)
      torsoRotX = 0.09 + w * 0.08

      // Left arm holds glowing mint folder steady -> lifts briskly during rapid indexing
      armLX = THREE.MathUtils.lerp(-1.12 + Math.sin(t * 1.6) * 0.08, -1.38 + Math.sin(t * 6.5) * 0.2, w)
      armLZ = -0.18

      // Right arm sweeps optical scanner left-right
      armRX = -1.16 + Math.cos(t * scanFreq) * (0.08 + w * 0.12)
      armRY = Math.sin(t * scanFreq) * (0.34 + w * 0.26)
      armRZ = -0.12

      // Head checks console and glances toward server racks on -X
      headRotY = Math.sin(t * (0.9 + w * 2.6)) * 0.34
      headRotX = 0.12 + Math.sin(t * (2.2 + w * 4.0)) * 0.06
    } else if (this.id === 'Creative') {
      // Standing artist holding palette (L) and painting/sketching with glowing stylus (R)
      const strokeFreq = 2.3 + w * 5.2
      hipsY += Math.abs(Math.sin(t * (2.0 + w * 4.0))) * (0.022 + w * 0.045)
      hipsRotY = Math.sin(t * (1.1 + w * 2.0)) * 0.14
      torsoRotZ = Math.sin(t * (1.4 + w * 2.4)) * (0.06 + w * 0.05)

      // Left hand holds color palette
      armLX = -1.06 + Math.sin(t * 1.5) * 0.07
      armLZ = 0.24

      // Right hand paints smooth figure-eight strokes -> energized creative flourishes
      armRX = -1.28 + Math.sin(t * strokeFreq) * (0.28 + w * 0.22)
      armRZ = -0.22 + Math.cos(t * strokeFreq * 1.5) * (0.18 + w * 0.18)
      armRY = Math.sin(t * strokeFreq * 0.5) * 0.2

      // Head tilts occasionally to admire the art
      headRotZ = Math.sin(t * (1.2 + w * 2.5)) * 0.14
      headRotX = 0.06 + Math.sin(t * 1.8) * 0.08
      headRotY = Math.sin(t * 0.95) * 0.18
    }

    // Subtle friendly acknowledgment when hovering/selecting the room while idle
    if (g > 0.01) {
      headRotZ += Math.sin(t * 4.2) * 0.08 * g
      headRotX += Math.sin(t * 6.0) * 0.07 * g
      hipsY += Math.abs(Math.sin(t * 4.5)) * 0.025 * g
    }

    // Synchronized Team Celebration overlay (joyful chibi hop + raised-arms cheer!)
    if (c > 0.01) {
      const jumpAmp = this.avatarCfg.posture === 'seated' ? 0.095 : 0.19
      const hop = Math.abs(Math.sin(t * 9.5)) * jumpAmp
      hipsY += hop * c
      torsoRotX = THREE.MathUtils.lerp(torsoRotX, -0.08, c)
      torsoRotZ = THREE.MathUtils.lerp(torsoRotZ, Math.sin(t * 9.5) * 0.12, c)
      armLX = THREE.MathUtils.lerp(armLX, -2.55 + Math.sin(t * 12.0) * 0.22, c)
      armLZ = THREE.MathUtils.lerp(armLZ, 0.45, c)
      armRX = THREE.MathUtils.lerp(armRX, -2.55 + Math.cos(t * 12.0) * 0.22, c)
      armRZ = THREE.MathUtils.lerp(armRZ, -0.45, c)
      headRotX = THREE.MathUtils.lerp(headRotX, -0.14 + Math.sin(t * 10.0) * 0.1, c)
      headRotZ = THREE.MathUtils.lerp(headRotZ, Math.sin(t * 8.0) * 0.14, c)
    }

    // Apply computed joint poses
    j.hips.position.y = hipsY
    j.hips.rotation.y = hipsRotY
    j.torso.rotation.set(torsoRotX, 0, torsoRotZ)
    j.head.rotation.set(headRotX, headRotY, headRotZ)
    j.armL.rotation.set(armLX, armLY, armLZ)
    j.armR.rotation.set(armRX, armRY, armRZ)
  }

  destroy() {
    if (this.roomRoot) {
      this.roomRoot.remove(this.group)
    }
    this.effects.dispose()
    this.rig.dispose()
  }
}

/**
 * Lightweight passive side-worker NPC chibi occupying secondary chairs in
 * multi-chair rooms (Research & Writing). Minimum interaction: no hover reaction,
 * no 3D particle bursts, only a gentle ambient loop with subtle tempo boost when active.
 */
export class PassiveWorkerAvatar {
  constructor(roomRoot, roomConfig, npcCfg) {
    this.roomRoot = roomRoot
    this.npcCfg = npcCfg
    this._tempo = 1.0
    this._targetTempo = 1.0
    this._nodTimer = 0
    this._localTime = Math.random() * 6.28
    this._blinkCooldown = 2.5 + Math.random() * 3.0
    this._blinkElapsed = -1

    this.rig = buildChibiRig({
      roleId: roomConfig.id,
      tier: 'npc',
      posture: 'seated',
      npcStyle: npcCfg.style,
    })

    this.group = new THREE.Group()
    this.group.name = `Avatar_NPC_${npcCfg.id}`
    this.group.position.set(...npcCfg.position)
    this.group.rotation.y = npcCfg.rotationY
    this.group.add(this.rig.root)

    if (roomRoot) {
      roomRoot.add(this.group)
    }
  }

  setWorkingTempo(active) {
    this._targetTempo = active ? 1.5 : 1.0
  }

  triggerSubtleNod() {
    this._nodTimer = 0.85
  }

  update(delta) {
    const dt = Math.min(delta, 0.05)
    this._tempo = THREE.MathUtils.lerp(this._tempo, this._targetTempo, 1 - Math.exp(-dt * 4.5))
    this._localTime += dt * this._tempo
    const t = this._localTime

    if (this._nodTimer > 0) {
      this._nodTimer = Math.max(0, this._nodTimer - dt)
    }

    // Periodic blink
    if (this._blinkElapsed >= 0) {
      this._blinkElapsed += dt
      if (this._blinkElapsed >= 0.14) {
        this._blinkElapsed = -1
        this.rig.setBlink(0)
        this._blinkCooldown = 3.0 + Math.random() * 3.0
      } else {
        this.rig.setBlink(Math.sin((this._blinkElapsed / 0.14) * Math.PI))
      }
    } else {
      this._blinkCooldown -= dt
      if (this._blinkCooldown <= 0) this._blinkElapsed = 0
    }

    const j = this.rig.joints
    const nod = this._nodTimer > 0 ? Math.sin(this._nodTimer * 14.0) * 0.14 : 0

    if (this.npcCfg.activity === 'jotting') {
      // Gentle pen jotting & reading on wooden desk
      j.torso.rotation.x = 0.15
      j.armL.rotation.set(-1.05, 0, -0.1)
      j.armR.rotation.set(-1.14 + Math.sin(t * 6.2) * 0.09, Math.cos(t * 3.1) * 0.12, 0.14)
      j.head.rotation.set(0.14 + Math.sin(t * 1.8) * 0.05 + nod, Math.sin(t * 0.9) * 0.12, 0.04)
    } else {
      // Calm ambient keyboard typing
      j.torso.rotation.x = 0.12
      j.armL.rotation.set(-1.12 + Math.sin(t * 7.8) * 0.1, 0, -0.12)
      j.armR.rotation.set(-1.12 + Math.cos(t * 7.8) * 0.1, 0, 0.12)
      j.head.rotation.set(0.06 + Math.sin(t * 2.0) * 0.04 + nod, Math.sin(t * 0.85) * 0.16, 0)
    }
  }

  destroy() {
    if (this.roomRoot) {
      this.roomRoot.remove(this.group)
    }
    this.rig.dispose()
  }
}
