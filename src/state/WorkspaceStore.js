import EventEmitter from '../Experience/Utils/EventEmitter.js'
import { ROOM_CONFIGS } from '../ui/officeConfig.js'

const STORAGE_KEY = 'loxic_workspace_v1'

const AGENT_MAP = new Map(ROOM_CONFIGS.map((r) => [r.id, r]))

export function getAgentMeta(agentId) {
  return (
    AGENT_MAP.get(agentId) || {
      id: 'Brain',
      name: 'THE BRAIN',
      role: 'Shared Memory',
      color: '#00f0ff',
      route: 'Local SQLite + ChromaDB RAG',
    }
  )
}

function createSeedState() {
  return {
    tasks: [
      {
        id: 't-101',
        title: 'Decompose Q4 AI Launch Campaign',
        description: 'Split product announcement into research, script, visual deck, and multi-platform drops.',
        agentId: 'Orchestrator',
        status: 'in_progress',
        priority: 'urgent',
        progress: 72,
        eta: '6m',
        tags: ['campaign', 'sprint'],
        logs: ['Parsed prompt intent & assigned 4 specialist agents', 'Waiting on Creative deck export'],
      },
      {
        id: 't-102',
        title: 'Benchmark Local OpenVINO Latency',
        description: 'Compare quantized Llama & Qwen inference latency across NPU vs GPU local runners.',
        agentId: 'Research',
        status: 'in_progress',
        priority: 'high',
        progress: 58,
        eta: '12m',
        tags: ['openvino', 'benchmark'],
        logs: ['Collected 6 benchmark papers & local telemetry'],
      },
      {
        id: 't-103',
        title: 'Draft 3 Short-Form Video Scripts',
        description: 'Write punchy 45-second hooks for YouTube Shorts, Reels, and TikTok demo showcase.',
        agentId: 'Writing',
        status: 'review',
        priority: 'high',
        progress: 94,
        eta: '2m',
        tags: ['scripts', 'shorts'],
        logs: ['Generated 3 script variants', 'Aligned tone with M-Tech AI brand voice'],
      },
      {
        id: 't-104',
        title: 'Schedule Cross-Platform Launch Drops',
        description: 'Queue OAuth 2.0 publishing slots for Shorts, IG Reels, and TikTok peak windows.',
        agentId: 'Social',
        status: 'queued',
        priority: 'normal',
        progress: 15,
        eta: '18m',
        tags: ['social', 'oauth'],
        logs: ['Verified active OAuth tokens for 3 channels'],
      },
      {
        id: 't-105',
        title: 'Offline Sandbox Project Index Sync',
        description: 'Scan local deliverables folder and refresh ChromaDB embeddings with zero cloud upload.',
        agentId: 'Filesystem',
        status: 'in_progress',
        priority: 'high',
        progress: 64,
        eta: '4m',
        tags: ['local-first', 'rag'],
        logs: ['Indexed 142 markdown & PDF assets offline'],
      },
      {
        id: 't-106',
        title: 'Design Keynote Deck & Thumbnail Pack',
        description: 'Produce dark-glass slide templates and high-contrast 16:9 / 9:16 launch thumbnails.',
        agentId: 'Creative',
        status: 'review',
        priority: 'high',
        progress: 88,
        eta: '5m',
        tags: ['slides', 'visuals'],
        logs: ['Rendered 12 keynote slides + 4 cover thumbnails'],
      },
      {
        id: 't-107',
        title: 'Synthesize Competitor Agent UX Audit',
        description: 'Compare spatial multi-agent dashboards and extract usability best practices.',
        agentId: 'Research',
        status: 'done',
        priority: 'normal',
        progress: 100,
        eta: 'done',
        tags: ['ux', 'audit'],
        logs: ['Saved 4 structured insights to Shared Memory'],
      },
      {
        id: 't-108',
        title: 'Generate Investor Executive One-Pager',
        description: 'Summarize architecture, privacy guarantees, and Maranatha lab milestones.',
        agentId: 'Writing',
        status: 'queued',
        priority: 'normal',
        progress: 0,
        eta: '15m',
        tags: ['docs', 'proposal'],
        logs: ['Queued pending latest benchmark numbers'],
      },
      {
        id: 't-109',
        title: 'Archive Raw Blender Exports & Textures',
        description: 'Deduplicate `.blend` backups and compress GLB assets in local workspace.',
        agentId: 'Filesystem',
        status: 'done',
        priority: 'normal',
        progress: 100,
        eta: 'done',
        tags: ['assets', 'cleanup'],
        logs: ['Archived 8 asset snapshots safely'],
      },
      {
        id: 't-110',
        title: 'Storyboard Agent Office Teaser Clip',
        description: 'Create 6-shot camera path storyboard highlighting chibi agents & Brain hub.',
        agentId: 'Creative',
        status: 'queued',
        priority: 'normal',
        progress: 10,
        eta: '20m',
        tags: ['video', 'storyboard'],
        logs: ['Drafting shot list'],
      },
      {
        id: 't-111',
        title: 'Moderate Community Demo Comments',
        description: 'Classify incoming questions and prepare draft replies for team review.',
        agentId: 'Social',
        status: 'done',
        priority: 'normal',
        progress: 100,
        eta: 'done',
        tags: ['community', 'moderation'],
        logs: ['Processed 34 comments across YT & IG'],
      },
      {
        id: 't-112',
        title: 'Verify Cross-Agent Memory Consistency',
        description: 'Audit shared project citations across Orchestrator, Research, and Writing.',
        agentId: 'Orchestrator',
        status: 'review',
        priority: 'urgent',
        progress: 90,
        eta: '3m',
        tags: ['memory', 'qa'],
        logs: ['Cross-checked 28 vector links with zero conflicts'],
      },
    ],
    events: [
      { id: 'e-1', date: '2026-12-14', time: '09:30', duration: '45m', title: 'Weekly Sprint Decomposition', agentId: 'Orchestrator', channel: 'Internal Pipeline', status: 'completed' },
      { id: 'e-2', date: '2026-12-14', time: '14:00', duration: '30m', title: 'AI Paper Trend Digest', agentId: 'Research', channel: 'Web + RAG', status: 'completed' },
      { id: 'e-3', date: '2026-12-15', time: '10:00', duration: '30m', title: 'Morning Local Vector Index', agentId: 'Filesystem', channel: 'OpenVINO Sandbox', status: 'completed' },
      { id: 'e-4', date: '2026-12-15', time: '13:30', duration: '45m', title: 'Publish Agent Office Teaser', agentId: 'Social', channel: 'YouTube Shorts', status: 'scheduled' },
      { id: 'e-5', date: '2026-12-15', time: '16:00', duration: '60m', title: 'Keynote Visual Polish Pass', agentId: 'Creative', channel: 'Slide Deck v3', status: 'auto-queued' },
      { id: 'e-6', date: '2026-12-15', time: '19:00', duration: '25m', title: 'Cross-Post Launch Reel', agentId: 'Social', channel: 'Instagram Reels', status: 'scheduled' },
      { id: 'e-7', date: '2026-12-16', time: '09:00', duration: '40m', title: 'Competitor Benchmark Crawl', agentId: 'Research', channel: 'Cloud Search', status: 'scheduled' },
      { id: 'e-8', date: '2026-12-16', time: '14:30', duration: '50m', title: 'Draft Technical Blog Post', agentId: 'Writing', channel: 'Docs / Markdown', status: 'scheduled' },
      { id: 'e-9', date: '2026-12-17', time: '11:00', duration: '30m', title: 'TikTok Feature Walkthrough', agentId: 'Social', channel: 'TikTok', status: 'scheduled' },
      { id: 'e-10', date: '2026-12-18', time: '10:30', duration: '45m', title: 'M-Tech AI Demo Dry-Run Sync', agentId: 'Orchestrator', channel: 'All 6 Agents', status: 'auto-queued' },
      { id: 'e-11', date: '2026-12-18', time: '17:00', duration: '20m', title: 'Weekly Offline Vault Backup', agentId: 'Filesystem', channel: 'Local SQLite', status: 'scheduled' },
      { id: 'e-12', date: '2026-12-20', time: '15:00', duration: '40m', title: 'Thumbnail A/B Variant Render', agentId: 'Creative', channel: 'Multimodal GenAI', status: 'scheduled' },
      { id: 'e-13', date: '2026-12-22', time: '10:00', duration: '35m', title: 'Q4 Launch Script Final Lock', agentId: 'Writing', channel: 'Campaign Brief', status: 'scheduled' },
      { id: 'e-14', date: '2026-12-24', time: '12:00', duration: '30m', title: 'Holiday Release Post Drop', agentId: 'Social', channel: 'Shorts + Reels', status: 'scheduled' },
    ],
    memories: [
      { id: 'm-01', title: 'LOXIC.AI Core Architecture', agentId: 'Orchestrator', type: 'Document', hash: 'vec_0x8f2a9c', pinned: true, timestamp: '10m ago', tags: ['architecture', 'local-first', 'orchestrator'], links: ['m-02', 'm-05', 'm-09'], content: 'Six specialist agents coordinated by Orchestrator through a shared local-first vector hub (SQLite + ChromaDB) with hybrid OpenVINO/Cloud routing.' },
      { id: 'm-02', title: 'OpenVINO NPU Latency Benchmarks', agentId: 'Research', type: 'Index', hash: 'vec_0x31d7e4', pinned: true, timestamp: '22m ago', tags: ['openvino', 'benchmark', 'latency'], links: ['m-01', 'm-05', 'm-12'], content: 'INT4 quantized local models achieve 42 tok/s on Intel Core Ultra NPU with sub-180ms first-token latency for offline file classification.' },
      { id: 'm-03', title: 'YouTube Shorts Hook Formulas', agentId: 'Writing', type: 'Snippet', hash: 'vec_0x77b1a0', pinned: false, timestamp: '35m ago', tags: ['shorts', 'scripts', 'social'], links: ['m-04', 'm-06', 'm-11'], content: 'Top-performing tech reels open within 1.8s with a visual 3D state change followed by a single quantifiable workflow takeaway.' },
      { id: 'm-04', title: 'OAuth 2.0 Social Posting Windows', agentId: 'Social', type: 'Index', hash: 'vec_0xc409f2', pinned: false, timestamp: '48m ago', tags: ['social', 'oauth', 'schedule'], links: ['m-03', 'm-06', 'm-14'], content: 'Peak engagement windows for M-Tech AI audience: 13:30 WIB (YouTube Shorts) and 19:00 WIB (Instagram Reels & TikTok).' },
      { id: 'm-05', title: 'Sandboxed Local Directory Policy', agentId: 'Filesystem', type: 'Document', hash: 'vec_0x59e3b8', pinned: true, timestamp: '1h ago', tags: ['local-first', 'security', 'filesystem'], links: ['m-01', 'm-02', 'm-10'], content: 'All private project files stay strictly inside the local sandbox; only anonymized semantic summaries are routed to cloud reasoning models.' },
      { id: 'm-06', title: 'Brand Visual System & Neon Tokens', agentId: 'Creative', type: 'Asset', hash: 'vec_0xa14d66', pinned: false, timestamp: '1h ago', tags: ['visuals', 'design', 'brand'], links: ['m-03', 'm-04', 'm-13'], content: 'Deep space navy #070b14 base, frosted glass panels, and 6 distinct neon accents mapped 1-to-1 with specialist office rooms.' },
      { id: 'm-07', title: 'Maranatha Lab Milestone Brief', agentId: 'Orchestrator', type: 'Document', hash: 'vec_0x902cc1', pinned: false, timestamp: '2h ago', tags: ['maranatha', 'campaign', 'roadmap'], links: ['m-01', 'm-08', 'm-15'], content: 'Live demo deliverables: 3D isometric Agent Office, interactive Tasks Kanban, Chronosphere Calendar, and Shared Memory Neural Graph.' },
      { id: 'm-08', title: 'Multi-Agent RAG Retrieval Notes', agentId: 'Research', type: 'Document', hash: 'vec_0x44fb21', pinned: false, timestamp: '2h ago', tags: ['rag', 'chromadb', 'embeddings'], links: ['m-02', 'm-07', 'm-12'], content: 'Hybrid BM25 + 768d dense vector retrieval improves cross-agent citation accuracy by 31% compared to pure keyword lookup.' },
      { id: 'm-09', title: 'Workflow Escalation & Retry Rules', agentId: 'Orchestrator', type: 'Snippet', hash: 'vec_0x18aa7e', pinned: false, timestamp: '3h ago', tags: ['orchestrator', 'qa', 'workflow'], links: ['m-01', 'm-10'], content: 'When Research confidence drops below 0.78, Orchestrator requests a second pass before unlocking Writing and Creative stages.' },
      { id: 'm-10', title: 'GLB Asset Compression Inventory', agentId: 'Filesystem', type: 'Index', hash: 'vec_0x6d30f5', pinned: false, timestamp: '3h ago', tags: ['assets', '3d', 'filesystem'], links: ['m-05', 'm-13'], content: 'loxic_office.glb verified at 60fps target budget with single shadow key light, selective bloom threshold 0.92, and low-poly chibi rigs.' },
      { id: 'm-11', title: 'Keynote Narrative Arc v2', agentId: 'Writing', type: 'Document', hash: 'vec_0xe51b09', pinned: false, timestamp: '4h ago', tags: ['slides', 'scripts', 'campaign'], links: ['m-03', 'm-06', 'm-13'], content: 'Act 1: Tool fragmentation problem. Act 2: Living 3D Agent Office. Act 3: Local-first Shared Memory & live multi-agent dispatch.' },
      { id: 'm-12', title: 'Ollama vs Cloud Hybrid Routing Table', agentId: 'Research', type: 'Index', hash: 'vec_0x22c8d0', pinned: false, timestamp: '5h ago', tags: ['ollama', 'openvino', 'routing'], links: ['m-02', 'm-08'], content: 'Tasks tagged private or filesystem automatically pin to Ollama/OpenVINO; long-horizon reasoning routes to Gemini or Claude.' },
      { id: 'm-13', title: 'Chibi Character Emote Palette', agentId: 'Creative', type: 'Asset', hash: 'vec_0xf9803a', pinned: false, timestamp: '6h ago', tags: ['chibi', 'visuals', '3d'], links: ['m-06', 'm-10', 'm-11'], content: 'Six specialist chibi avatars featuring idle desk posture, turbo working effects, and synchronized celebration jumps upon workflow completion.' },
      { id: 'm-14', title: 'Community Q&A Frequently Asked', agentId: 'Social', type: 'Conversation', hash: 'vec_0xb07e44', pinned: false, timestamp: '7h ago', tags: ['community', 'social', 'faq'], links: ['m-04', 'm-15'], content: 'Top viewer questions focus on offline privacy guarantees, custom agent creation, and local GPU/NPU hardware requirements.' },
      { id: 'm-15', title: 'Executive One-Pager Draft Notes', agentId: 'Writing', type: 'Snippet', hash: 'vec_0x73d91c', pinned: false, timestamp: '8h ago', tags: ['docs', 'proposal', 'maranatha'], links: ['m-07', 'm-14'], content: 'Highlights LOXIC.AI positioning as a visual local-first AI workspace uniting orchestration, scheduling, and shared semantic memory.' },
      { id: 'm-16', title: 'ChromaDB Collection Schema v1', agentId: 'Filesystem', type: 'Index', hash: 'vec_0x0e6a55', pinned: false, timestamp: '9h ago', tags: ['chromadb', 'rag', 'local-first'], links: ['m-05', 'm-08'], content: 'Metadata fields: agentId, sourceType, timestamp, projectTag, pinned, and cosine links for graph visualization.' },
      { id: 'm-17', title: 'Thumbnail Contrast Checklist', agentId: 'Creative', type: 'Snippet', hash: 'vec_0xd214f8', pinned: false, timestamp: '10h ago', tags: ['visuals', 'shorts', 'thumbnails'], links: ['m-06', 'm-03'], content: 'Maintain >= 7:1 text contrast over dark navy glass and keep max 4 words per thumbnail frame for mobile legibility.' },
      { id: 'm-18', title: 'Moderation Escalation Keywords', agentId: 'Social', type: 'Snippet', hash: 'vec_0x55a9c3', pinned: false, timestamp: '12h ago', tags: ['moderation', 'social', 'safety'], links: ['m-04', 'm-14'], content: 'Auto-flag partnership inquiries, bug reports, and licensing questions directly to Orchestrator review queue.' },
    ],
  }
}

/**
 * Local-first reactive store powering Tasks, Calendar, Shared Memory, and Top Bar sync.
 */
export default class WorkspaceStore extends EventEmitter {
  constructor() {
    super()
    this.state = this._load()
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed.tasks) && Array.isArray(parsed.events) && Array.isArray(parsed.memories)) {
          return parsed
        }
      }
    } catch {
      // Fallback to seed state if storage is unavailable or corrupted
    }
    return createSeedState()
  }

  _persist(channel = 'change') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state))
    } catch {
      // Ignore quota errors in restricted environments
    }
    this.trigger(channel, this.state)
    if (channel !== 'change') this.trigger('change', this.state)
  }

  get tasks() {
    return this.state.tasks
  }

  get events() {
    return this.state.events
  }

  get memories() {
    return this.state.memories
  }

  getActiveTaskCount() {
    return this.state.tasks.filter((t) => t.status !== 'done').length
  }

  addTask({ title, description = '', agentId = 'Orchestrator', priority = 'normal', status = 'queued', tags = [] }) {
    const task = {
      id: `t-${Date.now().toString(36)}`,
      title: title.trim() || 'Untitled Agent Task',
      description: description.trim() || `Dispatched to ${getAgentMeta(agentId).name} for automated execution.`,
      agentId,
      status,
      priority,
      progress: status === 'done' ? 100 : status === 'in_progress' ? 25 : 0,
      eta: status === 'done' ? 'done' : '8m',
      tags: tags.length ? tags : [agentId.toLowerCase()],
      logs: [`Created and assigned to ${agentId}`],
    }
    this.state.tasks.unshift(task)
    this._persist('tasks')
    return task
  }

  moveTask(taskId, nextStatus) {
    const task = this.state.tasks.find((t) => t.id === taskId)
    if (!task || task.status === nextStatus) return null
    task.status = nextStatus
    if (nextStatus === 'queued') task.progress = Math.min(task.progress, 15)
    if (nextStatus === 'in_progress') task.progress = Math.max(task.progress, 45)
    if (nextStatus === 'review') task.progress = Math.max(task.progress, 90)
    if (nextStatus === 'done') {
      task.progress = 100
      task.eta = 'done'
    }
    task.logs.unshift(`Status moved to ${nextStatus.replace('_', ' ')}`)
    this._persist('tasks')
    return task
  }

  updateTaskProgress(taskId, progress, logMessage) {
    const task = this.state.tasks.find((t) => t.id === taskId)
    if (!task) return null
    task.progress = Math.max(0, Math.min(100, Math.round(progress)))
    if (logMessage) task.logs.unshift(logMessage)
    this._persist('tasks')
    return task
  }

  addEvent({ date, time = '10:00', duration = '30m', title, agentId = 'Social', channel = 'Automated Run' }) {
    const event = {
      id: `e-${Date.now().toString(36)}`,
      date,
      time,
      duration,
      title: title.trim() || 'Scheduled Agent Job',
      agentId,
      channel: channel.trim() || getAgentMeta(agentId).route,
      status: 'scheduled',
    }
    this.state.events.push(event)
    this.state.events.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    this._persist('events')
    return event
  }

  updateEventStatus(eventId, status) {
    const ev = this.state.events.find((e) => e.id === eventId)
    if (!ev) return null
    ev.status = status
    this._persist('events')
    return ev
  }

  rescheduleEvent(eventId, nextDate, nextTime) {
    const ev = this.state.events.find((e) => e.id === eventId)
    if (!ev) return null
    if (nextDate) ev.date = nextDate
    if (nextTime) ev.time = nextTime
    this.state.events.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    this._persist('events')
    return ev
  }

  addMemory({ title, content, agentId = 'Research', type = 'Snippet', tags = [] }) {
    const cleanTags = tags.length ? tags : [agentId.toLowerCase(), type.toLowerCase()]
    const related = this.state.memories
      .filter((m) => m.agentId === agentId || m.tags.some((t) => cleanTags.includes(t)))
      .slice(0, 2)
      .map((m) => m.id)

    const mem = {
      id: `m-${Date.now().toString(36)}`,
      title: title.trim() || 'New Knowledge Chunk',
      agentId,
      type,
      hash: `vec_0x${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`,
      pinned: false,
      timestamp: 'just now',
      tags: cleanTags,
      links: related,
      content: content.trim() || 'Ingested into local-first vector store.',
    }
    this.state.memories.unshift(mem)
    this._persist('memories')
    return mem
  }

  togglePinMemory(memoryId) {
    const mem = this.state.memories.find((m) => m.id === memoryId)
    if (!mem) return null
    mem.pinned = !mem.pinned
    this._persist('memories')
    return mem
  }

  deleteMemory(memoryId) {
    const idx = this.state.memories.findIndex((m) => m.id === memoryId)
    if (idx === -1) return false
    this.state.memories.splice(idx, 1)
    for (const m of this.state.memories) {
      m.links = m.links.filter((id) => id !== memoryId)
    }
    this._persist('memories')
    return true
  }

  searchMemories(query, agentFilter = 'all') {
    const q = query.trim().toLowerCase()
    const terms = q ? q.split(/\s+/).filter(Boolean) : []
    const results = []

    for (const mem of this.state.memories) {
      if (agentFilter !== 'all' && mem.agentId !== agentFilter) continue
      if (!terms.length) {
        results.push({ memory: mem, score: mem.pinned ? 0.96 : 0.82 })
        continue
      }
      const hayTitle = mem.title.toLowerCase()
      const hayTags = mem.tags.join(' ').toLowerCase()
      const hayBody = `${mem.content} ${mem.agentId} ${mem.type}`.toLowerCase()
      let hits = 0
      let weight = 0
      for (const term of terms) {
        if (hayTitle.includes(term)) {
          hits += 1
          weight += 0.48
        } else if (hayTags.includes(term)) {
          hits += 1
          weight += 0.38
        } else if (hayBody.includes(term)) {
          hits += 1
          weight += 0.24
        }
      }
      if (hits > 0) {
        const score = Math.min(0.99, 0.54 + (hits / terms.length) * 0.25 + Math.min(weight, 0.2))
        results.push({ memory: mem, score: Number(score.toFixed(2)) })
      }
    }

    return results.sort((a, b) => b.score - a.score)
  }

  resetDemoData() {
    this.state = createSeedState()
    this._persist('tasks')
    this._persist('events')
    this._persist('memories')
  }
}
