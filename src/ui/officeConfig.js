/**
 * Centralized metadata for LOXIC.AI Agent Office rooms, central Brain hub,
 * and interactive workflow presets (English UI).
 */
export const ROOM_CONFIGS = [
  {
    id: 'Orchestrator',
    name: 'Orchestrator',
    role: 'Manager Agent',
    status: 'Running',
    color: '#ff9338',
    route: 'Hybrid Cloud LLM',
    minimapPos: { x: 32, y: 24 },
    description:
      'Central command agent that understands user intent, decomposes complex projects into structured subtasks, schedules parallel or sequential execution, and verifies final outputs.',
    avatar: {
      posture: 'seated',
      position: [0.12, 0.46, 0.15],
      rotationY: -Math.PI * 0.75,
      idleAction: 'On Strategy Call',
      workingAction: 'Dispatching Tasks',
    },
  },
  {
    id: 'Research',
    name: 'Research',
    role: 'Web & Data Analysis',
    status: 'Running',
    color: '#00d8ff',
    route: 'Cloud Search + RAG',
    minimapPos: { x: 68, y: 24 },
    description:
      'Gathers external references, analyzes market trends, and synthesizes insights from both live web sources and internal indexed documents.',
    avatar: {
      posture: 'seated',
      position: [-0.15, 0.46, 0.25],
      rotationY: -Math.PI * 0.5,
      idleAction: 'Scanning Data',
      workingAction: 'Synthesizing Insights',
    },
    passiveWorkers: [
      {
        id: 'Research_NPC_1',
        position: [0.25, 0.46, -0.25],
        rotationY: Math.PI,
        style: 'researchNpc',
        activity: 'typing',
      },
    ],
  },
  {
    id: 'Writing',
    name: 'Writing',
    role: 'Document & Script Writer',
    status: 'Running',
    color: '#ffc947',
    route: 'Cloud Reasoning LLM',
    minimapPos: { x: 15, y: 50 },
    description:
      'Produces structured reports, proposals, spreadsheets, and content scripts, collaborating directly with Research and Social agents.',
    avatar: {
      posture: 'seated',
      position: [-0.35, 0.46, 0.75],
      rotationY: -Math.PI * 0.5,
      idleAction: 'Typing Scripts',
      workingAction: 'Turbo Writing',
    },
    passiveWorkers: [
      {
        id: 'Writing_NPC_1',
        position: [-0.3, 0.46, 0.02],
        rotationY: Math.PI,
        style: 'writingNpc1',
        activity: 'typing',
      },
      {
        id: 'Writing_NPC_2',
        position: [0.35, 0.46, 0.25],
        rotationY: Math.PI * 0.5,
        style: 'writingNpc2',
        activity: 'jotting',
      },
    ],
  },
  {
    id: 'Social',
    name: 'Social',
    role: 'Multi-Platform Socials',
    status: 'Running',
    color: '#fb4fa0',
    route: 'OAuth 2.0 Connectors',
    minimapPos: { x: 85, y: 50 },
    description:
      'Connects social accounts for unified content scheduling, moderation, and bulk publishing across YouTube Shorts, Instagram Reels, and TikTok.',
    avatar: {
      posture: 'standing',
      position: [-0.42, 0.0, -0.38],
      rotationY: Math.PI * 0.26,
      idleAction: 'Recording Content',
      workingAction: 'ON AIR • Publishing',
    },
  },
  {
    id: 'Filesystem',
    name: 'Filesystem',
    role: 'Local File Organizer',
    status: 'Running',
    color: '#00f0aa',
    route: 'Offline Local LLM (OpenVINO / Ollama)',
    minimapPos: { x: 32, y: 76 },
    description:
      'Runs 100% offline to inspect local files, extract metadata, classify documents, and organize sandboxed directories with zero cloud data leakage.',
    avatar: {
      posture: 'standing',
      position: [-0.35, 0.0, -0.02],
      rotationY: 0.08,
      idleAction: 'Scanning Local Files',
      workingAction: 'Fast Offline Indexing',
    },
  },
  {
    id: 'Creative',
    name: 'Creative',
    role: 'Slides & Visuals',
    status: 'Running',
    color: '#b666ff',
    route: 'Multimodal GenAI',
    minimapPos: { x: 68, y: 76 },
    description:
      'Transforms briefs and scripts into presentation decks, illustrations, thumbnails, and short-form video drafts.',
    avatar: {
      posture: 'standing',
      position: [-0.35, 0.0, 0.35],
      rotationY: -0.22,
      idleAction: 'Sketching Visuals',
      workingAction: 'Generating Deck',
    },
  },
]

export const BRAIN_CONFIG = {
  id: 'Brain',
  name: 'THE BRAIN',
  role: 'Shared Memory • Knowledge Base',
  status: 'Synced',
  color: '#00f0ff',
  route: 'Local SQLite + ChromaDB RAG',
  minimapPos: { x: 50, y: 50 },
  description:
    'Local-first semantic vector knowledge base connecting all six agents with shared project context, file indexes, and cross-agent memory.',
}

export const INITIAL_ACTIVITIES = [
  {
    agentId: 'Orchestrator',
    title: 'Task Dispatch',
    message: 'Orchestrator delegating campaign project',
    time: 'now',
    color: '#ff9338',
  },
  {
    agentId: 'Research',
    title: 'Research',
    message: 'Found 4 trending sources & indexed insights',
    time: 'now',
    color: '#00d8ff',
  },
  {
    agentId: 'Writing',
    title: 'Writing',
    message: 'Drafted 3 short-form social scripts',
    time: 'now',
    color: '#ffc947',
  },
  {
    agentId: 'Social',
    title: 'Social',
    message: 'Bulk posting scheduled for YouTube & Instagram',
    time: 'now',
    color: '#fb4fa0',
  },
]
