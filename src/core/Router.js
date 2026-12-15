import EventEmitter from '../Experience/Utils/EventEmitter.js'

const ROUTES = {
  '/': 'office',
  '/office': 'office',
  '/tasks': 'tasks',
  '/calendar': 'calendar',
  '/memory': 'memory',
}

const ROUTE_PATHS = {
  office: '/',
  tasks: '/tasks',
  calendar: '/calendar',
  memory: '/memory',
}

/**
 * Minimal History API router mapping /, /tasks, /calendar, and /memory.
 */
export default class Router extends EventEmitter {
  constructor() {
    super()
    this.current = this._resolvePath(window.location.pathname)
    this._onPopState = () => {
      const next = this._resolvePath(window.location.pathname)
      if (next !== this.current) {
        this.current = next
        this.trigger('change', next)
      }
    }
    window.addEventListener('popstate', this._onPopState)
  }

  _resolvePath(pathname) {
    const clean = (pathname || '/').replace(/\/+$/, '') || '/'
    return ROUTES[clean] || 'office'
  }

  navigate(route, { replace = false } = {}) {
    const target = ROUTE_PATHS[route] ? route : 'office'
    const path = ROUTE_PATHS[target]
    if (window.location.pathname !== path) {
      const method = replace ? 'replaceState' : 'pushState'
      window.history[method]({ route: target }, '', path)
    }
    if (target !== this.current) {
      this.current = target
      this.trigger('change', target)
    }
  }

  destroy() {
    window.removeEventListener('popstate', this._onPopState)
    this.clear()
  }
}
