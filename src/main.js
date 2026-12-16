import './style.css'
import * as THREE from 'three'
import { createScene } from './core/createScene.js'
import { createRenderer } from './core/createRenderer.js'
import { getMansionCollisionBoxes } from './environment/createMansionEnvironment.js'
import { createPlayerController } from './player/createPlayerController.js'
import { createPlayerOverlay } from './UI/createPlayerOverlay.js'

const app = document.querySelector('#app')
const scene = createScene()
const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  100,
)

camera.position.set(0, 1.7, 8.5)
camera.lookAt(0, 1.7, 0)

const renderer = createRenderer()
app.append(renderer.domElement)

const mansion = scene.getObjectByName('Gothic Victorian Mansion')
if (!mansion) {
  throw new Error('The mansion environment is missing from the scene.')
}

const collisionBoxes = getMansionCollisionBoxes(mansion)
const player = createPlayerController(camera, renderer.domElement, collisionBoxes)
const overlay = createPlayerOverlay(app, () => player.lock())

player.controls.addEventListener('lock', () => overlay.setLocked(true))
player.controls.addEventListener('unlock', () => overlay.setLocked(false))

function resizeScene() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

const timer = new THREE.Timer()
timer.connect(document)

function animate(timestamp) {
  requestAnimationFrame(animate)
  timer.update(timestamp)
  player.update(timer.getDelta())
  renderer.render(scene, camera)
}

window.addEventListener('resize', resizeScene)
resizeScene()
animate()
