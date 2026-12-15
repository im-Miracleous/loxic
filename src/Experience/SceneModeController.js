import { animate } from 'animejs'
import CalendarChronoScene from './World/CalendarChronoScene.js'
import MemoryGraphScene from './World/MemoryGraphScene.js'

/**
 * Coordinates the persistent Three.js canvas across /office, /tasks, /calendar, and /memory.
 */
export default class SceneModeController {
  constructor(experience) {
    this.experience = experience
    this.camera = experience.camera
    this.world = experience.world
    this.renderer = experience.renderer

    this.mode = 'office'
    this.chronoScene = new CalendarChronoScene(experience.scene)
    this.memoryScene = new MemoryGraphScene(experience)
    this._exposureTween = null
  }

  setMode(nextMode) {
    const mode = ['office', 'tasks', 'calendar', 'memory'].includes(nextMode) ? nextMode : 'office'
    this.mode = mode

    // Reset room selection when leaving office
    if (mode !== 'office' && this.world.selectedRoomId) {
      this.world.selectRoom(null, false)
    }

    // Toggle sub-scenes
    if (mode === 'calendar') this.chronoScene.enter()
    else this.chronoScene.exit()

    if (mode === 'memory') this.memoryScene.enter()
    else this.memoryScene.exit()

    // Keep 3D office visible on office, tasks, and calendar; only tuck shell away on memory
    this.world.setOfficeShellVisible(mode !== 'memory')

    // Enable 3D orbit/raycast only where canvas is directly interactive
    this.camera.setInteractive(mode === 'office' || mode === 'memory')
    this.world.setRaycastEnabled(mode === 'office')
    this.camera.setModePreset(mode, 880)

    // Gently calibrate exposure so glass UI stays crisp over 3D office on tasks/calendar
    const targetExposure = mode === 'office' ? 0.96 : mode === 'memory' ? 1.02 : 0.82
    this._tweenExposure(targetExposure)
  }

  setPeekMode(peeking) {
    if (this.mode !== 'tasks') return
    this.camera.setInteractive(peeking)
    this._tweenExposure(peeking ? 0.98 : 0.82)
  }

  _tweenExposure(target) {
    if (this._exposureTween) this._exposureTween.pause()
    const state = { exp: this.renderer.instance.toneMappingExposure }
    this._exposureTween = animate(state, {
      exp: target,
      duration: 500,
      ease: 'outQuad',
      onUpdate: () => {
        this.renderer.instance.toneMappingExposure = state.exp
      },
    })
  }

  update(delta, elapsed) {
    this.chronoScene.update(delta, elapsed)
    this.memoryScene.update(delta, elapsed)
  }

  destroy() {
    if (this._exposureTween) this._exposureTween.pause()
    this.chronoScene.destroy()
    this.memoryScene.destroy()
  }
}
