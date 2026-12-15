import * as THREE from 'three'
import { animate } from 'animejs'
import { getAgentMeta } from '../../state/WorkspaceStore.js'

/**
 * Lightweight holographic Orbital Chronosphere floating above THE BRAIN
 * while the 3D Agent Office remains visible underneath on /calendar.
 */
export default class CalendarChronoScene {
  constructor(scene) {
    this.scene = scene
    this.group = new THREE.Group()
    this.group.name = 'Calendar_Chronosphere'
    this.group.position.set(0, 4.1, 0)
    this.group.visible = false
    this.group.scale.setScalar(0.01)
    this.scene.add(this.group)

    this.ringGroup = new THREE.Group()
    this.group.add(this.ringGroup)

    this.beacons = new Map()
    this._beaconGroup = new THREE.Group()
    this.ringGroup.add(this._beaconGroup)

    this._activeTween = null
    this._rotTween = null
    this._hoveredId = null
    this._tmpScale = new THREE.Vector3()
    this._beaconGeo = new THREE.OctahedronGeometry(0.24, 0)
    this._haloGeo = new THREE.RingGeometry(0.32, 0.42, 20)
    this._haloGeo.rotateX(-Math.PI / 2)

    this._buildRings()
  }

  _buildRings() {
    const ringSpecs = [
      { radius: 3.1, tube: 0.028, color: '#00f0ff', opacity: 0.45 },
      { radius: 5.0, tube: 0.024, color: '#38bdf8', opacity: 0.36 },
      { radius: 6.9, tube: 0.022, color: '#818cf8', opacity: 0.28 },
    ]
    this._ringMats = []
    this._ringMeshes = ringSpecs.map((spec) => {
      const geo = new THREE.TorusGeometry(spec.radius, spec.tube, 10, 96)
      geo.rotateX(Math.PI / 2)
      const mat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: spec.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      this._ringMats.push(mat)
      const mesh = new THREE.Mesh(geo, mat)
      this.ringGroup.add(mesh)
      return mesh
    })

    // Subtle radial scan ring that expands when changing dates
    const scanGeo = new THREE.RingGeometry(1.0, 1.16, 48)
    scanGeo.rotateX(-Math.PI / 2)
    this._scanMat = new THREE.MeshBasicMaterial({
      color: '#00f0ff',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    this._scanMesh = new THREE.Mesh(scanGeo, this._scanMat)
    this.group.add(this._scanMesh)
  }

  syncEvents(events) {
    // Clear existing beacons cleanly
    for (const entry of this.beacons.values()) {
      this._beaconGroup.remove(entry.root)
      entry.mat.dispose()
      entry.haloMat.dispose()
    }
    this.beacons.clear()

    for (const ev of events) {
      const meta = getAgentMeta(ev.agentId)
      const day = Number(ev.date.split('-')[2]) || 1
      const hour = Number(ev.time.split(':')[0]) || 10
      const angle = ((day - 1) / 31) * Math.PI * 2 + (hour - 12) * 0.04
      const ringRadius = ev.status === 'completed' ? 3.1 : ev.status === 'auto-queued' ? 5.0 : 6.9

      const root = new THREE.Group()
      root.position.set(Math.cos(angle) * ringRadius, 0.22, Math.sin(angle) * ringRadius)

      const mat = new THREE.MeshBasicMaterial({
        color: meta.color,
        transparent: true,
        opacity: 0.92,
      })
      const mesh = new THREE.Mesh(this._beaconGeo, mat)

      const haloMat = new THREE.MeshBasicMaterial({
        color: meta.color,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      const halo = new THREE.Mesh(this._haloGeo, haloMat)
      halo.position.y = -0.18

      root.add(mesh, halo)
      this._beaconGroup.add(root)
      this.beacons.set(ev.id, {
        root,
        mesh,
        mat,
        halo,
        haloMat,
        baseY: 0.22,
        angle,
        phase: day * 0.6 + hour * 0.2,
      })
    }
  }

  enter() {
    if (this._activeTween) this._activeTween.pause()
    this.group.visible = true
    const state = { s: this.group.scale.x }
    this._activeTween = animate(state, {
      s: 1,
      duration: 720,
      ease: 'outExpo',
      onUpdate: () => this.group.scale.setScalar(state.s),
    })
  }

  exit() {
    if (!this.group.visible) return
    if (this._activeTween) this._activeTween.pause()
    const state = { s: this.group.scale.x }
    this._activeTween = animate(state, {
      s: 0.01,
      duration: 420,
      ease: 'outQuad',
      onUpdate: () => this.group.scale.setScalar(state.s),
      onComplete: () => {
        this.group.visible = false
      },
    })
  }

  focusDate(dateStr) {
    const day = Number((dateStr || '').split('-')[2]) || 15
    const targetRot = -((day - 1) / 31) * Math.PI * 2 + Math.PI * 0.35
    if (this._rotTween) this._rotTween.pause()
    const state = { y: this.ringGroup.rotation.y }
    this._rotTween = animate(state, {
      y: targetRot,
      duration: 780,
      ease: 'outExpo',
      onUpdate: () => {
        this.ringGroup.rotation.y = state.y
      },
    })
    this._triggerScanWave()
  }

  _triggerScanWave() {
    const state = { s: 1.0, op: 0.55 }
    animate(state, {
      s: 7.4,
      op: 0,
      duration: 680,
      ease: 'outExpo',
      onUpdate: () => {
        this._scanMesh.scale.setScalar(state.s)
        this._scanMat.opacity = state.op
      },
    })
  }

  highlightEvent(eventId) {
    this._hoveredId = eventId
  }

  triggerBeaconPulse(eventId) {
    const entry = this.beacons.get(eventId)
    if (!entry) return
    const state = { s: 2.1 }
    animate(state, {
      s: 1.0,
      duration: 580,
      ease: 'outExpo',
      onUpdate: () => entry.mesh.scale.setScalar(state.s),
    })
    this._triggerScanWave()
  }

  update(delta, elapsed) {
    if (!this.group.visible) return
    this.ringGroup.rotation.y += delta * 0.045
    for (const [id, entry] of this.beacons) {
      const isHot = id === this._hoveredId
      entry.mesh.rotation.y += delta * (isHot ? 3.2 : 1.1)
      entry.root.position.y = entry.baseY + Math.sin(elapsed * 2.2 + entry.phase) * 0.14
      const targetScale = isHot ? 1.65 : 1.0
      this._tmpScale.setScalar(targetScale)
      entry.mesh.scale.lerp(this._tmpScale, 0.14)
      entry.haloMat.opacity = isHot ? 0.85 : 0.32
    }
  }

  destroy() {
    if (this._activeTween) this._activeTween.pause()
    if (this._rotTween) this._rotTween.pause()
    for (const entry of this.beacons.values()) {
      entry.mat.dispose()
      entry.haloMat.dispose()
    }
    this._beaconGeo.dispose()
    this._haloGeo.dispose()
    this._scanMesh.geometry.dispose()
    this._scanMat.dispose()
    for (const mesh of this._ringMeshes) mesh.geometry.dispose()
    for (const mat of this._ringMats) mat.dispose()
    this.scene.remove(this.group)
  }
}
