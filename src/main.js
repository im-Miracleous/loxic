import './style.css'
import Experience from './Experience/Experience.js'
import UIManager from './ui/UIManager.js'

const canvas = document.getElementById('webgl')
const experience = new Experience(canvas)
const ui = new UIManager(experience)

window.__loxic = { experience, ui }
