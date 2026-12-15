import * as THREE from 'three'
import { animate, stagger } from 'animejs'
import EventEmitter from '../Utils/EventEmitter.js'
import { ROOM_CONFIGS } from '../../ui/officeConfig.js'
import { getAgentMeta } from '../../state/WorkspaceStore.js'

const AGENT_INDEX = new Map(ROOM_CONFIGS.map((r, i) => [r.id, i]))
const BRAIN_CENTER = new THREE.Vector3(0, 2.05, 0)

/**
 * Interactive 3D Neural Knowledge Graph blooming around THE BRAIN on /memory.
 * Supports 3 morphing topologies (cluster / rings / helix), raycast selection,
 * hover screen-projection tooltips, and live 3D semantic search spotlighting.
 */
export default class MemoryGraphScene extends EventEmitter {
  constructor(experience) {
    super()
    this.experience = experience
    this.scene = experience.scene
    this.camera = experience.camera
    this.canvas = experience.canvas

    this.group = new THREE.Group()
    this.group.name = 'Memory_Knowledge_Graph'
    this.group.visible = false
    this.scene.add(this.group)

    this.active = false
    this.layout = 'cluster'
    this.nodes = new Map()
    this.nodeMeshes = []
    this.hoveredId = null
    this.selectedId = null
    this._matchedSet = null
    this._edgePairs = []
    this._morphTween = null

    this._nodeGeo = new THREE.IcosahedronGeometry(0.24, 1)
    this._haloGeo = new THREE.RingGeometry(0.32, 0.4, 24)
    this._raycaster = new THREE.Raycaster()
    this._pointer = new THREE.Vector2(-10, -10)
    this._downPos = { x: 0, y: 0 }
    this._tmpVec = new THREE.Vector3()
    this._scaleVec = new THREE.Vector3()

    this._edgesLine = null
    this._bindPointer()
  }

  _bindPointer() {
    this._onMove = (e) => {
      if (!this.active) return
      const rect = this.canvas.getBoundingClientRect()
      this._pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      this._pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      this._updateHover()
    }
    this._onDown = (e) => {
      if (!this.active) return
      this._downPos.x = e.clientX
      this._downPos.y = e.clientY
    }
    this._onUp = (e) => {
      if (!this.active) return
      if (Math.hypot(e.clientX - this._downPos.x, e.clientY - this._downPos.y) > 6) return
      const hitId = this._raycastNode()
      if (hitId) {
        this.selectNode(hitId, true)
      }
    }
    this.canvas.addEventListener('pointermove', this._onMove)
    this.canvas.addEventListener('pointerdown', this._onDown)
    this.canvas.addEventListener('pointerup', this._onUp)
  }

  _raycastNode() {
    if (!this.nodeMeshes.length) return null
    this._raycaster.setFromCamera(this._pointer, this.camera.instance)
    const hits = this._raycaster.intersectObjects(this.nodeMeshes, false)
    return hits.length ? hits[0].object.userData.memoryId : null
  }

  _updateHover() {
    const hitId = this._raycastNode()
    if (hitId === this.hoveredId) return
    this.hoveredId = hitId
    this.canvas.style.cursor = hitId ? 'pointer' : 'default'
    this.trigger('hover', hitId)
  }

  _computeCoords(memories, layout) {
    const coords = new Map()
    const total = Math.max(memories.length, 1)

    memories.forEach((mem, idx) => {
      const aIdx = AGENT_INDEX.get(mem.agentId) ?? 0
      const sector = (aIdx / ROOM_CONFIGS.length) * Math.PI * 2
      let x = 0
      let y = 2.0
      let z = 0

      if (layout === 'rings') {
        const ringR = 4.6 + (aIdx % 3) * 1.45
        const spread = ((idx % 6) - 2.5) * 0.24
        const angle = sector + spread
        x = Math.cos(angle) * ringR
        y = 1.4 + (aIdx % 2) * 1.6 + Math.sin(idx * 1.7) * 0.45
        z = Math.sin(angle) * ringR
      } else if (layout === 'helix') {
        const t = idx / total
        const angle = t * Math.PI * 5.2
        const r = 4.2 + (aIdx % 2) * 1.3
        x = Math.cos(angle) * r
        y = 0.2 + t * 5.4
        z = Math.sin(angle) * r
      } else {
        // Semantic agent cluster around THE BRAIN
        const clusterR = 5.4 + (idx % 3) * 0.95
        const jitterAngle = sector + Math.sin(idx * 2.3) * 0.42
        x = Math.cos(jitterAngle) * clusterR
        y = 1.3 + Math.cos(idx * 1.9) * 1.85 + (mem.pinned ? 0.55 : 0)
        z = Math.sin(jitterAngle) * clusterR
      }
      coords.set(mem.id, new THREE.Vector3(x, y, z))
    })
    return coords
  }

  syncMemories(memories) {
    this._clearGraph()
    const coords = this._computeCoords(memories, this.layout)

    for (const mem of memories) {
      const meta = getAgentMeta(mem.agentId)
      const pos = coords.get(mem.id) || new THREE.Vector3(4, 2, 0)

      const root = new THREE.Group()
      root.position.copy(pos)

      const mat = new THREE.MeshBasicMaterial({
        color: meta.color,
        transparent: true,
        opacity: 0.94,
      })
      const mesh = new THREE.Mesh(this._nodeGeo, mat)
      mesh.userData.memoryId = mem.id

      const haloMat = new THREE.MeshBasicMaterial({
        color: meta.color,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      const halo = new THREE.Mesh(this._haloGeo, haloMat)

      root.add(mesh, halo)
      this.group.add(root)
      this.nodeMeshes.push(mesh)
      this.nodes.set(mem.id, {
        memory: mem,
        root,
        mesh,
        mat,
        halo,
        haloMat,
        color: new THREE.Color(meta.color),
        basePos: pos.clone(),
        phase: Math.random() * Math.PI * 2,
      })
    }

    this._buildEdges(memories)
  }

  _buildEdges(memories) {
    this._edgePairs = []
    const seen = new Set()
    for (const mem of memories) {
      // Connect pinned or every 3rd node to THE BRAIN core
      if (mem.pinned || this._edgePairs.length % 3 === 0) {
        this._edgePairs.push({ from: mem.id, to: 'Brain' })
      }
      for (const targetId of mem.links || []) {
        if (!this.nodes.has(targetId)) continue
        const key = [mem.id, targetId].sort().join('|')
        if (seen.has(key)) continue
        seen.add(key)
        this._edgePairs.push({ from: mem.id, to: targetId })
      }
    }

    const vertCount = this._edgePairs.length * 2
    const positions = new Float32Array(vertCount * 3)
    const colors = new Float32Array(vertCount * 3)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

    this._edgesLine = new THREE.LineSegments(geo, mat)
    this.group.add(this._edgesLine)
    this._syncEdgesGeometry()
  }

  _syncEdgesGeometry() {
    if (!this._edgesLine) return
    const posAttr = this._edgesLine.geometry.getAttribute('position')
    const colAttr = this._edgesLine.geometry.getAttribute('color')
    const brainCol = new THREE.Color('#00f0ff')
    const dimCol = new THREE.Color('#1e293b')

    let i = 0
    for (const pair of this._edgePairs) {
      const a = this.nodes.get(pair.from)
      const b = pair.to === 'Brain' ? null : this.nodes.get(pair.to)
      if (!a) continue

      const p1 = a.root.position
      const p2 = b ? b.root.position : BRAIN_CENTER

      const isHot =
        pair.from === this.hoveredId ||
        pair.to === this.hoveredId ||
        pair.from === this.selectedId ||
        pair.to === this.selectedId
      const isMatch =
        !this._matchedSet ||
        (this._matchedSet.has(pair.from) && (pair.to === 'Brain' || this._matchedSet.has(pair.to)))

      const c1 = isHot ? a.color : isMatch ? a.color : dimCol
      const c2 = isHot ? (b ? b.color : brainCol) : isMatch ? (b ? b.color : brainCol) : dimCol
      const boost = isHot ? 1.35 : isMatch ? 0.55 : 0.14

      posAttr.setXYZ(i, p1.x, p1.y, p1.z)
      colAttr.setXYZ(i, c1.r * boost, c1.g * boost, c1.b * boost)
      i++
      posAttr.setXYZ(i, p2.x, p2.y, p2.z)
      colAttr.setXYZ(i, c2.r * boost, c2.g * boost, c2.b * boost)
      i++
    }
    posAttr.needsUpdate = true
    colAttr.needsUpdate = true
  }

  setLayout(nextLayout) {
    if (this.layout === nextLayout) return
    this.layout = nextLayout
    const memories = [...this.nodes.values()].map((n) => n.memory)
    const nextCoords = this._computeCoords(memories, nextLayout)

    if (this._morphTween) this._morphTween.pause()
    const targets = []
    for (const [id, entry] of this.nodes) {
      const dest = nextCoords.get(id)
      if (!dest) continue
      targets.push({
        entry,
        x: entry.basePos.x,
        y: entry.basePos.y,
        z: entry.basePos.z,
        tx: dest.x,
        ty: dest.y,
        tz: dest.z,
      })
    }

    this._morphTween = animate(targets, {
      x: (t) => t.tx,
      y: (t) => t.ty,
      z: (t) => t.tz,
      duration: 860,
      delay: stagger(14, { from: 'center' }),
      ease: 'outExpo',
      onUpdate: () => {
        for (const t of targets) {
          t.entry.basePos.set(t.x, t.y, t.z)
          t.entry.root.position.set(t.x, t.y, t.z)
        }
        this._syncEdgesGeometry()
      },
    })
  }

  applySearchHighlights(matchedIds) {
    this._matchedSet = matchedIds ? new Set(matchedIds) : null
    if (this.experience.world.brainHub && matchedIds && matchedIds.length) {
      this.experience.world.brainHub.triggerPulse()
    }
    this._syncEdgesGeometry()
  }

  selectNode(memoryId, focusCamera = true) {
    this.selectedId = memoryId
    const entry = memoryId ? this.nodes.get(memoryId) : null
    if (entry && focusCamera) {
      const offset = entry.root.position.clone().sub(BRAIN_CENTER).normalize().multiplyScalar(5.8)
      offset.y += 1.6
      this.camera.focusOn(entry.root.position, offset, 760)
      if (this.experience.world.brainHub) this.experience.world.brainHub.triggerPulse()
    }
    this._syncEdgesGeometry()
    this.trigger('select', memoryId)
  }

  spawnIngestEffect(memoryId) {
    const entry = this.nodes.get(memoryId)
    if (!entry) return
    const dest = entry.basePos.clone()
    const state = { t: 0 }
    entry.root.position.copy(BRAIN_CENTER)
    entry.root.scale.setScalar(0.01)
    if (this.experience.world.brainHub) this.experience.world.brainHub.triggerPulse()

    animate(state, {
      t: 1,
      duration: 820,
      ease: 'outExpo',
      onUpdate: () => {
        entry.root.position.lerpVectors(BRAIN_CENTER, dest, state.t)
        entry.root.scale.setScalar(0.1 + state.t * 0.9)
        this._syncEdgesGeometry()
      },
    })
  }

  getHoveredScreenPos() {
    if (!this.hoveredId) return null
    const entry = this.nodes.get(this.hoveredId)
    if (!entry) return null
    this._tmpVec.copy(entry.root.position).project(this.camera.instance)
    return {
      memory: entry.memory,
      x: (this._tmpVec.x * 0.5 + 0.5) * this.experience.sizes.width,
      y: (-this._tmpVec.y * 0.5 + 0.5) * this.experience.sizes.height,
      visible: this._tmpVec.z < 1,
    }
  }

  enter() {
    this.active = true
    this.group.visible = true
    const state = { s: 0.05 }
    this.group.scale.setScalar(0.05)
    animate(state, {
      s: 1,
      duration: 780,
      ease: 'outExpo',
      onUpdate: () => this.group.scale.setScalar(state.s),
    })
  }

  exit() {
    this.active = false
    this.hoveredId = null
    this.canvas.style.cursor = 'default'
    if (!this.group.visible) return
    const state = { s: this.group.scale.x }
    animate(state, {
      s: 0.05,
      duration: 420,
      ease: 'outQuad',
      onUpdate: () => this.group.scale.setScalar(state.s),
      onComplete: () => {
        this.group.visible = false
      },
    })
  }

  update(delta, elapsed) {
    if (!this.group.visible) return
    const camPos = this.camera.instance.position

    for (const [id, entry] of this.nodes) {
      const isSelected = id === this.selectedId
      const isHovered = id === this.hoveredId
      const isMatch = !this._matchedSet || this._matchedSet.has(id)

      entry.root.position.y = entry.basePos.y + Math.sin(elapsed * 1.8 + entry.phase) * 0.09
      entry.mesh.rotation.y += delta * (isSelected || isHovered ? 2.1 : 0.55)
      entry.halo.lookAt(camPos)

      const targetScale = isSelected ? 1.7 : isHovered ? 1.45 : isMatch ? 1.05 : 0.58
      this._scaleVec.setScalar(targetScale)
      entry.mesh.scale.lerp(this._scaleVec, 0.14)
      entry.mat.opacity = isSelected || isHovered ? 1.0 : isMatch ? 0.92 : 0.16
      entry.haloMat.opacity = isSelected ? 0.9 : isHovered ? 0.72 : isMatch ? 0.34 : 0.05
    }
    this._syncEdgesGeometry()
  }

  _clearGraph() {
    for (const entry of this.nodes.values()) {
      this.group.remove(entry.root)
      entry.mat.dispose()
      entry.haloMat.dispose()
    }
    this.nodes.clear()
    this.nodeMeshes = []
    if (this._edgesLine) {
      this.group.remove(this._edgesLine)
      this._edgesLine.geometry.dispose()
      this._edgesLine.material.dispose()
      this._edgesLine = null
    }
  }

  destroy() {
    if (this._morphTween) this._morphTween.pause()
    this.canvas.removeEventListener('pointermove', this._onMove)
    this.canvas.removeEventListener('pointerdown', this._onDown)
    this.canvas.removeEventListener('pointerup', this._onUp)
    this._clearGraph()
    this._nodeGeo.dispose()
    this._haloGeo.dispose()
    this.scene.remove(this.group)
    this.clear()
  }
}
