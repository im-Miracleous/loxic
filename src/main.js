import './style.css'
import Router from './core/Router.js'
import WorkspaceStore from './state/WorkspaceStore.js'
import Experience from './Experience/Experience.js'
import UIManager from './ui/UIManager.js'

const canvas = document.getElementById('webgl')
const store = new WorkspaceStore()
const router = new Router()
const experience = new Experience(canvas)
const ui = new UIManager(experience, router, store)

window.__loxic = { experience, ui, router, store }
