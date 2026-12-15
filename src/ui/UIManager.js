import { animate } from 'animejs'
import { ROOM_CONFIGS, BRAIN_CONFIG, INITIAL_ACTIVITIES } from './officeConfig.js'

const ROOM_ICONS = {
  Orchestrator: '⚙',
  Research: '⌕',
  Writing: '✎',
  Social: '▶',
  Filesystem: '▤',
  Creative: '◈',
  Brain: '◎',
}

/**
 * Manages the English HUD overlay: loading screen, 3D-projected room badges,
 * live activity feed, agent inspector, interactive minimap, and prompt dispatch.
 */
export default class UIManager {
  constructor(experience) {
    this.experience = experience
    this.world = experience.world
    this.camera = experience.camera
    this.resources = experience.resources
    this.sizes = experience.sizes

    this.labelElements = new Map()
    this.minimapDots = new Map()
    this._agentStates = new Map()
    this.taskCount = 12
    this._selectedId = null
    this._lastZoomText = ''

    this._cacheDOM()
    this._buildFloatingLabels()
    this._buildMinimap()
    this._seedInitialFeed()
    this._bindControls()
    this._bindExperienceEvents()
  }

  _cacheDOM() {
    this.elLoadingScreen = document.getElementById('loading-screen')
    this.elLoadingFill = document.getElementById('loading-bar-fill')
    this.elLoadingStatus = document.getElementById('loading-status')
    this.elFloatingLabels = document.getElementById('floating-labels')
    this.elActivityFeed = document.getElementById('activity-feed')
    this.elInspector = document.getElementById('agent-inspector')
    this.elInspectorDot = document.getElementById('inspector-dot')
    this.elInspectorName = document.getElementById('inspector-name')
    this.elInspectorRole = document.getElementById('inspector-role')
    this.elInspectorDesc = document.getElementById('inspector-desc')
    this.elInspectorRoute = document.getElementById('inspector-route')
    this.elInspectorState = document.getElementById('inspector-state')
    this.elTasksCount = document.getElementById('tasks-count')
    this.elPromptForm = document.getElementById('agent-prompt-form')
    this.elPromptInput = document.getElementById('agent-prompt-input')
    this.elBtnRunDemo = document.getElementById('btn-run-demo')
    this.elBtnSimulateAgent = document.getElementById('btn-simulate-agent')
    this.elBtnResetCamera = document.getElementById('btn-reset-camera')
    this.elBtnCloseInspector = document.getElementById('btn-close-inspector')
    this.elMinimapCanvas = document.getElementById('minimap-canvas')
    this.elZoomPercent = document.getElementById('zoom-percent')
    this.elBtnModeToggle = document.getElementById('btn-mode-toggle')
    this.elBtnZoomIn = document.getElementById('btn-zoom-in')
    this.elBtnZoomOut = document.getElementById('btn-zoom-out')
    this.elBtnViewReset = document.getElementById('btn-view-reset')
  }

  _buildFloatingLabels() {
    const allNodes = [...ROOM_CONFIGS, BRAIN_CONFIG]

    for (const cfg of allNodes) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = cfg.id === 'Brain' ? 'room-badge brain-badge' : 'room-badge'
      btn.style.setProperty('--accent', cfg.color)
      btn.dataset.roomId = cfg.id

      if (cfg.id === 'Brain') {
        btn.innerHTML = `
          <span class="badge-title">${cfg.name}</span>
          <span class="badge-sub">${cfg.role}</span>
        `
      } else {
        btn.innerHTML = `
          <span class="badge-icon">${ROOM_ICONS[cfg.id] || '●'}</span>
          <span class="badge-text">
            <span class="badge-title">${cfg.name}</span>
            <span class="badge-sub">${cfg.role} &bull; ${cfg.status}</span>
          </span>
        `
      }

      btn.addEventListener('mouseenter', () => {
        if (cfg.id === 'Brain' && this.world.brainHub) {
          this.world.brainHub.setHovered(true)
        } else {
          const room = this.world.rooms.get(cfg.id)
          if (room) room.setHovered(true)
        }
      })
      btn.addEventListener('mouseleave', () => {
        if (cfg.id === 'Brain' && this.world.brainHub) {
          this.world.brainHub.setHovered(false)
        } else {
          const room = this.world.rooms.get(cfg.id)
          if (room) room.setHovered(false)
        }
      })
      btn.addEventListener('click', () => {
        this.world.selectRoom(cfg.id)
      })

      this.elFloatingLabels.appendChild(btn)
      this.labelElements.set(cfg.id, btn)
    }
  }

  _buildMinimap() {
    const allNodes = [...ROOM_CONFIGS, BRAIN_CONFIG]

    for (const cfg of allNodes) {
      const dot = document.createElement('button')
      dot.type = 'button'
      dot.className = cfg.id === 'Brain' ? 'minimap-dot brain-dot' : 'minimap-dot'
      dot.style.left = `${cfg.minimapPos.x}%`
      dot.style.top = `${cfg.minimapPos.y}%`
      dot.style.setProperty('--dot-color', cfg.color)
      dot.title = `${cfg.name} — ${cfg.role}`
      dot.addEventListener('click', () => this.world.selectRoom(cfg.id))

      this.elMinimapCanvas.appendChild(dot)
      this.minimapDots.set(cfg.id, dot)
    }
  }

  _seedInitialFeed() {
    for (const item of [...INITIAL_ACTIVITIES].reverse()) {
      this.pushActivity(item, false)
    }
  }

  _bindControls() {
    this.elPromptForm.addEventListener('submit', (event) => {
      event.preventDefault()
      const query = this.elPromptInput.value.trim()
      if (this.world.dataFlow) {
        this.taskCount += 1
        this.elTasksCount.textContent = String(this.taskCount)
        this.world.dataFlow.runWorkflow(query || 'Multi-Agent Project Sync')
      }
      this.elPromptInput.value = ''
      this.elPromptInput.blur()
    })

    this.elBtnRunDemo.addEventListener('click', () => {
      if (this.world.dataFlow) {
        this.taskCount += 1
        this.elTasksCount.textContent = String(this.taskCount)
        this.world.dataFlow.runWorkflow('Campaign Project Launch')
      }
    })

    this.elBtnSimulateAgent.addEventListener('click', () => {
      if (!this.world.dataFlow || !this._selectedId) return
      if (this._selectedId === 'Brain') {
        this.world.dataFlow.runWorkflow('Shared Memory Context Sync')
      } else {
        this.world.dataFlow.dispatchSingleAgent(this._selectedId)
      }
    })

    this.elBtnResetCamera.addEventListener('click', () => this.world.selectRoom(null))
    this.elBtnCloseInspector.addEventListener('click', () => this.world.selectRoom(null))

    this.elBtnModeToggle.addEventListener('click', () => {
      const mode = this.camera.toggleControlMode()
      this._updateModeButton(mode)
    })

    this.elBtnZoomIn.addEventListener('click', () => this.camera.zoomBy(0.8))
    this.elBtnZoomOut.addEventListener('click', () => this.camera.zoomBy(1.25))
    this.elBtnViewReset.addEventListener('click', () => this.world.selectRoom(null))

    document.querySelectorAll('.nav-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('active'))
        tabBtn.classList.add('active')
        const target = tabBtn.dataset.tab
        if (target === 'memory') {
          this.world.selectRoom('Brain')
        } else if (target === 'office') {
          this.world.selectRoom(null)
        } else if (target === 'tasks' && this.world.dataFlow) {
          this.world.dataFlow.runWorkflow('Active Tasks Dispatch')
        } else if (target === 'calendar') {
          this.world.selectRoom('Social')
        }
      })
    })
  }

  _bindExperienceEvents() {
    this.resources.on('progress', (ratio) => {
      const pct = Math.round(ratio * 100)
      this.elLoadingFill.style.width = `${pct}%`
      this.elLoadingStatus.textContent = `Loading 3D Office Model... ${pct}%`
    })

    this.world.on('ready', () => {
      this.elLoadingFill.style.width = '100%'
      this.elLoadingStatus.textContent = 'Workspace Ready'
      animate(this.elLoadingScreen, {
        opacity: [1, 0],
        duration: 550,
        ease: 'outQuad',
        onComplete: () => {
          this.elLoadingScreen.style.display = 'none'
        },
      })
    })

    this.world.on('hover', (roomId) => {
      for (const [id, el] of this.labelElements) {
        el.classList.toggle('is-hovered', id === roomId)
      }
      for (const [id, dot] of this.minimapDots) {
        dot.classList.toggle('is-hovered', id === roomId)
      }
    })

    this.world.on('select', (roomId) => {
      this._selectedId = roomId
      for (const [id, el] of this.labelElements) {
        el.classList.toggle('is-selected', id === roomId)
      }
      for (const [id, dot] of this.minimapDots) {
        dot.classList.toggle('is-selected', id === roomId)
      }
      this._updateInspector(roomId)
    })

    this.world.on('activity', (item) => this.pushActivity(item, true))
    this.world.on('agentState', ({ roomId, state }) => this._onAgentState(roomId, state))

    this.camera.on('modeChange', (mode) => this._updateModeButton(mode))

    this.experience.on('tick', () => this._syncProjectionAndHUD())
  }

  _updateModeButton(mode) {
    this.elBtnModeToggle.textContent = mode === 'pan' ? 'Pan' : 'Orbit'
    this.elBtnModeToggle.classList.toggle('is-pan', mode === 'pan')
  }

  _updateInspector(roomId) {
    if (!roomId) {
      this.elInspector.classList.add('hidden')
      return
    }

    const cfg = roomId === 'Brain'
      ? BRAIN_CONFIG
      : ROOM_CONFIGS.find((r) => r.id === roomId)
    if (!cfg) return

    this.elInspectorDot.style.background = cfg.color
    this.elInspectorDot.style.boxShadow = `0 0 12px ${cfg.color}`
    this.elInspectorName.textContent = cfg.name
    this.elInspectorRole.textContent = cfg.role
    this.elInspectorDesc.textContent = cfg.description
    this.elInspectorRoute.textContent = cfg.route
    const isWorking = this._agentStates.get(cfg.id) === 'working'
    this.elInspectorState.textContent = cfg.avatar
      ? isWorking
        ? cfg.avatar.workingAction
        : cfg.avatar.idleAction
      : cfg.status
    this.elBtnSimulateAgent.textContent =
      cfg.id === 'Brain' ? 'Run Full Workflow' : `Dispatch ${cfg.name}`

    this.elInspector.classList.remove('hidden')
    animate(this.elInspector, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 280,
      ease: 'outExpo',
    })
  }

  _onAgentState(roomId, state) {
    this._agentStates.set(roomId, state)
    const isWorking = state === 'working'
    const cfg = ROOM_CONFIGS.find((r) => r.id === roomId)

    const label = this.labelElements.get(roomId)
    if (label) {
      label.classList.toggle('is-working', isWorking)
      const sub = label.querySelector('.badge-sub')
      if (sub && cfg) {
        sub.textContent = isWorking && cfg.avatar
          ? `${cfg.avatar.workingAction} • Active`
          : `${cfg.role} • ${cfg.status}`
      }
    }

    const dot = this.minimapDots.get(roomId)
    if (dot) {
      dot.classList.toggle('is-working', isWorking)
    }

    if (this._selectedId === roomId && cfg && cfg.avatar) {
      this.elInspectorState.textContent = isWorking ? cfg.avatar.workingAction : cfg.avatar.idleAction
    }
  }

  pushActivity({ agentId, title, message, color = '#00f0ff', time = 'now' }, animateEntry = true) {
    const card = document.createElement('div')
    card.className = 'activity-card glass-panel'
    card.style.setProperty('--card-accent', color)
    card.innerHTML = `
      <span class="activity-icon">${ROOM_ICONS[agentId] || '●'}</span>
      <div class="activity-body">
        <div class="activity-head">
          <span class="activity-title">${title}</span>
          <span class="activity-time">${time}</span>
        </div>
        <p class="activity-msg">${message}</p>
      </div>
    `

    this.elActivityFeed.prepend(card)
    while (this.elActivityFeed.children.length > 4) {
      this.elActivityFeed.lastElementChild.remove()
    }

    if (animateEntry) {
      animate(card, {
        opacity: [0, 1],
        translateX: [22, 0],
        duration: 360,
        ease: 'outExpo',
      })
    }
  }

  _syncProjectionAndHUD() {
    const cam = this.camera.instance
    const w = this.sizes.width
    const h = this.sizes.height

    for (const [id, room] of this.world.rooms) {
      const el = this.labelElements.get(id)
      if (!el) continue
      const pos = room.getScreenAnchor(cam, w, h)
      el.style.opacity = pos.visible ? '' : '0'
      el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }

    if (this.world.brainHub) {
      const brainEl = this.labelElements.get('Brain')
      if (brainEl) {
        const pos = this.world.brainHub.getScreenAnchor(cam, w, h)
        brainEl.style.opacity = pos.visible ? '' : '0'
        brainEl.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -100%)`
      }
    }

    const zoomText = `${this.camera.getZoomPercent()}%`
    if (zoomText !== this._lastZoomText) {
      this._lastZoomText = zoomText
      this.elZoomPercent.textContent = zoomText
    }
  }
}
