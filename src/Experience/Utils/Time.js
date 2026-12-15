import EventEmitter from './EventEmitter.js'

/**
 * Drives the requestAnimationFrame loop with clamped delta time in seconds.
 */
export default class Time extends EventEmitter {
  constructor() {
    super()
    this.start = performance.now()
    this.current = this.start
    this.elapsed = 0
    this.delta = 0.016
    this._rafId = null

    this._tick = this._tick.bind(this)
    this._rafId = window.requestAnimationFrame(this._tick)
  }

  _tick(now) {
    const rawDelta = (now - this.current) / 1000
    this.delta = Math.min(Math.max(rawDelta, 0.001), 0.1)
    this.current = now
    this.elapsed = (now - this.start) / 1000

    this.trigger('tick')
    this._rafId = window.requestAnimationFrame(this._tick)
  }

  destroy() {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId)
    }
    this.clear()
  }
}
