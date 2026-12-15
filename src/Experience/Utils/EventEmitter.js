/**
 * Lightweight event emitter for decoupled module communication.
 */
export default class EventEmitter {
  constructor() {
    this.listeners = new Map()
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)
    return () => this.off(event, callback)
  }

  off(event, callback) {
    const callbacks = this.listeners.get(event)
    if (callbacks) {
      callbacks.delete(callback)
    }
  }

  trigger(event, ...args) {
    const callbacks = this.listeners.get(event)
    if (!callbacks) return
    for (const callback of callbacks) {
      callback(...args)
    }
  }

  clear() {
    this.listeners.clear()
  }
}
