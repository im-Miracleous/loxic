import GUI from 'lil-gui'

/**
 * Wrapper around lil-gui toggled via URL '#debug' hash or pressing the 'D' key.
 */
export default class Debug {
  constructor() {
    this.visible = window.location.hash.includes('debug')
    this.ui = new GUI({ title: 'LOXIC 3D Controls', width: 260 })
    this.ui.domElement.style.zIndex = '40'
    this.ui.domElement.style.top = '78px'
    this.ui.domElement.style.left = '16px'
    this.ui.domElement.style.right = 'auto'

    if (!this.visible) {
      this.ui.hide()
    }

    this._onKeyDown = (event) => {
      if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') return
      if (event.key.toLowerCase() === 'd') {
        this.toggle()
      }
    }
    window.addEventListener('keydown', this._onKeyDown)
  }

  toggle() {
    this.visible = !this.visible
    if (this.visible) {
      this.ui.show()
    } else {
      this.ui.hide()
    }
  }

  addFolder(name) {
    return this.ui.addFolder(name)
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown)
    this.ui.destroy()
  }
}
