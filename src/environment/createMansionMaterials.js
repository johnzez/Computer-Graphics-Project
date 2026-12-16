import * as THREE from 'three'

const TEXTURE_SIZE = 512
const roomWallColors = {
  'Entrance Hall': { base: '#282522', motif: '#594b3b', accent: '#816b49' },
  'Central Corridor': { base: '#292624', motif: '#51473d', accent: '#756148' },
  Library: { base: '#14231e', motif: '#355044', accent: '#66774e' },
  Bedroom: { base: '#38242b', motif: '#614047', accent: '#89616a' },
  'Dining Room': { base: '#382523', motif: '#65443a', accent: '#947052' },
  'Study Room': { base: '#252a23', motif: '#46503d', accent: '#796349' },
}

function createCanvas(width = TEXTURE_SIZE, height = TEXTURE_SIZE) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function seededRandom(seed) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

function createCanvasTexture(canvas, colorTexture = false) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 4
  texture.colorSpace = colorTexture ? THREE.SRGBColorSpace : THREE.NoColorSpace
  return texture
}

function createNormalCanvas(heightCanvas, strength = 3) {
  const normalCanvas = createCanvas(heightCanvas.width, heightCanvas.height)
  const heightContext = heightCanvas.getContext('2d')
  const normalContext = normalCanvas.getContext('2d')
  const heightData = heightContext.getImageData(
    0,
    0,
    heightCanvas.width,
    heightCanvas.height,
  )
  const normalData = normalContext.createImageData(
    heightCanvas.width,
    heightCanvas.height,
  )
  const { width, height } = heightCanvas

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      const left = heightData.data[(y * width + (x - 1 + width) % width) * 4]
      const right = heightData.data[(y * width + (x + 1) % width) * 4]
      const above = heightData.data[(((y - 1 + height) % height) * width + x) * 4]
      const below = heightData.data[(((y + 1) % height) * width + x) * 4]
      let normalX = (left - right) / 255 * strength
      let normalY = (above - below) / 255 * strength
      let normalZ = 1
      const length = Math.hypot(normalX, normalY, normalZ)
      normalX /= length
      normalY /= length
      normalZ /= length

      normalData.data[index] = (normalX * 0.5 + 0.5) * 255
      normalData.data[index + 1] = (normalY * 0.5 + 0.5) * 255
      normalData.data[index + 2] = (normalZ * 0.5 + 0.5) * 255
      normalData.data[index + 3] = 255
    }
  }

  normalContext.putImageData(normalData, 0, 0)
  return normalCanvas
}

function createTextureSet(colorCanvas, heightCanvas, normalStrength) {
  return {
    map: createCanvasTexture(colorCanvas, true),
    bumpMap: createCanvasTexture(heightCanvas),
    normalMap: createCanvasTexture(createNormalCanvas(heightCanvas, normalStrength)),
  }
}

function drawWoodGrain(colorCanvas, heightCanvas, seed = 41) {
  const colorContext = colorCanvas.getContext('2d')
  const heightContext = heightCanvas.getContext('2d')
  const random = seededRandom(seed)
  const woodColors = ['#34251c', '#443024', '#503a2a', '#5a402e', '#614732']

  for (let row = 0; row < 8; row += 1) {
    const top = row * 64
    const shade = Math.floor(106 + random() * 38)
    colorContext.fillStyle = woodColors[Math.floor(random() * woodColors.length)]
    colorContext.fillRect(0, top, TEXTURE_SIZE, 64)
    heightContext.fillStyle = `rgb(${shade}, ${shade}, ${shade})`
    heightContext.fillRect(0, top, TEXTURE_SIZE, 64)

    colorContext.strokeStyle = 'rgba(14, 8, 5, 0.8)'
    heightContext.strokeStyle = 'rgb(62, 62, 62)'
    colorContext.lineWidth = 2
    heightContext.lineWidth = 2
    colorContext.beginPath()
    heightContext.beginPath()
    colorContext.moveTo(0, top + 0.5)
    heightContext.moveTo(0, top + 0.5)
    colorContext.lineTo(TEXTURE_SIZE, top + 0.5)
    heightContext.lineTo(TEXTURE_SIZE, top + 0.5)
    colorContext.stroke()
    heightContext.stroke()

    for (let grain = 0; grain < 10; grain += 1) {
      const y = top + 5 + random() * 54
      const offset = (random() - 0.5) * 12
      colorContext.beginPath()
      colorContext.moveTo(0, y)
      colorContext.bezierCurveTo(160, y + offset, 340, y - offset, TEXTURE_SIZE, y)
      colorContext.strokeStyle = 'rgba(202, 158, 111, 0.10)'
      colorContext.lineWidth = 1 + random() * 2
      colorContext.stroke()

      heightContext.beginPath()
      heightContext.moveTo(0, y)
      heightContext.bezierCurveTo(160, y + offset, 340, y - offset, TEXTURE_SIZE, y)
      heightContext.strokeStyle = 'rgb(178, 178, 178)'
      heightContext.lineWidth = 1
      heightContext.stroke()
    }
  }
}

function drawPaneling(colorCanvas, heightCanvas, woodCanvas) {
  const colorContext = colorCanvas.getContext('2d')
  const heightContext = heightCanvas.getContext('2d')
  colorContext.drawImage(woodCanvas, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
  heightContext.fillStyle = 'rgb(125, 125, 125)'
  heightContext.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)

  for (let column = 0; column < 8; column += 1) {
    const x = column * 64
    colorContext.strokeStyle = 'rgba(17, 10, 7, 0.9)'
    colorContext.lineWidth = 5
    colorContext.strokeRect(x + 5, 14, 54, 228)
    colorContext.strokeStyle = 'rgba(192, 150, 103, 0.42)'
    colorContext.lineWidth = 2
    colorContext.strokeRect(x + 9, 18, 46, 220)
    colorContext.strokeStyle = 'rgba(20, 12, 8, 0.75)'
    colorContext.lineWidth = 2
    colorContext.strokeRect(x + 14, 26, 36, 204)

    heightContext.strokeStyle = 'rgb(66, 66, 66)'
    heightContext.lineWidth = 5
    heightContext.strokeRect(x + 5, 14, 54, 228)
    heightContext.strokeStyle = 'rgb(180, 180, 180)'
    heightContext.lineWidth = 2
    heightContext.strokeRect(x + 9, 18, 46, 220)
    heightContext.strokeStyle = 'rgb(78, 78, 78)'
    heightContext.lineWidth = 2
    heightContext.strokeRect(x + 14, 26, 36, 204)
  }
}

function drawParquet(colorCanvas, heightCanvas) {
  const colorContext = colorCanvas.getContext('2d')
  const heightContext = heightCanvas.getContext('2d')
  const random = seededRandom(73)
  const woodColors = ['#39291f', '#4b3527', '#563e2d', '#624832', '#72533a']
  const cellSize = 64
  const plankWidth = cellSize / 4

  for (let row = 0; row < TEXTURE_SIZE / cellSize; row += 1) {
    for (let column = 0; column < TEXTURE_SIZE / cellSize; column += 1) {
      const x = column * cellSize
      const y = row * cellSize
      const horizontal = (row + column) % 2 === 0

      for (let plank = 0; plank < 4; plank += 1) {
        const shade = Math.floor(105 + random() * 42)
        const color = woodColors[Math.floor(random() * woodColors.length)]
        const board = horizontal
          ? { x, y: y + plank * plankWidth, width: cellSize, height: plankWidth }
          : { x: x + plank * plankWidth, y, width: plankWidth, height: cellSize }

        colorContext.fillStyle = color
        colorContext.fillRect(board.x, board.y, board.width, board.height)
        heightContext.fillStyle = `rgb(${shade}, ${shade}, ${shade})`
        heightContext.fillRect(board.x, board.y, board.width, board.height)

        for (let grain = 0; grain < 3; grain += 1) {
          colorContext.beginPath()
          heightContext.beginPath()
          if (horizontal) {
            const lineY = board.y + 3 + grain * 4
            colorContext.moveTo(board.x + 3, lineY)
            colorContext.lineTo(board.x + board.width - 3, lineY + random() * 2)
            heightContext.moveTo(board.x + 3, lineY)
            heightContext.lineTo(board.x + board.width - 3, lineY + random() * 2)
          } else {
            const lineX = board.x + 3 + grain * 4
            colorContext.moveTo(lineX, board.y + 3)
            colorContext.lineTo(lineX + random() * 2, board.y + board.height - 3)
            heightContext.moveTo(lineX, board.y + 3)
            heightContext.lineTo(lineX + random() * 2, board.y + board.height - 3)
          }
          colorContext.strokeStyle = 'rgba(221, 175, 125, 0.10)'
          colorContext.lineWidth = 1
          colorContext.stroke()
          heightContext.strokeStyle = 'rgb(177, 177, 177)'
          heightContext.lineWidth = 1
          heightContext.stroke()
        }
      }
    }
  }

  colorContext.strokeStyle = 'rgba(14, 9, 6, 0.92)'
  heightContext.strokeStyle = 'rgb(58, 58, 58)'
  colorContext.lineWidth = 3
  heightContext.lineWidth = 3
  for (let seam = 0; seam <= TEXTURE_SIZE; seam += cellSize) {
    colorContext.beginPath()
    colorContext.moveTo(seam, 0)
    colorContext.lineTo(seam, TEXTURE_SIZE)
    colorContext.moveTo(0, seam)
    colorContext.lineTo(TEXTURE_SIZE, seam)
    colorContext.stroke()
    heightContext.beginPath()
    heightContext.moveTo(seam, 0)
    heightContext.lineTo(seam, TEXTURE_SIZE)
    heightContext.moveTo(0, seam)
    heightContext.lineTo(TEXTURE_SIZE, seam)
    heightContext.stroke()
  }
}

function drawDamaskMotif(context, x, y, color, accent) {
  context.save()
  context.translate(x, y)
  context.strokeStyle = color
  context.fillStyle = accent
  context.lineWidth = 1.4
  context.beginPath()
  context.moveTo(0, -20)
  context.bezierCurveTo(-17, -11, -13, -2, 0, 0)
  context.bezierCurveTo(13, 2, 17, 11, 0, 20)
  context.bezierCurveTo(17, 11, 13, 2, 0, 0)
  context.bezierCurveTo(-13, -2, -17, -11, 0, -20)
  context.stroke()

  for (const direction of [-1, 1]) {
    context.beginPath()
    context.ellipse(direction * 8, 0, 4, 8, direction * 0.45, 0, Math.PI * 2)
    context.stroke()
  }

  context.beginPath()
  context.arc(0, 0, 3, 0, Math.PI * 2)
  context.fill()
  context.restore()
}

function drawWallpaper(colorCanvas, palette) {
  const colorContext = colorCanvas.getContext('2d')
  const random = seededRandom(101)

  colorContext.fillStyle = palette.base
  colorContext.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)

  for (let y = 32; y < TEXTURE_SIZE; y += 64) {
    for (let x = 32; x < TEXTURE_SIZE; x += 64) {
      drawDamaskMotif(colorContext, x, y, palette.motif, palette.accent)
    }
  }

  for (let fiber = 0; fiber < 1800; fiber += 1) {
    const x = random() * TEXTURE_SIZE
    const y = random() * TEXTURE_SIZE
    const length = 2 + random() * 7
    colorContext.strokeStyle = 'rgba(225, 214, 188, 0.035)'
    colorContext.lineWidth = 1
    colorContext.beginPath()
    colorContext.moveTo(x, y)
    colorContext.lineTo(x + length, y + (random() - 0.5) * 2)
    colorContext.stroke()
  }
}

function drawCarpet(colorCanvas, heightCanvas) {
  const colorContext = colorCanvas.getContext('2d')
  const heightContext = heightCanvas.getContext('2d')
  const random = seededRandom(211)
  colorContext.fillStyle = '#351b24'
  colorContext.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
  heightContext.fillStyle = 'rgb(118, 118, 118)'
  heightContext.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)

  for (const inset of [18, 30, 44]) {
    colorContext.strokeStyle = inset === 30 ? '#9a7956' : '#60434a'
    heightContext.strokeStyle = inset === 30 ? 'rgb(180, 180, 180)' : 'rgb(142, 142, 142)'
    colorContext.lineWidth = inset === 30 ? 3 : 2
    heightContext.lineWidth = colorContext.lineWidth
    colorContext.strokeRect(inset, inset, TEXTURE_SIZE - inset * 2, TEXTURE_SIZE - inset * 2)
    heightContext.strokeRect(inset, inset, TEXTURE_SIZE - inset * 2, TEXTURE_SIZE - inset * 2)
  }

  for (let y = 64; y < TEXTURE_SIZE; y += 128) {
    for (const x of [128, 256, 384]) {
      const radius = 19 + random() * 3
      colorContext.strokeStyle = '#98714d'
      heightContext.strokeStyle = 'rgb(184, 184, 184)'
      colorContext.lineWidth = 2
      heightContext.lineWidth = 2
      colorContext.beginPath()
      colorContext.ellipse(x, y, radius, radius * 0.65, 0, 0, Math.PI * 2)
      colorContext.stroke()
      heightContext.beginPath()
      heightContext.ellipse(x, y, radius, radius * 0.65, 0, 0, Math.PI * 2)
      heightContext.stroke()
      drawDamaskMotif(colorContext, x, y, '#a5805d', '#74434a')
      drawDamaskMotif(heightContext, x, y, 'rgb(176, 176, 176)', 'rgb(147, 147, 147)')
    }
  }

  for (let fiber = 0; fiber < 2400; fiber += 1) {
    const x = random() * TEXTURE_SIZE
    const y = random() * TEXTURE_SIZE
    colorContext.fillStyle = random() > 0.5 ? 'rgba(220, 193, 159, 0.08)' : 'rgba(5, 4, 5, 0.1)'
    colorContext.fillRect(x, y, 1, 2)
  }
}

function createMappedMaterial(textures, options = {}) {
  const map = textures.map.clone()
  const bumpMap = textures.bumpMap?.clone()
  const normalMap = textures.normalMap?.clone()
  const repeat = options.repeat ?? [1, 1]

  map.repeat.set(repeat[0], repeat[1])
  map.needsUpdate = true
  if (bumpMap) {
    bumpMap.repeat.set(repeat[0], repeat[1])
    bumpMap.needsUpdate = true
  }
  if (normalMap) {
    normalMap.repeat.set(repeat[0], repeat[1])
    normalMap.needsUpdate = true
  }

  return new THREE.MeshStandardMaterial({
    color: options.color ?? 0xffffff,
    map,
    bumpMap,
    bumpScale: options.bumpScale ?? 0.035,
    normalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: options.roughness ?? 0.82,
    metalness: options.metalness ?? 0,
  })
}

export function createMansionMaterials() {
  const woodCanvas = createCanvas()
  const woodHeightCanvas = createCanvas()
  drawWoodGrain(woodCanvas, woodHeightCanvas)
  const woodTextures = createTextureSet(woodCanvas, woodHeightCanvas, 2)

  const panelingCanvas = createCanvas()
  const panelingHeightCanvas = createCanvas()
  drawPaneling(panelingCanvas, panelingHeightCanvas, woodCanvas)
  const panelingTextures = createTextureSet(
    panelingCanvas,
    panelingHeightCanvas,
    1.8,
  )

  const parquetCanvas = createCanvas()
  const parquetHeightCanvas = createCanvas()
  drawParquet(parquetCanvas, parquetHeightCanvas)
  const parquetTextures = createTextureSet(parquetCanvas, parquetHeightCanvas, 2.5)

  const wallpaperReliefCanvas = createCanvas()
  const wallpaperReliefContext = wallpaperReliefCanvas.getContext('2d')
  wallpaperReliefContext.fillStyle = 'rgb(128, 128, 128)'
  wallpaperReliefContext.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
  for (let y = 32; y < TEXTURE_SIZE; y += 64) {
    for (let x = 32; x < TEXTURE_SIZE; x += 64) {
      drawDamaskMotif(
        wallpaperReliefContext,
        x,
        y,
        'rgb(173, 173, 173)',
        'rgb(144, 144, 144)',
      )
    }
  }
  const wallpaperHeight = createCanvasTexture(wallpaperReliefCanvas)
  const wallpaperNormal = createCanvasTexture(
    createNormalCanvas(wallpaperReliefCanvas, 1.3),
  )
  const wallpaperMaterials = {}

  for (const [roomName, palette] of Object.entries(roomWallColors)) {
    const colorCanvas = createCanvas()
    drawWallpaper(colorCanvas, palette)
    wallpaperMaterials[roomName] = new THREE.MeshStandardMaterial({
      map: createCanvasTexture(colorCanvas, true),
      bumpMap: wallpaperHeight,
      bumpScale: 0.018,
      normalMap: wallpaperNormal,
      normalScale: new THREE.Vector2(0.2, 0.2),
      color: 0xffffff,
      roughness: 0.94,
    })
  }

  const paneling = {}
  const panelingTints = {
    'Entrance Hall': 0xcbb08a,
    'Central Corridor': 0xb69a73,
    Library: 0xa1845f,
    Bedroom: 0x997267,
    'Dining Room': 0xb18a65,
    'Study Room': 0x9c896a,
  }
  for (const [roomName, tint] of Object.entries(panelingTints)) {
    paneling[roomName] = createMappedMaterial(panelingTextures, {
      color: tint,
      bumpScale: 0.028,
      roughness: 0.68,
    })
  }
  const trim = createMappedMaterial(woodTextures, {
    bumpScale: 0.022,
    roughness: 0.62,
  })
  const door = createMappedMaterial(woodTextures, {
    color: 0xc8a77f,
    bumpScale: 0.045,
    roughness: 0.58,
  })
  const doorPanel = createMappedMaterial(woodTextures, {
    color: 0xd8bd96,
    bumpScale: 0.04,
    roughness: 0.62,
  })

  const floors = {}
  const floorAreas = [
    { name: 'Entrance Hall', width: 11, depth: 7 },
    { name: 'Central Corridor', width: 4.6, depth: 18 },
    ...['Library', 'Bedroom', 'Dining Room', 'Study Room'].map((name) => ({
      name,
      width: 8,
      depth: 6,
    })),
  ]

  for (const area of floorAreas) {
    floors[area.name] = createMappedMaterial(parquetTextures, {
      repeat: [area.width / 2.5, area.depth / 2.5],
      bumpScale: 0.055,
      roughness: 0.76,
    })
  }

  const carpetCanvas = createCanvas()
  const carpetHeightCanvas = createCanvas()
  drawCarpet(carpetCanvas, carpetHeightCanvas)
  const carpet = createMappedMaterial(
    createTextureSet(carpetCanvas, carpetHeightCanvas, 1.6),
    { repeat: [1, 7.4], bumpScale: 0.025, roughness: 0.96 },
  )

  const ceilingCanvas = createCanvas()
  const ceilingHeightCanvas = createCanvas()
  const ceilingContext = ceilingCanvas.getContext('2d')
  const ceilingHeightContext = ceilingHeightCanvas.getContext('2d')
  const random = seededRandom(307)
  ceilingContext.fillStyle = '#292621'
  ceilingContext.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
  ceilingHeightContext.fillStyle = 'rgb(128, 128, 128)'
  ceilingHeightContext.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
  for (let mark = 0; mark < 9000; mark += 1) {
    const x = random() * TEXTURE_SIZE
    const y = random() * TEXTURE_SIZE
    const radius = 0.5 + random() * 2
    ceilingContext.fillStyle = random() > 0.5
      ? 'rgba(206, 194, 169, 0.035)'
      : 'rgba(5, 5, 5, 0.06)'
    ceilingContext.beginPath()
    ceilingContext.arc(x, y, radius, 0, Math.PI * 2)
    ceilingContext.fill()
    ceilingHeightContext.fillStyle = random() > 0.5 ? 'rgb(136, 136, 136)' : 'rgb(120, 120, 120)'
    ceilingHeightContext.fillRect(x, y, 2, 2)
  }
  const ceiling = createMappedMaterial(
    createTextureSet(ceilingCanvas, ceilingHeightCanvas, 1.1),
    { repeat: [2, 2], bumpScale: 0.01, roughness: 0.96 },
  )

  const brass = new THREE.MeshStandardMaterial({
    color: 0x9a7848,
    metalness: 0.72,
    roughness: 0.42,
  })
  const candle = new THREE.MeshStandardMaterial({
    color: 0xd8c6a4,
    roughness: 0.84,
  })
  const flame = new THREE.MeshStandardMaterial({
    color: 0xffca79,
    emissive: 0xff9a42,
    emissiveIntensity: 1.35,
    roughness: 0.38,
  })

  return {
    brass,
    candle,
    carpet,
    ceiling,
    door,
    doorPanel,
    floor: floors,
    paneling,
    trim,
    wallpaper: wallpaperMaterials,
    flame,
  }
}
