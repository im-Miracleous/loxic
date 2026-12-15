import { animate, stagger, spring } from 'animejs'
import { ROOM_CONFIGS } from '../officeConfig.js'
import { getAgentMeta } from '../../state/WorkspaceStore.js'

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

/**
 * /memory — Shared Memory & Interactive 3D Neural Knowledge Graph orbiting THE BRAIN.
 * Perimeter floating glass HUD keeps the WebGL 3D graph directly orbitable and clickable.
 */
export default class MemoryView {
  constructor(experience, store) {
    this.experience = experience
    this.store = store
    this.container = null
    this.query = ''
    this.agentFilter = 'all'
    this.selectedId = null
    this._scoreMap = new Map()
    this._tooltipEl = null

    this._onStoreUpdate = () => {
      this.graph.syncMemories(this.store.memories)
      if (this.container) this._refreshUI()
    }
    this._onNodeSelect = (id) => {
      this.selectedId = id
      if (this.container) {
        this._highlightListSelection()
        this._renderInspector(true)
      }
    }
    this._onTick = () => this._syncTooltip()
  }

  get graph() {
    return this.experience.sceneMode.memoryScene
  }

  mount(container) {
    this.container = container
    this.store.on('memories', this._onStoreUpdate)
    this.graph.on('select', this._onNodeSelect)
    this.experience.on('tick', this._onTick)

    this.graph.syncMemories(this.store.memories)

    this.container.innerHTML = `
      <div class="memory-page">
        <aside class="vault-panel glass-panel">
          <div class="vault-head">
            <div>
              <span class="agenda-kicker">THE BRAIN · VECTOR VAULT</span>
              <h2>Shared Memory</h2>
            </div>
            <span id="mem-hit-count" class="col-count">${this.store.memories.length}</span>
          </div>

          <div class="vault-search">
            <span class="prompt-icon">&#x2315;</span>
            <input id="mem-search-input" type="text" placeholder="Search embeddings, topics, agents..." autocomplete="off" />
          </div>

          <div class="vault-filters" id="mem-agent-filters">
            <button type="button" class="filter-pill active" data-agent="all">All</button>
            ${ROOM_CONFIGS.map(
              (r) =>
                `<button type="button" class="filter-pill" data-agent="${r.id}" style="--pill-color:${r.color}">
                  <span class="pill-dot"></span>${r.name}
                </button>`
            ).join('')}
          </div>

          <div id="mem-list" class="vault-list"></div>
        </aside>

        <aside id="mem-inspector" class="memory-inspector glass-panel"></aside>

        <div class="memory-dock glass-panel">
          <div class="segmented-ctrl" id="mem-layout-switch">
            <button type="button" class="seg-btn active" data-layout="cluster">Cluster</button>
            <button type="button" class="seg-btn" data-layout="rings">Agent Rings</button>
            <button type="button" class="seg-btn" data-layout="helix">Time Helix</button>
          </div>
          <button type="button" id="btn-ingest-mem" class="primary-btn">+ Ingest</button>
          <button type="button" id="btn-reset-graph" class="ghost-btn">Reset Orbit</button>
        </div>

        <div id="graph-tooltip" class="graph-tooltip glass-panel hidden"></div>
      </div>
    `

    this._tooltipEl = this.container.querySelector('#graph-tooltip')
    this._bindEvents()
    this._refreshUI()

    animate(this.container.querySelectorAll('.vault-panel, .memory-inspector, .memory-dock'), {
      opacity: [0, 1],
      translateY: [14, 0],
      delay: stagger(65),
      duration: 440,
      ease: 'outExpo',
    })
  }

  unmount() {
    this.store.off('memories', this._onStoreUpdate)
    this.graph.off('select', this._onNodeSelect)
    this.experience.off('tick', this._onTick)
    this.graph.applySearchHighlights(null)
    this.container = null
    this._tooltipEl = null
  }

  _bindEvents() {
    const input = this.container.querySelector('#mem-search-input')
    input.addEventListener('input', () => {
      this.query = input.value
      this._refreshUI()
    })

    this.container.querySelector('#mem-agent-filters').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill')
      if (!btn) return
      this.agentFilter = btn.dataset.agent
      this.container.querySelectorAll('#mem-agent-filters .filter-pill').forEach((b) => {
        b.classList.toggle('active', b === btn)
      })
      this._refreshUI()
    })

    this.container.querySelector('#mem-layout-switch').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn')
      if (!btn) return
      this.container.querySelectorAll('#mem-layout-switch .seg-btn').forEach((b) => {
        b.classList.toggle('active', b === btn)
      })
      this.graph.setLayout(btn.dataset.layout)
    })

    this.container.querySelector('#btn-ingest-mem').addEventListener('click', () => this._openIngestModal())
    this.container.querySelector('#btn-reset-graph').addEventListener('click', () => {
      this.selectedId = null
      this.graph.selectNode(null, false)
      this.experience.camera.setModePreset('memory', 760)
      this._highlightListSelection()
      this._renderInspector(true)
    })
  }

  _refreshUI() {
    const results = this.store.searchMemories(this.query, this.agentFilter)
    this._scoreMap.clear()
    for (const r of results) this._scoreMap.set(r.memory.id, r.score)

    const isFiltered = this.query.trim().length > 0 || this.agentFilter !== 'all'
    this.graph.applySearchHighlights(isFiltered ? results.map((r) => r.memory.id) : null)

    this.container.querySelector('#mem-hit-count').textContent = `${results.length} chunks`
    const list = this.container.querySelector('#mem-list')
    list.innerHTML =
      results
        .map(({ memory, score }) => {
          const meta = getAgentMeta(memory.agentId)
          return `
            <button type="button" class="vault-item ${memory.id === this.selectedId ? 'is-selected' : ''}" data-mem-id="${memory.id}" style="--accent:${meta.color}">
              <span class="vault-dot"></span>
              <div class="vault-item-body">
                <strong>${memory.pinned ? '★ ' : ''}${escapeHtml(memory.title)}</strong>
                <span>${meta.name} · ${escapeHtml(memory.type)}</span>
              </div>
              <span class="score-pill">${score.toFixed(2)}</span>
            </button>
          `
        })
        .join('') || '<div class="empty-slot">No matching vector chunks</div>'

    list.onclick = (e) => {
      const item = e.target.closest('[data-mem-id]')
      if (!item) return
      this.graph.selectNode(item.dataset.memId, true)
    }

    this._renderInspector(false)
  }

  _highlightListSelection() {
    this.container.querySelectorAll('.vault-item').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.memId === this.selectedId)
    })
  }

  _renderInspector(animateIn = false) {
    const panel = this.container.querySelector('#mem-inspector')
    const mem = this.store.memories.find((m) => m.id === this.selectedId)

    if (!mem) {
      const totalLinks = this.store.memories.reduce((sum, m) => sum + (m.links?.length || 0), 0)
      const pinned = this.store.memories.filter((m) => m.pinned).length
      panel.innerHTML = `
        <span class="agenda-kicker">KNOWLEDGE BASE STATUS</span>
        <h3 class="drawer-title">THE BRAIN Core</h3>
        <p class="drawer-desc">Orbit, hover, or click any 3D glowing node around THE BRAIN to inspect vector chunks, similarity scores, and cross-agent links.</p>
        <div class="health-grid">
          <div class="health-stat"><span>Chunks</span><strong>${this.store.memories.length}</strong></div>
          <div class="health-stat"><span>Links</span><strong>${totalLinks}</strong></div>
          <div class="health-stat"><span>Pinned</span><strong>${pinned}</strong></div>
          <div class="health-stat"><span>Dim</span><strong>768d</strong></div>
        </div>
        <div class="drawer-meta">
          <span class="meta-chip">SQLite + ChromaDB</span>
          <span class="meta-chip status-chip">100% Local-First</span>
        </div>
      `
    } else {
      const meta = getAgentMeta(mem.agentId)
      const score = this._scoreMap.get(mem.id) ?? 0.91
      const linked = (mem.links || [])
        .map((id) => this.store.memories.find((m) => m.id === id))
        .filter(Boolean)

      panel.innerHTML = `
        <div class="drawer-head">
          <span class="agent-tag" style="--accent:${meta.color}">${meta.name} · ${escapeHtml(mem.type)}</span>
          <button type="button" class="icon-btn" id="mem-clear-sel">&times;</button>
        </div>
        <h3 class="drawer-title">${escapeHtml(mem.title)}</h3>
        <div class="sim-bar-wrap">
          <div class="sim-head">
            <span class="mono-hash" id="mem-hash">${escapeHtml(mem.hash)}</span>
            <span class="mono-score">${Math.round(score * 100)}% match</span>
          </div>
          <div class="mini-progress"><span id="mem-sim-fill" style="width:0%;background:${meta.color}"></span></div>
        </div>
        <p class="drawer-desc">${escapeHtml(mem.content)}</p>
        <div class="tag-row">
          ${mem.tags.map((t) => `<span class="meta-chip">#${escapeHtml(t)}</span>`).join('')}
        </div>
        ${
          linked.length
            ? `<div class="drawer-section">
                <h4>Linked Nodes (Click to hop)</h4>
                <div class="link-chips">
                  ${linked.map((l) => `<button type="button" class="mini-btn" data-hop="${l.id}">${escapeHtml(l.title)}</button>`).join('')}
                </div>
              </div>`
            : ''
        }
        <div class="card-actions mem-actions">
          <button type="button" class="mini-btn ${mem.pinned ? 'accent' : ''}" id="mem-pin-btn">${mem.pinned ? '★ Pinned' : 'Pin'}</button>
          <button type="button" class="mini-btn accent" id="mem-inject-btn">Inject to ${meta.name}</button>
          <button type="button" class="mini-btn danger" id="mem-del-btn">Delete</button>
        </div>
      `

      panel.querySelector('#mem-clear-sel').addEventListener('click', () => {
        this.selectedId = null
        this.graph.selectNode(null, false)
        this._highlightListSelection()
        this._renderInspector(true)
      })
      panel.querySelector('#mem-pin-btn').addEventListener('click', () => this.store.togglePinMemory(mem.id))
      panel.querySelector('#mem-inject-btn').addEventListener('click', () => {
        if (this.experience.world.brainHub) this.experience.world.brainHub.triggerPulse()
        this.store.addTask({
          title: `Context Inject: ${mem.title}`,
          description: mem.content,
          agentId: mem.agentId,
          status: 'in_progress',
        })
      })
      panel.querySelector('#mem-del-btn').addEventListener('click', () => {
        this.selectedId = null
        this.store.deleteMemory(mem.id)
      })
      panel.querySelectorAll('[data-hop]').forEach((btn) => {
        btn.addEventListener('click', () => this.graph.selectNode(btn.dataset.hop, true))
      })

      // Animate similarity bar & cyber hash decode
      const fill = panel.querySelector('#mem-sim-fill')
      if (fill) {
        animate(fill, { width: `${Math.round(score * 100)}%`, duration: 520, ease: 'outExpo' })
      }
      this._scrambleHash(panel.querySelector('#mem-hash'), mem.hash)
    }

    if (animateIn) {
      animate(panel, { opacity: [0, 1], translateX: [16, 0], duration: 300, ease: 'outExpo' })
    }
  }

  _scrambleHash(el, finalText) {
    if (!el) return
    const hex = '0123456789abcdef'
    const state = { p: 0 }
    animate(state, {
      p: 1,
      duration: 420,
      ease: 'outQuad',
      onUpdate: () => {
        const revealed = Math.floor(state.p * finalText.length)
        let out = finalText.slice(0, revealed)
        for (let i = revealed; i < finalText.length; i++) {
          out += i < 6 ? finalText[i] : hex[Math.floor(Math.random() * hex.length)]
        }
        el.textContent = out
      },
      onComplete: () => {
        el.textContent = finalText
      },
    })
  }

  _syncTooltip() {
    if (!this._tooltipEl) return
    const info = this.graph.getHoveredScreenPos()
    if (!info || !info.visible) {
      this._tooltipEl.classList.add('hidden')
      return
    }
    const meta = getAgentMeta(info.memory.agentId)
    this._tooltipEl.classList.remove('hidden')
    this._tooltipEl.style.setProperty('--accent', meta.color)
    this._tooltipEl.style.transform = `translate3d(${info.x.toFixed(1)}px, ${(info.y - 16).toFixed(1)}px, 0) translate(-50%, -100%)`
    this._tooltipEl.innerHTML = `<strong>${escapeHtml(info.memory.title)}</strong><span>${meta.name} · ${escapeHtml(info.memory.type)}</span>`
  }

  _openIngestModal() {
    const root = document.getElementById('modal-root')
    root.innerHTML = `
      <div class="modal-backdrop">
        <form class="modal-card glass-panel" id="ingest-mem-form">
          <div class="drawer-head">
            <h3>Ingest Knowledge Chunk</h3>
            <button type="button" class="icon-btn" id="close-modal">&times;</button>
          </div>
          <label class="field-label">Title
            <input type="text" name="title" required placeholder="e.g. Local NPU Prompt Guidelines" autocomplete="off" />
          </label>
          <label class="field-label">Content / Snippet
            <textarea name="content" rows="3" required placeholder="Paste note, decision, or reference summary..."></textarea>
          </label>
          <div class="field-row">
            <label class="field-label">Source Agent
              <select name="agentId">
                ${ROOM_CONFIGS.map((r) => `<option value="${r.id}">${r.name}</option>`).join('')}
              </select>
            </label>
            <label class="field-label">Type
              <select name="type">
                <option value="Document">Document</option>
                <option value="Snippet">Snippet</option>
                <option value="Index">Index</option>
                <option value="Asset">Asset</option>
              </select>
            </label>
          </div>
          <label class="field-label">Tags (comma separated)
            <input type="text" name="tags" placeholder="openvino, campaign, rag" autocomplete="off" />
          </label>
          <div class="modal-actions">
            <button type="button" class="ghost-btn" id="cancel-modal">Cancel</button>
            <button type="submit" class="primary-btn">Ingest to THE BRAIN</button>
          </div>
        </form>
      </div>
    `
    animate(root.querySelector('.modal-card'), {
      opacity: [0, 1],
      scale: [0.92, 1],
      translateY: [12, 0],
      duration: 360,
      ease: spring({ stiffness: 360, damping: 28 }),
    })

    const close = () => {
      root.innerHTML = ''
    }
    root.querySelector('#close-modal').addEventListener('click', close)
    root.querySelector('#cancel-modal').addEventListener('click', close)
    root.querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) close()
    })
    root.querySelector('#ingest-mem-form').addEventListener('submit', (e) => {
      e.preventDefault()
      const fd = new FormData(e.target)
      const tags = String(fd.get('tags') || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      const created = this.store.addMemory({
        title: String(fd.get('title') || ''),
        content: String(fd.get('content') || ''),
        agentId: String(fd.get('agentId') || 'Research'),
        type: String(fd.get('type') || 'Snippet'),
        tags,
      })
      this.graph.spawnIngestEffect(created.id)
      this.graph.selectNode(created.id, true)
      close()
    })
  }
}
