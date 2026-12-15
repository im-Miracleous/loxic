import { animate, stagger, spring, createDrawable } from 'animejs'
import { ROOM_CONFIGS } from '../officeConfig.js'
import { getAgentMeta } from '../../state/WorkspaceStore.js'

const COLUMNS = [
  { id: 'queued', label: 'Queued', color: '#94a3b8' },
  { id: 'in_progress', label: 'In Progress', color: '#00d8ff' },
  { id: 'review', label: 'Review', color: '#ffc947' },
  { id: 'done', label: 'Done', color: '#00f0aa' },
]

const NEXT_STATUS = {
  queued: 'in_progress',
  in_progress: 'review',
  review: 'done',
}

const ICONS = {
  Orchestrator: '⚙',
  Research: '⌕',
  Writing: '✎',
  Social: '▶',
  Filesystem: '▤',
  Creative: '◈',
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

/**
 * /tasks — Agent Tasks Command Center with Kanban drag-and-drop, List/Pipeline modes,
 * Peek 3D toggle, Anime.js staggered transitions, and live 3D Agent Office coupling.
 */
export default class TasksView {
  constructor(experience, store) {
    this.experience = experience
    this.store = store
    this.container = null
    this.viewMode = 'kanban'
    this.agentFilter = 'all'
    this.selectedTaskId = null
    this.peeking = false
    this._dragTaskId = null
    this._hoveredAgentId = null
    this._kpiCache = { total: 0, active: 0, review: 0, done: 0 }
    this._onStoreUpdate = () => {
      if (this.container) this._renderBody(false)
    }
  }

  mount(container) {
    this.container = container
    this.peeking = false
    this.store.on('tasks', this._onStoreUpdate)

    this.container.innerHTML = `
      <div class="page-shell tasks-page">
        <div class="page-toolbar glass-panel">
          <div class="kpi-strip">
            <div class="kpi-chip"><span class="kpi-label">Total</span><strong class="kpi-val" data-kpi="total">0</strong></div>
            <div class="kpi-chip accent-cyan"><span class="kpi-label">Active</span><strong class="kpi-val" data-kpi="active">0</strong></div>
            <div class="kpi-chip accent-amber"><span class="kpi-label">Review</span><strong class="kpi-val" data-kpi="review">0</strong></div>
            <div class="kpi-chip accent-emerald"><span class="kpi-label">Done</span><strong class="kpi-val" data-kpi="done">0</strong></div>
          </div>

          <div class="filter-pills" id="tasks-agent-filters">
            <button type="button" class="filter-pill active" data-agent="all">All</button>
            ${ROOM_CONFIGS.map(
              (r) =>
                `<button type="button" class="filter-pill" data-agent="${r.id}" style="--pill-color:${r.color}">
                  <span class="pill-dot"></span>${r.name}
                </button>`
            ).join('')}
          </div>

          <div class="toolbar-actions">
            <div class="segmented-ctrl" id="tasks-view-switch">
              <button type="button" class="seg-btn active" data-view="kanban">Kanban</button>
              <button type="button" class="seg-btn" data-view="list">List</button>
              <button type="button" class="seg-btn" data-view="pipeline">Pipeline</button>
            </div>
            <button type="button" id="btn-peek-3d" class="ghost-btn" title="Peek at live 3D Agent Office">Peek</button>
            <button type="button" id="btn-new-task" class="primary-btn">+ New Task</button>
          </div>
        </div>

        <div id="tasks-workspace" class="tasks-workspace"></div>
        <aside id="task-drawer" class="slide-drawer glass-panel hidden"></aside>
      </div>
      <button type="button" id="btn-exit-peek" class="peek-exit-pill glass-panel hidden">Exit Peek</button>
    `

    this._bindStaticEvents()
    this._renderBody(true)

    animate(this.container.querySelector('.page-toolbar'), {
      opacity: [0, 1],
      translateY: [-10, 0],
      duration: 420,
      ease: 'outExpo',
    })
  }

  unmount() {
    this.store.off('tasks', this._onStoreUpdate)
    this._clearRoomHover()
    if (this.peeking) {
      this.peeking = false
      this.experience.sceneMode.setPeekMode(false)
    }
    this.container = null
  }

  _bindStaticEvents() {
    this.container.querySelector('#tasks-agent-filters').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill')
      if (!btn) return
      this.agentFilter = btn.dataset.agent
      this.container.querySelectorAll('#tasks-agent-filters .filter-pill').forEach((b) => {
        b.classList.toggle('active', b === btn)
      })
      this._renderBody(true)
    })

    this.container.querySelector('#tasks-view-switch').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn')
      if (!btn) return
      this.viewMode = btn.dataset.view
      this.container.querySelectorAll('#tasks-view-switch .seg-btn').forEach((b) => {
        b.classList.toggle('active', b === btn)
      })
      this._renderBody(true)
    })

    const togglePeek = () => {
      this.peeking = !this.peeking
      this.container.querySelector('.tasks-page').classList.toggle('is-peeking', this.peeking)
      this.container.querySelector('#btn-exit-peek').classList.toggle('hidden', !this.peeking)
      this.experience.sceneMode.setPeekMode(this.peeking)
    }
    this.container.querySelector('#btn-peek-3d').addEventListener('click', togglePeek)
    this.container.querySelector('#btn-exit-peek').addEventListener('click', togglePeek)
    this.container.querySelector('#btn-new-task').addEventListener('click', () => this._openNewTaskModal())
  }

  _filteredTasks() {
    return this.agentFilter === 'all'
      ? this.store.tasks
      : this.store.tasks.filter((t) => t.agentId === this.agentFilter)
  }

  _renderBody(animateCards = true) {
    this._updateKPIs()
    const host = this.container.querySelector('#tasks-workspace')
    const tasks = this._filteredTasks()

    if (this.viewMode === 'kanban') {
      host.innerHTML = `<div class="kanban-board">${COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id)
        return `
          <section class="kanban-col glass-panel" data-status="${col.id}">
            <header class="col-header">
              <span class="col-dot" style="background:${col.color}"></span>
              <span class="col-title">${col.label}</span>
              <span class="col-count">${colTasks.length}</span>
            </header>
            <div class="col-cards" data-dropzone="${col.id}">
              ${colTasks.map((t) => this._renderTaskCard(t)).join('') || '<div class="empty-slot">Drop task here</div>'}
            </div>
          </section>
        `
      }).join('')}</div>`
    } else if (this.viewMode === 'list') {
      host.innerHTML = `
        <div class="tasks-list glass-panel">
          <div class="list-head">
            <span>Task</span><span>Agent</span><span>Priority</span><span>Progress</span><span>Actions</span>
          </div>
          ${tasks
            .map((t) => {
              const meta = getAgentMeta(t.agentId)
              const next = NEXT_STATUS[t.status]
              return `
                <div class="list-row" data-task-id="${t.id}" data-agent-id="${t.agentId}" style="--accent:${meta.color}">
                  <div class="list-main">
                    <span class="row-dot"></span>
                    <div>
                      <strong>${escapeHtml(t.title)}</strong>
                      <p>${escapeHtml(t.description)}</p>
                    </div>
                  </div>
                  <span class="agent-tag">${ICONS[t.agentId] || '●'} ${meta.name}</span>
                  <span class="prio-badge prio-${t.priority}">${t.priority}</span>
                  <div class="mini-progress"><span style="width:${t.progress}%;background:${meta.color}"></span></div>
                  <div class="row-actions">
                    <button type="button" class="mini-btn" data-action="dispatch" data-id="${t.id}">Dispatch</button>
                    ${next ? `<button type="button" class="mini-btn accent" data-action="advance" data-id="${t.id}">Advance →</button>` : '<span class="done-tag">Verified</span>'}
                  </div>
                </div>
              `
            })
            .join('')}
        </div>
      `
    } else {
      const stages = [
        { title: '1. Command', agents: ['Orchestrator'] },
        { title: '2. Research & Draft', agents: ['Research', 'Writing'] },
        { title: '3. Produce & Publish', agents: ['Creative', 'Social'] },
        { title: '4. Local Archive', agents: ['Filesystem'] },
      ]
      host.innerHTML = `
        <div class="pipeline-grid">
          ${stages
            .map((st) => {
              const stageTasks = tasks.filter((t) => st.agents.includes(t.agentId))
              return `
                <section class="pipeline-stage glass-panel">
                  <header class="col-header">
                    <span class="col-title">${st.title}</span>
                    <span class="col-count">${stageTasks.length}</span>
                  </header>
                  <div class="col-cards">
                    ${stageTasks.map((t) => this._renderTaskCard(t)).join('') || '<div class="empty-slot">No tasks in stage</div>'}
                  </div>
                </section>
              `
            })
            .join('')}
        </div>
      `
    }

    this._bindWorkspaceEvents(host)
    if (this.selectedTaskId) this._renderDrawer()

    const rings = host.querySelectorAll('.ring-fg')
    if (rings.length) {
      animate(createDrawable(rings), {
        draw: (el) => `0 ${(Number(el.dataset.progress) || 0) / 100}`,
        duration: animateCards ? 620 : 220,
        delay: animateCards ? stagger(40) : 0,
        ease: 'outQuad',
      })
    }

    if (animateCards) {
      const items = host.querySelectorAll('.task-card, .list-row')
      if (items.length) {
        animate(items, {
          opacity: [0, 1],
          translateY: [14, 0],
          delay: stagger(32),
          duration: 380,
          ease: 'outExpo',
        })
      }
    }
  }

  _renderTaskCard(task) {
    const meta = getAgentMeta(task.agentId)
    const next = NEXT_STATUS[task.status]
    return `
      <article class="task-card" draggable="true" data-task-id="${task.id}" data-agent-id="${task.agentId}" style="--accent:${meta.color}">
        <div class="task-card-top">
          <span class="agent-tag">${ICONS[task.agentId] || '●'} ${meta.name}</span>
          <span class="prio-badge prio-${task.priority}">${task.priority}</span>
        </div>
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        <p class="task-desc">${escapeHtml(task.description)}</p>
        <div class="task-card-foot">
          <div class="task-progress-group">
            <svg class="task-ring" viewBox="0 0 28 28" aria-hidden="true">
              <circle class="ring-bg" cx="14" cy="14" r="12" />
              <circle class="ring-fg" cx="14" cy="14" r="12" data-progress="${task.progress}" style="stroke:${meta.color}" />
            </svg>
            <span class="task-meta-mono">${task.progress}% · ${escapeHtml(task.eta)}</span>
          </div>
          <div class="card-actions">
            <button type="button" class="mini-btn" data-action="dispatch" data-id="${task.id}">Dispatch</button>
            ${next ? `<button type="button" class="mini-btn accent" data-action="advance" data-id="${task.id}">→</button>` : ''}
          </div>
        </div>
      </article>
    `
  }

  _bindWorkspaceEvents(host) {
    // Click actions & drawer inspect
    host.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]')
      if (actionBtn) {
        e.stopPropagation()
        const { action, id } = actionBtn.dataset
        if (action === 'dispatch') this._dispatchTask(id)
        if (action === 'advance') this._advanceTask(id)
        return
      }
      const card = e.target.closest('[data-task-id]')
      if (card) {
        this.selectedTaskId = card.dataset.taskId
        this._renderDrawer(true)
      }
    })

    // 3D Office room hover coupling
    host.addEventListener('pointerover', (e) => {
      const card = e.target.closest('[data-agent-id]')
      const agentId = card ? card.dataset.agentId : null
      if (agentId !== this._hoveredAgentId) {
        this._clearRoomHover()
        if (agentId) {
          const room = this.experience.world.rooms.get(agentId)
          if (room) room.setHovered(true)
          this._hoveredAgentId = agentId
        }
      }
    })
    host.addEventListener('pointerleave', () => this._clearRoomHover())

    // HTML5 Drag & Drop across Kanban columns
    host.querySelectorAll('.task-card').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        this._dragTaskId = card.dataset.taskId
        card.classList.add('is-dragging')
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', this._dragTaskId)
      })
      card.addEventListener('dragend', () => {
        card.classList.remove('is-dragging')
        this._dragTaskId = null
        host.querySelectorAll('.kanban-col').forEach((c) => c.classList.remove('is-drop-target'))
      })
    })

    host.querySelectorAll('.kanban-col').forEach((col) => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault()
        col.classList.add('is-drop-target')
      })
      col.addEventListener('dragleave', () => col.classList.remove('is-drop-target'))
      col.addEventListener('drop', (e) => {
        e.preventDefault()
        col.classList.remove('is-drop-target')
        const taskId = this._dragTaskId || e.dataTransfer.getData('text/plain')
        const nextStatus = col.dataset.status
        if (taskId && nextStatus) this._moveTaskWithFeedback(taskId, nextStatus)
      })
    })
  }

  _clearRoomHover() {
    if (this._hoveredAgentId) {
      const room = this.experience.world.rooms.get(this._hoveredAgentId)
      if (room) room.setHovered(false)
      this._hoveredAgentId = null
    }
  }

  _moveTaskWithFeedback(taskId, nextStatus) {
    const updated = this.store.moveTask(taskId, nextStatus)
    if (!updated) return
    const { dataFlow, rooms } = this.experience.world
    if (nextStatus === 'in_progress' && dataFlow) {
      dataFlow.dispatchSingleAgent(updated.agentId)
    } else if (nextStatus === 'done') {
      const room = rooms.get(updated.agentId)
      if (room) room.triggerCelebration(1.5)
      if (this.experience.world.brainHub) this.experience.world.brainHub.triggerPulse()
    }
    const cardEl = this.container?.querySelector(`[data-task-id="${taskId}"]`)
    if (cardEl) {
      animate(cardEl, { scale: [0.94, 1], duration: 360, ease: spring({ stiffness: 360, damping: 24 }) })
    }
  }

  _advanceTask(taskId) {
    const task = this.store.tasks.find((t) => t.id === taskId)
    if (!task) return
    const next = NEXT_STATUS[task.status]
    if (next) this._moveTaskWithFeedback(taskId, next)
  }

  _dispatchTask(taskId) {
    const task = this.store.tasks.find((t) => t.id === taskId)
    if (!task) return
    if (task.status === 'queued') {
      this.store.moveTask(taskId, 'in_progress')
    } else {
      this.store.updateTaskProgress(taskId, Math.min(100, task.progress + 18), `Dispatched live run to ${task.agentId}`)
    }
    if (this.experience.world.dataFlow) {
      this.experience.world.dataFlow.dispatchSingleAgent(task.agentId)
    }
  }

  _updateKPIs() {
    const all = this.store.tasks
    const next = {
      total: all.length,
      active: all.filter((t) => t.status === 'in_progress').length,
      review: all.filter((t) => t.status === 'review').length,
      done: all.filter((t) => t.status === 'done').length,
    }
    for (const [key, target] of Object.entries(next)) {
      const el = this.container.querySelector(`[data-kpi="${key}"]`)
      if (!el) continue
      const state = { v: this._kpiCache[key] }
      this._kpiCache[key] = target
      animate(state, {
        v: target,
        duration: 420,
        ease: 'outQuad',
        onUpdate: () => {
          el.textContent = String(Math.round(state.v))
        },
      })
    }
  }

  _renderDrawer(animateIn = false) {
    const drawer = this.container.querySelector('#task-drawer')
    const task = this.store.tasks.find((t) => t.id === this.selectedTaskId)
    if (!task) {
      drawer.classList.add('hidden')
      return
    }
    const meta = getAgentMeta(task.agentId)
    drawer.classList.remove('hidden')
    drawer.innerHTML = `
      <div class="drawer-head">
        <span class="agent-tag" style="--accent:${meta.color}">${ICONS[task.agentId] || '●'} ${meta.name}</span>
        <button type="button" class="icon-btn" id="close-task-drawer">&times;</button>
      </div>
      <h2 class="drawer-title">${escapeHtml(task.title)}</h2>
      <p class="drawer-desc">${escapeHtml(task.description)}</p>
      <div class="drawer-meta">
        <span class="meta-chip">${escapeHtml(meta.route)}</span>
        <span class="meta-chip">${task.progress}% complete</span>
      </div>
      <div class="drawer-status-row">
        ${COLUMNS.map(
          (c) =>
            `<button type="button" class="mini-btn ${task.status === c.id ? 'accent' : ''}" data-set-status="${c.id}">${c.label}</button>`
        ).join('')}
      </div>
      <div class="drawer-section">
        <h4>Execution Logs</h4>
        <ul class="log-list">
          ${task.logs.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}
        </ul>
      </div>
      <button type="button" class="primary-btn full-w" id="drawer-dispatch-btn">Dispatch to ${meta.name}</button>
    `
    drawer.querySelector('#close-task-drawer').addEventListener('click', () => {
      this.selectedTaskId = null
      drawer.classList.add('hidden')
    })
    drawer.querySelector('#drawer-dispatch-btn').addEventListener('click', () => this._dispatchTask(task.id))
    drawer.querySelectorAll('[data-set-status]').forEach((btn) => {
      btn.addEventListener('click', () => this._moveTaskWithFeedback(task.id, btn.dataset.setStatus))
    })

    if (animateIn) {
      animate(drawer, { opacity: [0, 1], translateX: [24, 0], duration: 300, ease: 'outExpo' })
    }
  }

  _openNewTaskModal() {
    const root = document.getElementById('modal-root')
    root.innerHTML = `
      <div class="modal-backdrop">
        <form class="modal-card glass-panel" id="new-task-form">
          <div class="drawer-head">
            <h3>Create Agent Task</h3>
            <button type="button" class="icon-btn" id="close-modal">&times;</button>
          </div>
          <label class="field-label">Task Title
            <input type="text" name="title" required placeholder="e.g. Summarize Q4 research notes" autocomplete="off" />
          </label>
          <label class="field-label">Instructions
            <textarea name="description" rows="2" placeholder="Optional context or deliverables..."></textarea>
          </label>
          <div class="field-row">
            <label class="field-label">Assign Agent
              <select name="agentId">
                ${ROOM_CONFIGS.map((r) => `<option value="${r.id}">${r.name} (${r.role})</option>`).join('')}
              </select>
            </label>
            <label class="field-label">Priority
              <select name="priority">
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
          </div>
          <div class="modal-actions">
            <button type="button" class="ghost-btn" id="cancel-modal">Cancel</button>
            <button type="submit" class="primary-btn">Create & Queue</button>
          </div>
        </form>
      </div>
    `
    const card = root.querySelector('.modal-card')
    animate(card, { opacity: [0, 1], scale: [0.92, 1], translateY: [12, 0], duration: 360, ease: spring({ stiffness: 360, damping: 28 }) })

    const close = () => {
      root.innerHTML = ''
    }
    root.querySelector('#close-modal').addEventListener('click', close)
    root.querySelector('#cancel-modal').addEventListener('click', close)
    root.querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) close()
    })
    root.querySelector('#new-task-form').addEventListener('submit', (e) => {
      e.preventDefault()
      const fd = new FormData(e.target)
      const created = this.store.addTask({
        title: String(fd.get('title') || ''),
        description: String(fd.get('description') || ''),
        agentId: String(fd.get('agentId') || 'Orchestrator'),
        priority: String(fd.get('priority') || 'normal'),
        status: 'queued',
      })
      if (this.experience.world.dataFlow) {
        this.experience.world.dataFlow.sendPacket(created.agentId, 'from-brain', { duration: 760 })
      }
      close()
    })
  }
}
