import * as THREE from 'three'
import { createMansionEnvironment } from '../environment/createMansionEnvironment.js'

export function createScene() {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x11131a)
  scene.fog = new THREE.Fog(0x11131a, 28, 55)

  const ambientLight = new THREE.HemisphereLight(0xffd8ad, 0x28201b, 0.55)
  scene.add(ambientLight)

  const keyLight = new THREE.DirectionalLight(0xffdfb0, 0.65)
  keyLight.position.set(-8, 16, 10)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(2048, 2048)
  keyLight.shadow.camera.left = -16
  keyLight.shadow.camera.right = 16
  keyLight.shadow.camera.top = 18
  keyLight.shadow.camera.bottom = -18
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 45
  keyLight.shadow.camera.updateProjectionMatrix()
  keyLight.shadow.bias = -0.0002
  scene.add(keyLight)

  scene.add(createMansionEnvironment())

  return scene
}
