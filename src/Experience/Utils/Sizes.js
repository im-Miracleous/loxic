import EventEmitter from './EventEmitter.js'

/**
 * Tracks viewport dimensions and pixel ratio, emitting 'resize' on window change.
 */
export default class Sizes extends EventEmitter {
  constructor() {
    super()
    this.width = window.innerWidth
    this.height = window.innerHeight
    this.pixelRatio = Math.min(window.devicePixelRatio, 2)

    this._onResize = this._onResize.bind(this)
    window.addEventListener('resize', this._onResize)
  }

  _onResize() {
    this.width = window.innerWidth
    this.height = window.innerHeight
    this.pixelRatio = Math.min(window.devicePixelRatio, 2)
    this.trigger('resize')
  }

  destroy() {
    window.removeEventListener('resize', this._onResize)
    this.clear()
  }
}
