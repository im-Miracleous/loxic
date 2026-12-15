import * as THREE from 'three'

let EFFECT_GEO = null

function getEffectGeo() {
  if (EFFECT_GEO) return EFFECT_GEO
  EFFECT_GEO = {
    ring: new THREE.TorusGeometry(0.16, 0.016, 6, 16),
    bulb: new THREE.OctahedronGeometry(0.11, 0),
    pip: new THREE.BoxGeometry(0.045, 0.045, 0.045),
    textBar: new THREE.BoxGeometry(0.22, 0.028, 0.02),
    heartOrb: new THREE.OctahedronGeometry(0.058, 0),
    playTri: new THREE.ConeGeometry(0.06, 0.1, 3),
    tallyDot: new THREE.SphereGeometry(0.042, 8, 8),
    scanCone: new THREE.ConeGeometry(0.22, 0.48, 8, 1, true),
    fileCard: new THREE.BoxGeometry(0.11, 0.14, 0.014),
    sparkle: new THREE.OctahedronGeometry(0.055, 0),
    swatch: new THREE.BoxGeometry(0.08, 0.08, 0.014),
  }
  return EFFECT_GEO
}

/**
 * Lightweight pooled 3D reaction effects mounted on each room's Hero Chibi.
 * Visible primarily during active workflow processing (intensity 0 -> 1)
 * with zero per-frame geometry allocation.
 */
export default class AvatarEffects {
  constructor(roleId, accentColor) {
    this.roleId = roleId
    this.group = new THREE.Group()
    this.group.name = `AvatarEffects_${roleId}`

    this._materials = []
    this._items = []
    this._extra = {}
    this._time = Math.random() * 10

    const geo = getEffectGeo()
    const baseColor = new THREE.Color(accentColor)

    const makeGlowMat = (color, opacity = 0.9) => {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
      this._materials.push(mat)
      return mat
    }

    if (roleId === 'Orchestrator') {
      // Expanding orange comm-signal rings rising beside the phone
      for (let i = 0; i < 3; i++) {
        const mat = makeGlowMat(baseColor, 0)
        const mesh = new THREE.Mesh(geo.ring, mat)
        mesh.rotation.x = Math.PI / 2
        this.group.add(mesh)
        this._items.push({ mesh, mat, phase: i / 3 })
      }
    } else if (roleId === 'Research') {
      // Floating Eureka insight beacon + 4 orbiting cyan data cubes
      const bulbMat = makeGlowMat('#7dd3fc', 0)
      const bulb = new THREE.Mesh(geo.bulb, bulbMat)
      bulb.position.set(0, 1.32, 0)
      this.group.add(bulb)
      this._extra.bulb = { mesh: bulb, mat: bulbMat }

      for (let i = 0; i < 4; i++) {
        const mat = makeGlowMat(baseColor, 0)
        const mesh = new THREE.Mesh(geo.pip, mat)
        this.group.add(mesh)
        this._items.push({ mesh, mat, phase: (i / 4) * Math.PI * 2 })
      }
    } else if (roleId === 'Writing') {
      // Rising golden glowing script/document bars floating above the desk/monitor
      for (let i = 0; i < 5; i++) {
        const mat = makeGlowMat(i % 2 === 0 ? baseColor : '#fff3b0', 0)
        const mesh = new THREE.Mesh(geo.textBar, mat)
        this.group.add(mesh)
        this._items.push({
          mesh,
          mat,
          phase: i / 5,
          xOff: (i % 3 - 1) * 0.14,
          zOff: 0.36 + (i % 2) * 0.12,
        })
      }
    } else if (roleId === 'Social') {
      // Red ON-AIR tally pulse dot + rising pink hearts & play triangles
      const tallyMat = makeGlowMat('#ff2d55', 0)
      const tally = new THREE.Mesh(geo.tallyDot, tallyMat)
      tally.position.set(0.28, 1.52, 0.15)
      this.group.add(tally)
      this._extra.tally = { mesh: tally, mat: tallyMat }

      for (let i = 0; i < 6; i++) {
        const isPlay = i % 2 === 0
        const mat = makeGlowMat(isPlay ? baseColor : '#ff85c0', 0)
        const mesh = new THREE.Mesh(isPlay ? geo.playTri : geo.heartOrb, mat)
        if (isPlay) mesh.rotation.z = -Math.PI / 2
        this.group.add(mesh)
        this._items.push({
          mesh,
          mat,
          phase: i / 6,
          angle: (i / 6) * Math.PI * 2,
        })
      }
    } else if (roleId === 'Filesystem') {
      // Translucent mint laser scan cone + rising tidy file-card tokens
      const coneMat = makeGlowMat(baseColor, 0)
      const cone = new THREE.Mesh(geo.scanCone, coneMat)
      cone.position.set(-0.04, 0.72, 0.42)
      cone.rotation.x = Math.PI * 0.38
      this.group.add(cone)
      this._extra.scanCone = { mesh: cone, mat: coneMat }

      for (let i = 0; i < 4; i++) {
        const mat = makeGlowMat(i % 2 === 0 ? baseColor : '#a7f3d0', 0)
        const mesh = new THREE.Mesh(geo.fileCard, mat)
        this.group.add(mesh)
        this._items.push({
          mesh,
          mat,
          phase: i / 4,
          xOff: (i - 1.5) * 0.13,
        })
      }
    } else if (roleId === 'Creative') {
      // Spiraling colorful sparkles & geometric paint swatches
      const colors = ['#b666ff', '#fb4fa0', '#00d8ff', '#ffc947', '#00f0aa', '#d8b4fe']
      for (let i = 0; i < 6; i++) {
        const mat = makeGlowMat(colors[i % colors.length], 0)
        const mesh = new THREE.Mesh(i % 2 === 0 ? geo.sparkle : geo.swatch, mat)
        this.group.add(mesh)
        this._items.push({
          mesh,
          mat,
          phase: i / 6,
          angle: (i / 6) * Math.PI * 2,
        })
      }
    }

    // Ensure additive effects never cast or receive shadows
    this.group.traverse((child) => {
      child.castShadow = false
      child.receiveShadow = false
    })
  }

  /**
   * @param {number} delta
   * @param {number} intensity 0..1 active workflow weight
   */
  update(delta, intensity) {
    this._time += delta
    const active = intensity > 0.02

    // Filesystem keeps a subtle ambient scan beam even when idle
    if (this.roleId === 'Filesystem' && this._extra.scanCone) {
      const cone = this._extra.scanCone
      const sweep = Math.sin(this._time * (1.8 + intensity * 4.5))
      cone.mesh.rotation.z = sweep * 0.42
      cone.mat.opacity = 0.12 + intensity * 0.36
    }

    this.group.visible = active || this.roleId === 'Filesystem'
    if (!active && this.roleId !== 'Filesystem') return

    if (this.roleId === 'Orchestrator') {
      for (const item of this._items) {
        const p = (this._time * 0.85 + item.phase) % 1
        const env = Math.sin(p * Math.PI)
        item.mesh.position.set(-0.24, 0.85 + p * 0.65, 0.06)
        item.mesh.scale.setScalar(0.55 + p * 1.35)
        item.mat.opacity = env * intensity * 0.85
      }
    } else if (this.roleId === 'Research') {
      if (this._extra.bulb) {
        const b = this._extra.bulb
        const pulse = 0.9 + Math.sin(this._time * 7.0) * 0.18
        b.mesh.position.y = 1.24 + Math.sin(this._time * 4.0) * 0.06
        b.mesh.rotation.y += delta * 2.8
        b.mesh.scale.setScalar(intensity * pulse)
        b.mat.opacity = intensity * 0.95
      }
      for (const item of this._items) {
        const ang = this._time * 2.6 + item.phase
        item.mesh.position.set(
          Math.cos(ang) * 0.34,
          1.18 + Math.sin(ang * 2) * 0.08,
          Math.sin(ang) * 0.34
        )
        item.mesh.rotation.x += delta * 2.2
        item.mesh.rotation.y += delta * 1.8
        item.mesh.scale.setScalar(0.55 + intensity * 0.6)
        item.mat.opacity = intensity * 0.85
      }
    } else if (this.roleId === 'Writing') {
      for (const item of this._items) {
        const p = (this._time * 1.15 + item.phase) % 1
        const env = Math.sin(p * Math.PI)
        item.mesh.position.set(item.xOff, 0.58 + p * 0.72, item.zOff)
        item.mesh.scale.set(0.6 + env * 0.65, 1, 1)
        item.mat.opacity = env * intensity * 0.9
      }
    } else if (this.roleId === 'Social') {
      if (this._extra.tally) {
        const blink = Math.sin(this._time * 8.5) > -0.2 ? 1.0 : 0.25
        this._extra.tally.mat.opacity = intensity * blink * 0.95
        this._extra.tally.mesh.scale.setScalar(0.8 + blink * 0.35)
      }
      for (const item of this._items) {
        const p = (this._time * 0.9 + item.phase) % 1
        const env = Math.sin(p * Math.PI)
        const rad = 0.22 + p * 0.22
        const ang = item.angle + this._time * 1.4
        item.mesh.position.set(Math.cos(ang) * rad, 1.05 + p * 0.72, Math.sin(ang) * rad)
        item.mesh.rotation.y += delta * 3.0
        item.mesh.scale.setScalar(0.6 + env * 0.65)
        item.mat.opacity = env * intensity * 0.9
      }
    } else if (this.roleId === 'Filesystem') {
      for (const item of this._items) {
        const p = (this._time * 1.05 + item.phase) % 1
        const env = Math.sin(p * Math.PI)
        item.mesh.position.set(item.xOff, 0.72 + p * 0.75, 0.35 - p * 0.22)
        item.mesh.rotation.y = p * Math.PI * 1.5
        item.mesh.scale.setScalar(0.55 + env * 0.55)
        item.mat.opacity = env * intensity * 0.9
      }
    } else if (this.roleId === 'Creative') {
      for (const item of this._items) {
        const p = (this._time * 0.85 + item.phase) % 1
        const env = Math.sin(p * Math.PI)
        const ang = item.angle + this._time * 2.2
        const rad = 0.2 + p * 0.28
        item.mesh.position.set(Math.cos(ang) * rad, 0.9 + p * 0.75, 0.18 + Math.sin(ang) * rad)
        item.mesh.rotation.x += delta * 2.5
        item.mesh.rotation.y += delta * 2.2
        item.mesh.scale.setScalar(0.55 + env * 0.75)
        item.mat.opacity = env * intensity * 0.92
      }
    }
  }

  dispose() {
    for (const mat of this._materials) {
      mat.dispose()
    }
  }
}
