import * as THREE from 'three'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'

const PLAYER_RADIUS = 0.3
const PLAYER_BODY_HEIGHT = 1.85
const CAMERA_EYE_HEIGHT = 1.7
const WALK_SPEED = 3.2
const SPRINT_SPEED = 5.2
const MOVE_ACCELERATION = 16
const STOP_DECELERATION = 20
const MAX_FRAME_DELTA = 0.1
const MAX_COLLISION_STEP = PLAYER_RADIUS * 0.5

const movementKeys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ShiftLeft',
  'ShiftRight',
])

export function createPlayerController(camera, domElement, collisionBoxes) {
  const controls = new PointerLockControls(camera, domElement)
  controls.pointerSpeed = 0.7
  controls.minPolarAngle = 0.65
  controls.maxPolarAngle = 2.49

  const activeCollisionBoxes = collisionBoxes.filter(
    (box) => box.minY < PLAYER_BODY_HEIGHT && box.maxY > 0,
  )
  const pressedKeys = new Set()
  const velocity = new THREE.Vector2()
  const targetVelocity = new THREE.Vector2()
  const forward = new THREE.Vector3()
  const right = new THREE.Vector3()
  const worldUp = new THREE.Vector3(0, 1, 0)
  const movement = new THREE.Vector3()

  function onKeyDown(event) {
    if (!movementKeys.has(event.code)) {
      return
    }

    event.preventDefault()
    pressedKeys.add(event.code)
  }

  function onKeyUp(event) {
    pressedKeys.delete(event.code)
  }

  function clearInput() {
    pressedKeys.clear()
    velocity.set(0, 0)
    targetVelocity.set(0, 0)
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', clearInput)
  controls.addEventListener('unlock', clearInput)

  function collidesAt(x, z) {
    return activeCollisionBoxes.some((box) => {
      const closestX = THREE.MathUtils.clamp(x, box.minX, box.maxX)
      const closestZ = THREE.MathUtils.clamp(z, box.minZ, box.maxZ)
      const distanceX = x - closestX
      const distanceZ = z - closestZ
      return distanceX * distanceX + distanceZ * distanceZ < PLAYER_RADIUS ** 2
    })
  }

  function moveWithCollisions(deltaX, deltaZ) {
    const largestStep = Math.max(Math.abs(deltaX), Math.abs(deltaZ))
    const steps = Math.max(1, Math.ceil(largestStep / MAX_COLLISION_STEP))
    const stepX = deltaX / steps
    const stepZ = deltaZ / steps

    for (let step = 0; step < steps; step += 1) {
      const nextX = camera.position.x + stepX
      if (!collidesAt(nextX, camera.position.z)) {
        camera.position.x = nextX
      } else {
        velocity.x = 0
      }

      const nextZ = camera.position.z + stepZ
      if (!collidesAt(camera.position.x, nextZ)) {
        camera.position.z = nextZ
      } else {
        velocity.y = 0
      }
    }
  }

  function update(deltaSeconds) {
    if (!controls.isLocked) {
      velocity.set(0, 0)
      return
    }

    const delta = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA)
    const forwardInput =
      Number(pressedKeys.has('KeyW')) - Number(pressedKeys.has('KeyS'))
    const rightInput =
      Number(pressedKeys.has('KeyD')) - Number(pressedKeys.has('KeyA'))

    controls.getDirection(forward)
    forward.y = 0
    forward.normalize()
    right.crossVectors(forward, worldUp).normalize()

    movement
      .set(0, 0, 0)
      .addScaledVector(forward, forwardInput)
      .addScaledVector(right, rightInput)

    const hasInput = movement.lengthSq() > 0
    if (hasInput) {
      movement.normalize()
    }

    const sprinting =
      pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight')
    const speed = sprinting ? SPRINT_SPEED : WALK_SPEED
    targetVelocity.set(movement.x * speed, movement.z * speed)

    const response = 1 - Math.exp(-(hasInput ? MOVE_ACCELERATION : STOP_DECELERATION) * delta)
    velocity.lerp(targetVelocity, response)

    moveWithCollisions(velocity.x * delta, velocity.y * delta)
    camera.position.y = CAMERA_EYE_HEIGHT
  }

  return {
    controls,
    lock: () => controls.lock(),
    update,
  }
}
