import * as THREE from 'three'
import { createMansionMaterials } from './createMansionMaterials.js'

const WALL_HEIGHT = 4.2
const WALL_THICKNESS = 0.24
const CORRIDOR_HALF_WIDTH = 2.3
const ROOM_HALF_WIDTH = 10.3
const FLOOR_THICKNESS = 0.18
const CEILING_HEIGHT = WALL_HEIGHT + FLOOR_THICKNESS / 2

const rooms = [
  { name: 'Library', x: -6.3, z: -7, width: 8, depth: 6, side: 'left' },
  { name: 'Bedroom', x: 6.3, z: -7, width: 8, depth: 6, side: 'right' },
  { name: 'Dining Room', x: -6.3, z: 1, width: 8, depth: 6, side: 'left' },
  { name: 'Study Room', x: 6.3, z: 1, width: 8, depth: 6, side: 'right' },
]

function addBox(parent, geometry, material, position, size, name, blocksMovement = false) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(position.x, position.y, position.z)
  mesh.scale.set(size.width, size.height, size.depth)
  mesh.name = name
  mesh.userData.blocksMovement = blocksMovement
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function addFloorAndCeiling(group, geometry, materials, bounds, name) {
  const centerX = (bounds.minX + bounds.maxX) / 2
  const centerZ = (bounds.minZ + bounds.maxZ) / 2
  const width = bounds.maxX - bounds.minX
  const depth = bounds.maxZ - bounds.minZ

  addBox(
    group,
    geometry,
    materials.floor[name],
    { x: centerX, y: -FLOOR_THICKNESS / 2, z: centerZ },
    { width, height: FLOOR_THICKNESS, depth },
    `${name} floor`,
  )
  addBox(
    group,
    geometry,
    materials.ceiling,
    { x: centerX, y: CEILING_HEIGHT, z: centerZ },
    { width, height: FLOOR_THICKNESS, depth },
    `${name} ceiling`,
  )
}

function addLinearBox(
  parent,
  geometry,
  material,
  axis,
  plane,
  face,
  start,
  end,
  y,
  height,
  normalThickness,
  name,
) {
  const normalOffset = WALL_THICKNESS / 2 + normalThickness / 2 - 0.003
  const position =
    axis === 'z'
      ? { x: plane + face * normalOffset, y, z: (start + end) / 2 }
      : { x: (start + end) / 2, y, z: plane + face * normalOffset }
  const size =
    axis === 'z'
      ? { width: normalThickness, height, depth: end - start }
      : { width: end - start, height, depth: normalThickness }

  return addBox(parent, geometry, material, position, size, name)
}

function addWainscoting(
  parent,
  geometry,
  materials,
  axis,
  plane,
  face,
  start,
  end,
  style,
) {
  if (end - start < 0.35) {
    return
  }

  const paneling = materials.paneling[style]
  const length = end - start
  addLinearBox(
    parent,
    geometry,
    paneling,
    axis,
    plane,
    face,
    start,
    end,
    0.58,
    1.08,
    0.05,
    'Textured wooden wainscot',
  )

  for (const rail of [
    { y: 0.13, height: 0.24, thickness: 0.1 },
    { y: 0.54, height: 0.1, thickness: 0.08 },
    { y: 1.12, height: 0.14, thickness: 0.12 },
  ]) {
    addLinearBox(
      parent,
      geometry,
      materials.trim,
      axis,
      plane,
      face,
      start,
      end,
      rail.y,
      rail.height,
      rail.thickness,
      'Wainscot molding',
    )
  }

  const panelCount = Math.max(1, Math.floor(length / 1.15))
  for (let panel = 1; panel < panelCount; panel += 1) {
    const position = start + (length * panel) / panelCount
    addLinearBox(
      parent,
      geometry,
      materials.trim,
      axis,
      plane,
      face,
      position - 0.045,
      position + 0.045,
      0.59,
      0.82,
      0.085,
      'Wainscot stile',
    )
  }
}

function addCornice(parent, geometry, materials, axis, plane, face, start, end) {
  for (const molding of [
    { y: 3.88, height: 0.14, thickness: 0.12 },
    { y: 4.08, height: 0.08, thickness: 0.18 },
  ]) {
    addLinearBox(
      parent,
      geometry,
      materials.trim,
      axis,
      plane,
      face,
      start,
      end,
      molding.y,
      molding.height,
      molding.thickness,
      'Ceiling cornice',
    )
  }
}

function addSideWallWithDoorways(
  group,
  geometry,
  materials,
  x,
  minZ,
  maxZ,
  doorCenters,
) {
  const openingWidth = 1.55
  const doorHeight = 2.35
  const corridorWallpaper = materials.wallpaper['Central Corridor']
  const side = x < 0 ? 'left' : 'right'
  const sideRooms = rooms.filter((room) => room.side === side)
  const openings = doorCenters.map((center) => ({
    center,
    start: center - openingWidth / 2,
    end: center + openingWidth / 2,
  }))
  const boundaries = new Set([minZ, maxZ])

  for (const room of sideRooms) {
    boundaries.add(room.z - room.depth / 2)
    boundaries.add(room.z + room.depth / 2)
  }
  for (const opening of openings) {
    boundaries.add(opening.start)
    boundaries.add(opening.end)
  }

  const points = [...boundaries].sort((a, b) => a - b)
  const corridorFace = x < 0 ? 1 : -1

  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index]
    const end = points[index + 1]
    const center = (start + end) / 2
    const opening = openings.find(
      (candidate) =>
        Math.abs(candidate.start - start) < 0.001 &&
        Math.abs(candidate.end - end) < 0.001,
    )
    const adjacentRoom = sideRooms.find(
      (room) => center > room.z - room.depth / 2 && center < room.z + room.depth / 2,
    )
    const roomWallpaper = adjacentRoom
      ? materials.wallpaper[adjacentRoom.name]
      : corridorWallpaper
    const faceMaterials =
      x < 0
        ? [corridorWallpaper, roomWallpaper, corridorWallpaper, corridorWallpaper, corridorWallpaper, corridorWallpaper]
        : [roomWallpaper, corridorWallpaper, corridorWallpaper, corridorWallpaper, corridorWallpaper, corridorWallpaper]

    if (opening) {
      addBox(
        group,
        geometry,
        faceMaterials,
        { x, y: (WALL_HEIGHT + doorHeight) / 2, z: center },
        { width: WALL_THICKNESS, height: WALL_HEIGHT - doorHeight, depth: openingWidth },
        'Doorway lintel',
        true,
      )
      addSideDoorFrame(group, geometry, materials, x, center, openingWidth, doorHeight)
    } else {
      addBox(
        group,
        geometry,
        faceMaterials,
        { x, y: WALL_HEIGHT / 2, z: center },
        { width: WALL_THICKNESS, height: WALL_HEIGHT, depth: end - start },
        'Corridor side wall',
        true,
      )
    }

    for (const face of [-1, 1]) {
      const style =
        face === corridorFace
          ? 'Central Corridor'
          : adjacentRoom?.name ?? 'Central Corridor'
      if (!opening) {
        addWainscoting(group, geometry, materials, 'z', x, face, start, end, style)
      }
      addCornice(group, geometry, materials, 'z', x, face, start, end)
    }
  }
}

function addSideDoorFrame(group, geometry, materials, x, z, openingWidth, doorHeight) {
  const trimWidth = 0.13
  const material = materials.trim

  for (const side of [-1, 1]) {
    addBox(
      group,
      geometry,
      material,
      { x, y: doorHeight / 2, z: z + side * (openingWidth / 2 + trimWidth / 2) },
      { width: WALL_THICKNESS * 1.3, height: doorHeight, depth: trimWidth },
      'Room doorway trim',
      true,
    )
  }

  addBox(
    group,
    geometry,
    material,
    { x, y: doorHeight + trimWidth / 2, z },
    {
      width: WALL_THICKNESS * 1.3,
      height: trimWidth,
      depth: openingWidth + trimWidth * 2,
    },
    'Room doorway trim',
    true,
  )

  addGothicDoorArch(group, geometry, material, x, z, openingWidth, doorHeight)
}

function addGothicDoorArch(group, geometry, material, x, z, openingWidth, springHeight) {
  const apexHeight = 3.2
  const halfWidth = openingWidth / 2
  const beamLength = Math.hypot(halfWidth, apexHeight - springHeight)
  const archAngle = Math.atan2(halfWidth, apexHeight - springHeight)
  const corridorFaceX = x + (x < 0 ? 1 : -1) * (WALL_THICKNESS / 2 + 0.035)

  for (const side of [-1, 1]) {
    const beam = addBox(
      group,
      geometry,
      material,
      {
        x: corridorFaceX,
        y: (springHeight + apexHeight) / 2,
        z: z + side * halfWidth / 2,
      },
      { width: 0.1, height: beamLength, depth: 0.09 },
      'Gothic doorway arch',
    )
    beam.rotation.x = side < 0 ? archAngle : -archAngle
  }
}

function addWallAlongX(
  group,
  geometry,
  materials,
  z,
  minX,
  maxX,
  openingWidth = 0,
  openingHeight = WALL_HEIGHT,
  style = 'Entrance Hall',
) {
  const material = materials.wallpaper[style]
  const decorate = (start, end) => {
    for (const face of [-1, 1]) {
      addWainscoting(
        group,
        geometry,
        materials,
        'x',
        z,
        face,
        start,
        end,
        style,
      )
      addCornice(group, geometry, materials, 'x', z, face, start, end)
    }
  }

  if (openingWidth === 0) {
    addBox(
      group,
      geometry,
      material,
      { x: (minX + maxX) / 2, y: WALL_HEIGHT / 2, z },
      { width: maxX - minX, height: WALL_HEIGHT, depth: WALL_THICKNESS },
      'Mansion wall',
      true,
    )
    decorate(minX, maxX)
    return
  }

  const sideLength = (maxX - minX - openingWidth) / 2
  const openingStart = (minX + maxX - openingWidth) / 2
  const openingEnd = openingStart + openingWidth

  addBox(
    group,
    geometry,
    material,
    { x: minX + sideLength / 2, y: WALL_HEIGHT / 2, z },
    { width: sideLength, height: WALL_HEIGHT, depth: WALL_THICKNESS },
    'Mansion wall beside doorway',
    true,
  )
  addBox(
    group,
    geometry,
    material,
    { x: openingEnd + sideLength / 2, y: WALL_HEIGHT / 2, z },
    { width: sideLength, height: WALL_HEIGHT, depth: WALL_THICKNESS },
    'Mansion wall beside doorway',
    true,
  )
  decorate(minX, minX + sideLength)
  decorate(openingEnd, maxX)
  if (openingHeight < WALL_HEIGHT) {
    addBox(
      group,
      geometry,
      material,
      { x: 0, y: (WALL_HEIGHT + openingHeight) / 2, z },
      {
        width: openingWidth,
        height: WALL_HEIGHT - openingHeight,
        depth: WALL_THICKNESS,
      },
      'Main doorway lintel',
      true,
    )
    for (const face of [-1, 1]) {
      addCornice(
        group,
        geometry,
        materials,
        'x',
        z,
        face,
        openingStart,
        openingEnd,
      )
    }
  }
}

function addRoomWalls(group, geometry, materials, room) {
  const outerX = room.side === 'left' ? -ROOM_HALF_WIDTH : ROOM_HALF_WIDTH
  const minZ = room.z - room.depth / 2
  const maxZ = room.z + room.depth / 2
  const wallMaterial = materials.wallpaper[room.name]
  const interiorFace = room.side === 'left' ? 1 : -1

  addBox(
    group,
    geometry,
    wallMaterial,
    { x: outerX, y: WALL_HEIGHT / 2, z: room.z },
    { width: WALL_THICKNESS, height: WALL_HEIGHT, depth: room.depth },
    `${room.name} outer wall`,
    true,
  )
  addWainscoting(
    group,
    geometry,
    materials,
    'z',
    outerX,
    interiorFace,
    minZ,
    maxZ,
    room.name,
  )
  addCornice(group, geometry, materials, 'z', outerX, interiorFace, minZ, maxZ)

  // The entrance-hall partition closes the south end of the near rooms.
  const endWalls = room.z < 0 ? [minZ, maxZ] : [minZ]
  for (const z of endWalls) {
    addBox(
      group,
      geometry,
      wallMaterial,
      { x: room.x, y: WALL_HEIGHT / 2, z },
      { width: room.width, height: WALL_HEIGHT, depth: WALL_THICKNESS },
      `${room.name} end wall`,
      true,
    )
    const face = z === minZ ? 1 : -1
    addWainscoting(
      group,
      geometry,
      materials,
      'x',
      z,
      face,
      room.x - room.width / 2,
      room.x + room.width / 2,
      room.name,
    )
    addCornice(
      group,
      geometry,
      materials,
      'x',
      z,
      face,
      room.x - room.width / 2,
      room.x + room.width / 2,
    )
  }
}

function addMainExitDoor(
  group,
  boxGeometry,
  sphereGeometry,
  torusGeometry,
  materials,
) {
  const doorWidth = 2.7
  const doorHeight = 3.1
  const wallZ = 11
  const doorZ = wallZ - WALL_THICKNESS / 2

  addWallAlongX(group, boxGeometry, materials, wallZ, -5.5, 5.5, 2.9, doorHeight)

  for (const side of [-1, 1]) {
    addBox(
      group,
      boxGeometry,
      materials.trim,
      { x: side * (doorWidth / 2 + 0.1), y: doorHeight / 2, z: doorZ },
      { width: 0.16, height: doorHeight, depth: 0.32 },
      'Main exit door frame',
      true,
    )
  }
  addBox(
    group,
    boxGeometry,
    materials.trim,
    { x: 0, y: doorHeight + 0.08, z: doorZ },
    { width: doorWidth + 0.32, height: 0.16, depth: 0.32 },
    'Main exit door frame',
    true,
  )

  addBox(
    group,
    boxGeometry,
    materials.door,
    { x: 0, y: doorHeight / 2, z: doorZ },
    { width: doorWidth, height: doorHeight, depth: 0.2 },
    'Large main exit door',
    true,
  )

  for (const x of [-0.62, 0.62]) {
    for (const y of [0.65, 1.55, 2.45]) {
      addBox(
        group,
        boxGeometry,
        materials.doorPanel,
        { x, y, z: doorZ - 0.11 },
        { width: 0.72, height: 0.64, depth: 0.06 },
        'Raised door panel',
        true,
      )
    }
  }

  const knob = new THREE.Mesh(sphereGeometry, materials.brass)
  knob.scale.setScalar(0.09 / 0.16)
  knob.position.set(0.94, 1.05, doorZ - 0.2)
  knob.name = 'Main exit door knob'
  knob.castShadow = true
  group.add(knob)

  const knobRosette = new THREE.Mesh(torusGeometry, materials.brass)
  knobRosette.position.set(0.94, 1.05, doorZ - 0.22)
  knobRosette.name = 'Aged brass door rosette'
  group.add(knobRosette)

  const doorKnocker = new THREE.Mesh(torusGeometry, materials.brass)
  doorKnocker.position.set(0, 2.62, doorZ - 0.16)
  doorKnocker.scale.setScalar(1.25)
  doorKnocker.name = 'Aged brass door knocker'
  group.add(doorKnocker)

  for (const y of [0.48, 1.55, 2.62]) {
    addBox(
      group,
      boxGeometry,
      materials.brass,
      { x: -1.24, y, z: doorZ - 0.15 },
      { width: 0.08, height: 0.28, depth: 0.05 },
      'Aged brass door hinge',
    )
  }

  for (const x of [-1.12, 1.12]) {
    for (const y of [0.36, 1.35, 2.34, 2.83]) {
      const stud = new THREE.Mesh(sphereGeometry, materials.brass)
      stud.scale.setScalar(0.026 / 0.16)
      stud.position.set(x, y, doorZ - 0.16)
      stud.name = 'Aged brass door stud'
      group.add(stud)
    }
  }

  addGothicMainArch(group, boxGeometry, sphereGeometry, materials.trim, wallZ)
}

function addGothicMainArch(group, geometry, sphereGeometry, material, wallZ) {
  const halfWidth = 1.48
  const springHeight = 3.13
  const apexHeight = 3.86
  const beamLength = Math.hypot(halfWidth, apexHeight - springHeight)
  const angle = Math.atan2(halfWidth, apexHeight - springHeight)
  const doorFaceZ = wallZ - WALL_THICKNESS / 2 - 0.04

  for (const side of [-1, 1]) {
    const beam = addBox(
      group,
      geometry,
      material,
      {
        x: side * halfWidth / 2,
        y: (springHeight + apexHeight) / 2,
        z: doorFaceZ,
      },
      { width: beamLength, height: 0.11, depth: 0.09 },
      'Gothic main-door arch',
    )
    beam.rotation.z = side < 0 ? angle : -angle
  }

  const apex = new THREE.Mesh(sphereGeometry, material)
  apex.scale.setScalar(0.075 / 0.16)
  apex.position.set(0, apexHeight, doorFaceZ)
  apex.name = 'Gothic door arch finial'
  group.add(apex)
}

function addWallSconce(
  group,
  boxGeometry,
  candleGeometry,
  flameGeometry,
  materials,
  axis,
  plane,
  along,
  face,
  intensity,
) {
  const onSideWall = axis === 'z'
  const platePosition = onSideWall
    ? { x: plane + face * 0.15, y: 2.57, z: along }
    : { x: along, y: 2.57, z: plane + face * 0.15 }
  const armPosition = onSideWall
    ? { x: plane + face * 0.25, y: 2.51, z: along }
    : { x: along, y: 2.51, z: plane + face * 0.25 }
  const candlePosition = onSideWall
    ? { x: plane + face * 0.36, y: 2.78, z: along }
    : { x: along, y: 2.78, z: plane + face * 0.36 }
  const flamePosition = { ...candlePosition, y: 3.02 }
  const lightPosition = { ...candlePosition, y: 3 }

  addBox(
    group,
    boxGeometry,
    materials.brass,
    platePosition,
    onSideWall
      ? { width: 0.07, height: 0.48, depth: 0.28 }
      : { width: 0.28, height: 0.48, depth: 0.07 },
    'Victorian sconce backplate',
  )
  addBox(
    group,
    boxGeometry,
    materials.brass,
    armPosition,
    onSideWall
      ? { width: 0.25, height: 0.07, depth: 0.07 }
      : { width: 0.07, height: 0.07, depth: 0.25 },
    'Victorian sconce arm',
  )

  const candle = new THREE.Mesh(candleGeometry, materials.candle)
  candle.position.copy(candlePosition)
  candle.name = 'Wax candle'
  group.add(candle)

  const flame = new THREE.Mesh(flameGeometry, materials.flame)
  flame.position.copy(flamePosition)
  flame.name = 'Candle flame'
  group.add(flame)

  const light = new THREE.PointLight(0xffd4a3, intensity, 9, 2)
  light.position.copy(lightPosition)
  group.add(light)
}

export function createMansionEnvironment() {
  const mansion = new THREE.Group()
  mansion.name = 'Gothic Victorian Mansion'

  // A shared box geometry keeps the repeated architectural pieces lightweight.
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1)
  const sphereGeometry = new THREE.SphereGeometry(0.16, 12, 8)
  const doorHardwareGeometry = new THREE.TorusGeometry(0.13, 0.018, 8, 24)
  const candleGeometry = new THREE.CylinderGeometry(0.055, 0.07, 0.32, 10)
  const flameGeometry = new THREE.ConeGeometry(0.045, 0.14, 8)
  const materials = createMansionMaterials()

  const hall = new THREE.Group()
  hall.name = 'Entrance Hall'
  mansion.add(hall)
  addFloorAndCeiling(
    hall,
    boxGeometry,
    materials,
    { minX: -5.5, maxX: 5.5, minZ: 4, maxZ: 11 },
    'Entrance Hall',
  )

  for (const x of [-5.5, 5.5]) {
    addBox(
      hall,
      boxGeometry,
      materials.wallpaper['Entrance Hall'],
      { x, y: WALL_HEIGHT / 2, z: 7.5 },
      { width: WALL_THICKNESS, height: WALL_HEIGHT, depth: 7 },
      'Entrance Hall side wall',
      true,
    )
    const face = x < 0 ? 1 : -1
    addWainscoting(hall, boxGeometry, materials, 'z', x, face, 4, 11, 'Entrance Hall')
    addCornice(hall, boxGeometry, materials, 'z', x, face, 4, 11)
  }

  const corridor = new THREE.Group()
  corridor.name = 'Central Corridor'
  mansion.add(corridor)
  addFloorAndCeiling(
    corridor,
    boxGeometry,
    materials,
    {
      minX: -CORRIDOR_HALF_WIDTH,
      maxX: CORRIDOR_HALF_WIDTH,
      minZ: -14,
      maxZ: 4,
    },
    'Central Corridor',
  )

  const roomOpenings = [1, -7]
  for (const x of [-CORRIDOR_HALF_WIDTH, CORRIDOR_HALF_WIDTH]) {
    addSideWallWithDoorways(
      corridor,
      boxGeometry,
      materials,
      x,
      -14,
      4,
      roomOpenings,
    )
  }

  addBox(
    corridor,
    boxGeometry,
    materials.carpet,
    { x: 0, y: 0.025, z: -5 },
    { width: 1.75, height: 0.04, depth: 17.7 },
    'Aged burgundy corridor runner',
  )

  addWallAlongX(
    corridor,
    boxGeometry,
    materials,
    4,
    -ROOM_HALF_WIDTH,
    ROOM_HALF_WIDTH,
    CORRIDOR_HALF_WIDTH * 2,
    WALL_HEIGHT,
    'Entrance Hall',
  )
  addWallAlongX(
    corridor,
    boxGeometry,
    materials,
    -14,
    -CORRIDOR_HALF_WIDTH,
    CORRIDOR_HALF_WIDTH,
    0,
    WALL_HEIGHT,
    'Central Corridor',
  )

  for (const room of rooms) {
    const roomGroup = new THREE.Group()
    roomGroup.name = room.name
    mansion.add(roomGroup)
    addFloorAndCeiling(
      roomGroup,
      boxGeometry,
      materials,
      {
        minX: room.x - room.width / 2,
        maxX: room.x + room.width / 2,
        minZ: room.z - room.depth / 2,
        maxZ: room.z + room.depth / 2,
      },
      room.name,
    )
    addRoomWalls(roomGroup, boxGeometry, materials, room)
  }

  addMainExitDoor(hall, boxGeometry, sphereGeometry, doorHardwareGeometry, materials)

  for (const x of [-5.5, 5.5]) {
    const face = x < 0 ? 1 : -1
    for (const z of [6.3, 9.3]) {
      addWallSconce(
        mansion,
        boxGeometry,
        candleGeometry,
        flameGeometry,
        materials,
        'z',
        x,
        z,
        face,
        17,
      )
    }
  }

  for (const x of [-3.6, 3.6]) {
    addWallSconce(
      mansion,
      boxGeometry,
      candleGeometry,
      flameGeometry,
      materials,
      'x',
      11,
      x,
      -1,
      17,
    )
  }

  for (const x of [-CORRIDOR_HALF_WIDTH, CORRIDOR_HALF_WIDTH]) {
    const face = x < 0 ? 1 : -1
    for (const z of [2.7, -3.1, -11.3]) {
      addWallSconce(
        mansion,
        boxGeometry,
        candleGeometry,
        flameGeometry,
        materials,
        'z',
        x,
        z,
        face,
        14,
      )
    }
  }

  for (const room of rooms) {
    const outerX = room.side === 'left' ? -ROOM_HALF_WIDTH : ROOM_HALF_WIDTH
    const face = room.side === 'left' ? 1 : -1
    addWallSconce(
      mansion,
      boxGeometry,
      candleGeometry,
      flameGeometry,
      materials,
      'z',
      outerX,
      room.z,
      face,
      17,
    )
  }

  return mansion
}

export function getMansionCollisionBoxes(mansion) {
  mansion.updateMatrixWorld(true)

  const collisionBoxes = []
  mansion.traverse((object) => {
    if (!object.isMesh || !object.userData.blocksMovement) {
      return
    }

    const bounds = new THREE.Box3().setFromObject(object)
    collisionBoxes.push({
      minX: bounds.min.x,
      maxX: bounds.max.x,
      minY: bounds.min.y,
      maxY: bounds.max.y,
      minZ: bounds.min.z,
      maxZ: bounds.max.z,
    })
  })

  return collisionBoxes
}
