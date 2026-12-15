import { animate, stagger, spring, createDrawable } from 'animejs'
import { ROOM_CONFIGS } from '../officeConfig.js'
import { getAgentMeta } from '../../state/WorkspaceStore.js'

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function pad2(n) {
  return String(n).padStart(2, '0')
}
function toISO(y, m, d) {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

/**
 * /calendar — Agent Schedule & Content Chronosphere with Month/Week/Timeline views,
 * Anime.js 2D grid wave stagger, animated SVG agenda line, and 3D Orbital Chronosphere coupling.
 */
export default class CalendarView {
  constructor(experience, store) {
    this.experience = experience
    this.store = store
    this.container = null
    this.year = 2026
    this.month = 11 // December 2026
    this.selectedDate = '2026-12-15'
    this.viewMode = 'month'
    this.agentFilter = 'all'
    this._hoveredAgentId = null
    this._onStoreUpdate = () => {
      this.experience.sceneMode.chronoScene.syncEvents(this.store.events)
      if (this.container) {
        this._renderCalendar(false)
        this._renderAgenda(false)
      }
    }
  }

  mount(container) {
    this.container = container
    this.store.on('events', this._onStoreUpdate)
    this.experience.sceneMode.chronoScene.syncEvents(this.store.events)
    this.experience.sceneMode.chronoScene.focusDate(this.selectedDate)

    this.container.innerHTML = `
      <div class="page-shell calendar-page">
        <div class="page-toolbar glass-panel">
          <div class="cal-nav-group">
            <button type="button" id="cal-prev" class="icon-btn" title="Previous Month">&lsaquo;</button>
            <h2 id="cal-month-title" class="cal-month-title">December 2026</h2>
            <button type="button" id="cal-next" class="icon-btn" title="Next Month">&rsaquo;</button>
            <button type="button" id="cal-today" class="ghost-btn">Today</button>
          </div>

          <div class="filter-pills" id="cal-agent-filters">
            <button type="button" class="filter-pill active" data-agent="all">All</button>
            ${ROOM_CONFIGS.map(
              (r) =>
                `<button type="button" class="filter-pill" data-agent="${r.id}" style="--pill-color:${r.color}">
                  <span class="pill-dot"></span>${r.name}
                </button>`
            ).join('')}
          </div>

          <div class="toolbar-actions">
            <div class="segmented-ctrl" id="cal-view-switch">
              <button type="button" class="seg-btn active" data-view="month">Month</button>
              <button type="button" class="seg-btn" data-view="week">Week</button>
              <button type="button" class="seg-btn" data-view="timeline">Timeline</button>
            </div>
            <button type="button" id="btn-schedule-job" class="primary-btn">+ Schedule Job</button>
          </div>
        </div>

        <div class="calendar-split">
          <section id="cal-surface" class="cal-surface glass-panel"></section>
          <aside id="cal-agenda" class="cal-agenda glass-panel"></aside>
        </div>
      </div>
    `

    this._bindEvents()
    this._renderCalendar(true)
    this._renderAgenda(true)

    animate(this.container.querySelector('.page-toolbar'), {
      opacity: [0, 1],
      translateY: [-10, 0],
      duration: 400,
      ease: 'outExpo',
    })
  }

  unmount() {
    this.store.off('events', this._onStoreUpdate)
    this._clearHover()
    this.container = null
  }

  _bindEvents() {
    this.container.querySelector('#cal-prev').addEventListener('click', () => this._shiftMonth(-1))
    this.container.querySelector('#cal-next').addEventListener('click', () => this._shiftMonth(1))
    this.container.querySelector('#cal-today').addEventListener('click', () => {
      this.year = 2026
      this.month = 11
      this.selectedDate = '2026-12-15'
      this.experience.sceneMode.chronoScene.focusDate(this.selectedDate)
      this._renderCalendar(true)
      this._renderAgenda(true)
    })

    this.container.querySelector('#cal-agent-filters').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill')
      if (!btn) return
      this.agentFilter = btn.dataset.agent
      this.container.querySelectorAll('#cal-agent-filters .filter-pill').forEach((b) => {
        b.classList.toggle('active', b === btn)
      })
      this._renderCalendar(false)
      this._renderAgenda(false)
    })

    this.container.querySelector('#cal-view-switch').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn')
      if (!btn) return
      this.viewMode = btn.dataset.view
      this.container.querySelectorAll('#cal-view-switch .seg-btn').forEach((b) => {
        b.classList.toggle('active', b === btn)
      })
      this._renderCalendar(true)
    })

    this.container.querySelector('#btn-schedule-job').addEventListener('click', () => this._openScheduleModal())
  }

  _shiftMonth(delta) {
    this.month += delta
    if (this.month < 0) {
      this.month = 11
      this.year -= 1
    } else if (this.month > 11) {
      this.month = 0
      this.year += 1
    }
    this.selectedDate = toISO(this.year, this.month, 1)
    this.experience.sceneMode.chronoScene.focusDate(this.selectedDate)
    this._renderCalendar(true)
    this._renderAgenda(true)
  }

  _filteredEvents() {
    return this.agentFilter === 'all'
      ? this.store.events
      : this.store.events.filter((ev) => ev.agentId === this.agentFilter)
  }

  _renderCalendar(animateWave = true) {
    this.container.querySelector('#cal-month-title').textContent = `${MONTH_NAMES[this.month]} ${this.year}`
    const surface = this.container.querySelector('#cal-surface')
    const events = this._filteredEvents()
    const byDate = new Map()
    for (const ev of events) {
      if (!byDate.has(ev.date)) byDate.set(ev.date, [])
      byDate.get(ev.date).push(ev)
    }

    if (this.viewMode === 'month') {
      const firstDay = new Date(this.year, this.month, 1)
      const startOffset = (firstDay.getDay() + 6) % 7 // Monday-first
      const daysInMonth = new Date(this.year, this.month + 1, 0).getDate()
      const cells = []

      for (let i = 0; i < 35; i++) {
        const dayNum = i - startOffset + 1
        const inMonth = dayNum >= 1 && dayNum <= daysInMonth
        const iso = inMonth ? toISO(this.year, this.month, dayNum) : ''
        const dayEvents = iso ? byDate.get(iso) || [] : []
        const isSelected = iso === this.selectedDate
        const isToday = iso === '2026-12-15'

        cells.push(`
          <button type="button" class="cal-cell ${inMonth ? '' : 'is-empty'} ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}" data-date="${iso}" ${inMonth ? '' : 'disabled'}>
            <div class="cal-cell-head">
              <span class="cal-day-num">${inMonth ? dayNum : ''}</span>
              ${dayEvents.length ? `<span class="cal-day-count">${dayEvents.length}</span>` : ''}
            </div>
            <div class="cal-cell-events">
              ${dayEvents
                .slice(0, 3)
                .map((ev) => {
                  const meta = getAgentMeta(ev.agentId)
                  return `<span class="cal-event-pill" style="--accent:${meta.color}" data-event-id="${ev.id}" data-agent-id="${ev.agentId}">${ev.time} ${escapeHtml(ev.title)}</span>`
                })
                .join('')}
              ${dayEvents.length > 3 ? `<span class="cal-more">+${dayEvents.length - 3} more</span>` : ''}
            </div>
          </button>
        `)
      }

      surface.innerHTML = `
        <div class="cal-weekdays">${WEEKDAYS.map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="cal-grid">${cells.join('')}</div>
      `

      if (animateWave) {
        animate(surface.querySelectorAll('.cal-cell'), {
          opacity: [0, 1],
          scale: [0.92, 1],
          translateY: [8, 0],
          delay: stagger(16, { grid: [7, 5], from: 'center' }),
          duration: 380,
          ease: 'outExpo',
        })
      }
    } else if (this.viewMode === 'week') {
      const sel = new Date(`${this.selectedDate}T00:00:00`)
      const mondayDelta = (sel.getDay() + 6) % 7
      const start = new Date(sel)
      start.setDate(sel.getDate() - mondayDelta)
      const cols = []
      for (let i = 0; i < 7; i++) {
        const d = new Date(start)
        d.setDate(start.getDate() + i)
        const iso = toISO(d.getFullYear(), d.getMonth(), d.getDate())
        const dayEvents = byDate.get(iso) || []
        cols.push(`
          <div class="week-col ${iso === this.selectedDate ? 'is-selected' : ''}" data-date="${iso}">
            <div class="week-col-head">
              <span>${WEEKDAYS[i]}</span>
              <strong>${d.getDate()}</strong>
            </div>
            <div class="week-col-list">
              ${
                dayEvents
                  .map((ev) => {
                    const meta = getAgentMeta(ev.agentId)
                    return `
                      <div class="week-card" style="--accent:${meta.color}" data-event-id="${ev.id}" data-agent-id="${ev.agentId}">
                        <span class="mono-time">${ev.time} · ${ev.duration}</span>
                        <strong>${escapeHtml(ev.title)}</strong>
                        <span class="week-chan">${meta.name} · ${escapeHtml(ev.channel)}</span>
                      </div>
                    `
                  })
                  .join('') || '<span class="empty-slot">Open</span>'
              }
            </div>
          </div>
        `)
      }
      surface.innerHTML = `<div class="week-grid">${cols.join('')}</div>`
      if (animateWave) {
        animate(surface.querySelectorAll('.week-col'), { opacity: [0, 1], translateY: [10, 0], delay: stagger(35), duration: 360, ease: 'outExpo' })
      }
    } else {
      surface.innerHTML = `
        <div class="timeline-lanes">
          ${ROOM_CONFIGS.map((r) => {
            const laneEvents = events.filter((ev) => ev.agentId === r.id)
            return `
              <div class="timeline-lane" style="--accent:${r.color}">
                <div class="lane-label"><span class="pill-dot" style="background:${r.color}"></span>${r.name}</div>
                <div class="lane-track">
                  ${
                    laneEvents
                      .map(
                        (ev) => `
                        <button type="button" class="lane-chip" data-date="${ev.date}" data-event-id="${ev.id}" data-agent-id="${ev.agentId}">
                          <span class="mono-time">${ev.date.slice(5)} ${ev.time}</span>
                          <span>${escapeHtml(ev.title)}</span>
                        </button>`
                      )
                      .join('') || '<span class="empty-inline">No scheduled runs</span>'
                  }
                </div>
              </div>
            `
          }).join('')}
        </div>
      `
      if (animateWave) {
        animate(surface.querySelectorAll('.timeline-lane'), { opacity: [0, 1], translateX: [-12, 0], delay: stagger(45), duration: 360, ease: 'outExpo' })
      }
    }

    // Bind date selection & 3D Chronosphere hover
    surface.onclick = (e) => {
      const target = e.target.closest('[data-date]')
      if (!target || !target.dataset.date) return
      this.selectedDate = target.dataset.date
      this.experience.sceneMode.chronoScene.focusDate(this.selectedDate)
      this._renderCalendar(false)
      this._renderAgenda(true)
    }

    surface.onpointerover = (e) => {
      const pill = e.target.closest('[data-event-id]')
      this._setEventHover(pill ? pill.dataset.eventId : null, pill ? pill.dataset.agentId : null)
    }
    surface.onpointerleave = () => this._clearHover()
  }

  _renderAgenda(animateIn = true) {
    const agenda = this.container.querySelector('#cal-agenda')
    const dayEvents = this._filteredEvents().filter((ev) => ev.date === this.selectedDate)
    const displayDate = new Date(`${this.selectedDate}T00:00:00`).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })

    agenda.innerHTML = `
      <header class="agenda-head">
        <div>
          <span class="agenda-kicker">DAY AGENDA</span>
          <h3>${displayDate}</h3>
        </div>
        <span class="col-count">${dayEvents.length} jobs</span>
      </header>
      <div class="agenda-body">
        ${
          dayEvents.length
            ? `<svg class="agenda-spine" viewBox="0 0 4 300" preserveAspectRatio="none" aria-hidden="true">
                <line class="agenda-spine-line" x1="2" y1="0" x2="2" y2="300" />
              </svg>
              <div class="agenda-items">
                ${dayEvents
                  .map((ev) => {
                    const meta = getAgentMeta(ev.agentId)
                    return `
                      <article class="agenda-card" style="--accent:${meta.color}" data-event-id="${ev.id}" data-agent-id="${ev.agentId}">
                        <div class="agenda-card-top">
                          <span class="mono-time">${ev.time} · ${ev.duration}</span>
                          <span class="status-tag status-${ev.status}">${ev.status}</span>
                        </div>
                        <h4>${escapeHtml(ev.title)}</h4>
                        <p class="agenda-meta">${meta.name} · ${escapeHtml(ev.channel)}</p>
                        <div class="card-actions">
                          <button type="button" class="mini-btn accent" data-run-event="${ev.id}">Run Now</button>
                          <button type="button" class="mini-btn" data-bump-event="${ev.id}">+1d</button>
                        </div>
                      </article>
                    `
                  })
                  .join('')}
              </div>`
            : `<div class="empty-agenda">
                <p>No agent jobs scheduled for this date.</p>
                <button type="button" class="ghost-btn" id="agenda-quick-add">+ Schedule Here</button>
              </div>`
        }
      </div>
    `

    agenda.onclick = (e) => {
      const runBtn = e.target.closest('[data-run-event]')
      if (runBtn) {
        this._runScheduledJob(runBtn.dataset.runEvent)
        return
      }
      const bumpBtn = e.target.closest('[data-bump-event]')
      if (bumpBtn) {
        const ev = this.store.events.find((x) => x.id === bumpBtn.dataset.bumpEvent)
        if (ev) {
          const d = new Date(`${ev.date}T00:00:00`)
          d.setDate(d.getDate() + 1)
          this.store.rescheduleEvent(ev.id, toISO(d.getFullYear(), d.getMonth(), d.getDate()))
        }
        return
      }
      if (e.target.id === 'agenda-quick-add') this._openScheduleModal()
    }

    agenda.onpointerover = (e) => {
      const card = e.target.closest('[data-event-id]')
      this._setEventHover(card ? card.dataset.eventId : null, card ? card.dataset.agentId : null)
    }
    agenda.onpointerleave = () => this._clearHover()

    if (animateIn) {
      const line = agenda.querySelector('.agenda-spine-line')
      if (line) animate(createDrawable(line), { draw: '0 1', duration: 540, ease: 'outQuad' })
      const cards = agenda.querySelectorAll('.agenda-card')
      if (cards.length) {
        animate(cards, { opacity: [0, 1], translateX: [14, 0], delay: stagger(55), duration: 360, ease: 'outExpo' })
      }
    }
  }

  _setEventHover(eventId, agentId) {
    this.experience.sceneMode.chronoScene.highlightEvent(eventId)
    if (agentId !== this._hoveredAgentId) {
      if (this._hoveredAgentId) {
        const prev = this.experience.world.rooms.get(this._hoveredAgentId)
        if (prev) prev.setHovered(false)
      }
      if (agentId) {
        const room = this.experience.world.rooms.get(agentId)
        if (room) room.setHovered(true)
      }
      this._hoveredAgentId = agentId
    }
  }

  _clearHover() {
    this._setEventHover(null, null)
  }

  _runScheduledJob(eventId) {
    const ev = this.store.events.find((x) => x.id === eventId)
    if (!ev) return
    this.store.updateEventStatus(eventId, 'completed')
    this.experience.sceneMode.chronoScene.triggerBeaconPulse(eventId)
    if (this.experience.world.dataFlow) {
      this.experience.world.dataFlow.dispatchSingleAgent(ev.agentId)
    }
  }

  _openScheduleModal() {
    const root = document.getElementById('modal-root')
    root.innerHTML = `
      <div class="modal-backdrop">
        <form class="modal-card glass-panel" id="schedule-job-form">
          <div class="drawer-head">
            <h3>Schedule Agent Job</h3>
            <button type="button" class="icon-btn" id="close-modal">&times;</button>
          </div>
          <label class="field-label">Job Title
            <input type="text" name="title" required placeholder="e.g. Auto-publish Reels batch" autocomplete="off" />
          </label>
          <div class="field-row">
            <label class="field-label">Date
              <input type="date" name="date" value="${this.selectedDate}" required />
            </label>
            <label class="field-label">Time
              <input type="time" name="time" value="14:00" required />
            </label>
          </div>
          <div class="field-row">
            <label class="field-label">Agent
              <select name="agentId">
                ${ROOM_CONFIGS.map((r) => `<option value="${r.id}">${r.name}</option>`).join('')}
              </select>
            </label>
            <label class="field-label">Channel / Target
              <input type="text" name="channel" placeholder="YouTube Shorts / Local RAG" autocomplete="off" />
            </label>
          </div>
          <div class="modal-actions">
            <button type="button" class="ghost-btn" id="cancel-modal">Cancel</button>
            <button type="submit" class="primary-btn">Schedule Job</button>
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
    root.querySelector('#schedule-job-form').addEventListener('submit', (e) => {
      e.preventDefault()
      const fd = new FormData(e.target)
      const created = this.store.addEvent({
        title: String(fd.get('title') || ''),
        date: String(fd.get('date') || this.selectedDate),
        time: String(fd.get('time') || '14:00'),
        agentId: String(fd.get('agentId') || 'Social'),
        channel: String(fd.get('channel') || ''),
      })
      this.selectedDate = created.date
      this.experience.sceneMode.chronoScene.focusDate(created.date)
      this.experience.sceneMode.chronoScene.triggerBeaconPulse(created.id)
      close()
    })
  }
}
