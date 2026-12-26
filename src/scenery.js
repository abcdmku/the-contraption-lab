import * as T from 'three'
import { mat as M, paint, standard, rng, speckle } from './materials.js'
import { PI, half, box, cyl, ring, rod, cable, mesh, plate, group } from './shapes.js'

// Keep the surface relief separate from the solid, flat collision surfaces.
function textured(color, map, bumpScale, roughness = 0.84, metalness = 0) {
  return standard(color, metalness, roughness, { map, bumpMap: map, bumpScale })
}

// Paint at two texels per workshop pixel. Mortar, chips and painted highlights
// occupy complete cells in the first mip level as well as in the close-up.
function pixelMap(w, h, draw) {
  const map = paint(w, h, draw)
  map.anisotropy = 1
  map.magFilter = T.NearestFilter
  map.minFilter = T.NearestMipmapLinearFilter
  return map
}

// Rails share geometry and materials. Derive repeats from each instance's
// transform so extending one rail does not stretch its pattern or its neighbours.
function railPaint(map, mapping) {
  const material = standard(0xffffff, 0, 0.94, { map })
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + mapping
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec3 railAxis = modelMatrix[0].xyz;
      float railScale = length(railAxis);
      ${mapping}
    `,
    )
  }
  return material
}

// The end hardware stays square even on very long girders and pipes. Give
// each end its own batch so clones can slide it without editing shared geometry.
const railWidth = 3.2
function fittings(g, finishes, make) {
  for (const side of [-1, 1]) {
    const end = group(g, (side * railWidth) / 2)
    if (side < 0) end.rotation.y = PI
    const materials = finishes.map((finish) => {
      const m = finish.clone()
      m.userData.railEnd = side
      return m
    })
    make(end, ...materials)
  }
}

export function fitRail(obj, length = railWidth) {
  // Reserve some exposed shaft between the fittings on the shortest rails.
  const scale = railWidth / Math.max(1, length)
  for (const mesh of obj.children) {
    const side = mesh.material?.userData.railEnd
    if (!side) continue
    mesh.scale.x = scale
    mesh.position.x = (side * railWidth * (1 - scale)) / 2
  }
}

function masonry(g, stone) {
  const granite = ['#918ea0', '#706b84', '#9ea4b7', '#747888', '#aba8a3', '#858597']
  const fired = [
    ['#b80e18', '#aa0911', '#b80a18', '#ac0813', '#b00612', '#ac0913'],
    ['#850610', '#910512', '#7c020b', '#860411', '#910809', '#870613'],
  ]
  const map = pixelMap(168, 28, (c, width, height) => {
    function dab(color, x, y, w, h) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    dab(stone ? '#252436' : '#ffffe6', 0, 0, width, height)
    const gleam = stone ? '#e0dece' : '#f7b200'
    const shade = stone ? '#44405e' : '#570411'
    for (let row = 0; row < 2; row++) {
      // The two halves of a brick at the ends form one block across a join.
      for (let i = 0; i < 6 + row; i++) {
        const tile = i % 6
        const x = i * 28 - row * 14 + 2
        const y = row * 14 + 2
        const color = stone ? granite[(tile + row * 3) % 6] : fired[row][tile]
        dab(color, x, y, 26, 12)
        dab(shade, x + 25, y + 1, 1, 11)
        dab(shade, x + 1, y + 10, 24, 2)
        dab(gleam, x, y, 14 + tile, 1)
        dab(gleam, x, y, 1, 6)
        if (!stone) {
          dab('#b74700', x + 2, y + 1, 19, 1)
          dab('#b74700', x + 3 + ((tile * 7 + row * 11) % 18), y + 4, 2, 2)
          continue
        }
        for (let chip = 0; chip < 9; chip++) {
          const dx = 2 + ((7 * tile + 5 * chip + 3 * row) % 16)
          const dy = 2 + ((tile + 3 * chip + 2 * row) % 7)
          dab(shade, x + dx, y + dy, 2, 1)
          dab(gleam, x + dx, y + dy + 1, 1, 1)
        }
      }
    }
  })
  const brick = railPaint(
    map,
    `
    bool vertical = abs(railAxis.y) > abs(railAxis.x);
    float spans = max(1.0, floor((vertical ? 6.0 : 5.3) * railScale + 0.5));
    float depth = abs(normal.y) > 0.5 ? 2.0 : 1.0;
    if (abs(normal.x) > 0.5) {
      vMapUv *= vec2(2.0 / 6.0, 1.0);
    } else if (vertical) {
      // Stack horizontal courses even when the player turns a wall upright.
      vec2 course = railAxis.y > 0.0 ? vec2(1.0-uv.y, uv.x) : vec2(uv.y, 1.0-uv.x);
      vMapUv = course * vec2(depth / 6.0, spans);
    } else {
      vMapUv *= vec2(spans / 6.0, depth);
    }
    vMapUv += vec2(1.0 / 168.0, -1.0 / 28.0);
  `,
  )
  box(g, brick, 0, 0.28, 0, 3.2, 0.56, 1.25, 0)
}

function girder(g) {
  const stripes = pixelMap(32, 64, (c, w, h) => {
    // A single black/yellow repeat, with a bright steel pin in each stripe.
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const black = (x + y) % w < 16
        if (y === 42) c.fillStyle = black ? '#6c6c74' : '#ffffef'
        else if (y === h - 1) c.fillStyle = black ? '#04030c' : '#f3b200'
        else c.fillStyle = black ? '#06050b' : '#ebe900'
        c.fillRect(x, y, 1, 1)
      }
    }
    c.fillStyle = '#2c2536'
    c.fillRect(17, 50, 6, 6)
    c.fillStyle = '#bbbbbf'
    c.fillRect(16, 50, 6, 4)
    c.fillStyle = '#ffffff'
    c.fillRect(17, 49, 3, 3)
  })
  const enamel = railPaint(
    stripes,
    `
    vMapUv *= vec2(5.0 * railScale, abs(normal.y) > 0.5 ? 0.96 : 22.0/64.0);
  `,
  )
  box(g, M.gun, 0, 0.22, 0, 3.19, 0.426, 1.2, 0.014)
  plate(g, enamel, 0, 0.436, 0, 3.19, 1.197, true)
  for (const s of [-1, 1]) {
    const face = group(g)
    if (s < 0) face.rotation.y = PI
    plate(face, enamel, 0, 0.22, 0.602, 3.19, 0.425)
  }
  fittings(g, [standard(0xbfc1c4, 0.18, 0.61), M.gun, M.paper], (end, steel, shadow, light) => {
    box(end, steel, -0.207, 0.22, 0, 0.414, 0.44, 1.223, 0.015)
    box(end, shadow, -0.411, 0.22, 0, 0.023, 0.44, 1.224, 0.003)
    for (const side of [-1, 1]) {
      for (const x of [-0.305, -0.107]) {
        for (const y of [0.114, 0.326]) {
          cyl(end, shadow, x, y, side * 0.613, 0.059, 0.008, 'z', 8)
          cyl(end, light, x - 0.011, y + 0.015, side * 0.62, 0.035, 0.01, 'z', 6)
        }
        cyl(end, shadow, x, 0.44, side * 0.465, 0.059, 0.008, 'y', 8)
        cyl(end, light, x - 0.011, 0.446, side * 0.465, 0.035, 0.008, 'y', 6)
      }
    }
  })
}

function pipe(g) {
  // A slender brass tube is only eight pixels wide at the default zoom.
  // Paint a long reflection into the curved surface on both sides.
  const glint = pixelMap(64, 4, (c, w, h) => {
    const tones = [
      '#42241b',
      '#9c5530',
      '#e5a309',
      '#f4ce00',
      '#f4ed0a',
      '#fffff0',
      '#fff78b',
      '#f6e514',
      '#bd7520',
    ]
    for (let x = 0; x < w; x++) {
      const rise = -Math.sin(((x + 0.5) * 2 * PI) / w)
      c.fillStyle = tones[Math.floor((rise + 1) * 4.5)]
      c.fillRect(x, 0, 1, h)
    }
  })
  const gold = standard(0xffcb06, 0.15, 0.51)
  const seam = standard(0x5b301a, 0, 0.84)
  const tube = standard(0xffffff, 0, 0.81, { map: glint })
  cyl(g, tube, 0, 0.21, 0, 0.179, 3.14, 'x', 40, 0.179, true)
  fittings(g, [gold, seam, M.paper], (end, brass, shadow, light) => {
    // Square union with a round face. Pairs of rails meet on this fitting.
    box(end, brass, -0.19, 0.21, 0, 0.34, 0.414, 0.39, 0.048)
    cyl(end, shadow, -0.368, 0.21, 0, 0.207, 0.044, 'x', 16)
    cyl(end, brass, -0.407, 0.21, 0, 0.201, 0.042, 'x', 16)
    for (const side of [-1, 1]) {
      cyl(end, shadow, -0.189, 0.21, side * 0.195, 0.144, 0.012, 'z', 16)
      cyl(end, brass, -0.189, 0.21, side * 0.203, 0.105, 0.012, 'z', 12)
      cyl(end, light, -0.232, 0.258, side * 0.21, 0.046, 0.006, 'z', 8)
    }
    cyl(end, shadow, -0.019, 0.21, 0, 0.164, 0.008, 'x')
    ring(end, brass, -0.022, 0.21, 0, 0.164, 0.022, 'x')
  })
}

function log(g) {
  const bark = pixelMap(160, 96, (c, w, h) => {
    c.fillStyle = '#27190f'
    c.fillRect(0, 0, w, h)
    const grain = ['#0b0809', '#c28c67', '#43331b', '#875635', '#dfb88c', '#090714']
    for (let i = 0; i < 225; i++) {
      const x = Math.floor(rng() * w)
      const y = Math.floor(rng() * h)
      const len = Math.floor(6 + rng() * 47)
      c.fillStyle = grain[i % grain.length]
      for (let j = 0; j < len; j++) {
        const v = y + Math.round(1.5 * Math.sin((x + j) * 0.13 + y * 0.41))
        c.fillRect((x + j) % w, (v + h) % h, 1, j < len / 2 ? 3 : 1)
      }
    }
    // Small knots interrupt the long furrows along the grain.
    for (const [x, y] of [
      [41, 89],
      [114, 6],
      [132, 41],
      [18, 55],
    ]) {
      for (let j = -6; j <= 6; j++) {
        const dx = Math.round(14 * Math.sqrt(1 - (j / 6) ** 2))
        c.fillStyle = j < 0 ? '#ebbb8c' : '#140e0b'
        c.fillRect(x - dx, y + j, 2 * dx + 1, 1)
        if (dx < 6) continue
        c.fillStyle = '#79522f'
        c.fillRect(x - dx + 2, y + j, 2 * dx - 3, 1)
        c.fillStyle = '#0c0803'
        c.fillRect(x - dx + 6, y + j, 2 * dx - 11, 1)
      }
    }
  })
  bark.center.set(0.5, 0.5)
  bark.rotation = half
  const end = paint(192, 192, (c, w, h) => {
    c.fillStyle = '#ffbd73'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#9a4d2499'
    for (let r = 4; r < 114; r += 4 + rng() * 8) {
      c.beginPath()
      for (let j = 0; j <= 80; j++) {
        const a = (j * PI) / 40,
          b = r + Math.sin(3 * a) * r * 0.045 + Math.cos(7 * a) + rng()
        c.lineTo(101 + Math.cos(a) * b, 89 + Math.sin(a) * b)
      }
      c.stroke()
    }
    c.fillStyle = '#663011'
    for (let j = 0; j < 5; j++) {
      c.translate(96, 96)
      c.rotate(1.2 + rng())
      c.translate(-96, -96)
      c.beginPath()
      c.moveTo(0, 92)
      c.lineTo(33, 96)
      c.lineTo(41 + rng() * 33, 92)
      c.lineTo(28, 99)
      c.lineTo(0, 98)
      c.fill()
    }
    speckle(c, w, h, 29)
  })
  const sawn = textured(0xffffff, end, 0.015)
  const trunk = new T.CylinderGeometry(0.265, 0.265, 3.188, 32, 12)
  const pos = trunk.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getX(i), pos.getZ(i))
    const scale = 1 + 0.021 * Math.sin(13 * a) + 0.014 * Math.cos(a * 9 + pos.getY(i))
    pos.setX(i, pos.getX(i) * scale)
    pos.setZ(i, pos.getZ(i) * scale)
  }
  trunk.computeVertexNormals()
  const timber = railPaint(
    bark,
    `
    vMapUv.x *= railScale;
    #ifdef USE_BUMPMAP
      vBumpMapUv = vMapUv;
    #endif
  `,
  )
  timber.bumpMap = bark
  timber.bumpScale = 0.015
  mesh(g, trunk, timber, 0, 0.275, 0).rotation.z = -half
  for (const s of [-1, 1]) cyl(g, sawn, s * 1.596, 0.275, 0, 0.229, 0.008, 'x', 32)
}

function basket(g) {
  const willow = standard(0xe39707, 0, 0.87),
    reed = standard(0xffe417, 0, 0.8),
    cane = standard(0x613513, 0, 0.87)
  const radius = (y) => 1.016 + 0.038 * y
  const twist = (y) => 0.45 * y
  cyl(g, M.oak, 0, 0.09, 0, 1.023, 0.108, 'y', 48)
  ring(g, cane, 0, 0.063, 0, radius(0), 0.063)
  for (let i = 0; i < 24; i++) {
    const point = (y) => {
      const a = (PI * i) / 12 + twist(y)
      return [radius(y) * Math.cos(a), y, radius(y) * Math.sin(a)]
    }
    cable(g, cane, [0.063, 0.62, 1.21, 1.765].map(point), 0.044, 6)
  }
  // The splints go over and under alternate stakes, following their twist
  // so the dark cross-hatching remains visible all the way to the rim.
  for (let row = 0; row < 16; row++) {
    const y = 0.155 + row * 0.102
    const band = new T.TorusGeometry(radius(y), 0.052, 4, 96)
    const pos = band.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getY(i), pos.getX(i))
      const phase = 12 * (a - twist(y)) + row * PI
      const r =
        radius(y) + 0.055 * Math.cos(phase) + 0.36 * (Math.hypot(pos.getX(i), pos.getY(i)) - radius(y))
      pos.setX(i, r * Math.cos(a))
      pos.setY(i, r * Math.sin(a))
      pos.setZ(i, pos.getZ(i) + 0.013 * Math.sin(phase))
    }
    band.computeVertexNormals()
    mesh(g, band, row % 2 ? willow : reed, 0, y, 0).rotation.x = half
  }
  ring(g, cane, 0, 1.763, 0, 1.075, 0.087)
  const tie = new T.TorusGeometry(0.084, 0.024, 4, 12)
  for (let i = 0; i < 32; i++) {
    const a = group(g)
    a.rotation.y = (i * PI) / 16
    const wrap = mesh(a, tie, reed, 1.075, 1.763, 0)
    wrap.scale.set(0.97, 0.88, 1)
    wrap.rotation.x = 0.46
  }
}

function hay(g) {
  const straw = paint(384, 384, (c, w, h) => {
    c.fillStyle = '#ac4308'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1750; i++) {
      const x = rng() * w,
        y = rng() * h
      c.strokeStyle = ['#e99011', '#ffd508', '#fff881', '#8c2805', '#ffb309'][i % 5]
      c.lineWidth = 3 + rng() * 4
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 34 * rng() - 17, y + 14 * rng() - 7)
      c.lineTo(x + 64 * rng() - 32, y + 27 * rng() - 13)
      c.stroke()
    }
    speckle(c, w, h, 26)
  })
  box(g, textured(0xffffff, straw, 0.024), 0, 0.675, 0, 1.59, 1.315, 1.32, 0.115)
  for (let s of [-1, 1]) {
    const x = s * 0.48
    for (let z of [-0.648, 0.648]) {
      rod(g, M.walnut, [x, 0.088, z], [x, 1.262, z], 0.025)
      rod(g, M.honey, [x + 0.028, 0.088, z], [x + 0.028, 1.262, z], 0.019)
    }
    for (let y of [0.027, 1.323]) {
      rod(g, M.walnut, [x, y, -0.57], [x, y, 0.57], 0.026)
      rod(g, M.honey, [x + 0.03, y, -0.57], [x + 0.03, y, 0.57], 0.019)
      for (let z of [-1, 1])
        cable(
          g,
          M.walnut,
          [
            [x, y, z * 0.566],
            [x, y < 0.5 ? 0.041 : 1.309, z * 0.626],
            [x, y < 0.5 ? 0.091 : 1.259, z * 0.648],
          ],
          0.024,
          5,
        )
    }
    for (let i = 0; i < 35; i++) {
      const u = rng() * 1.25 - 0.625,
        v = 0.15 + rng()
      rod(
        g,
        i % 2 ? M.pine : M.yellow,
        [u, v, 0.64 * s],
        [u + rng() * 0.25 - 0.125, v + rng() * 0.15 - 0.075, 0.666 * s],
        0.009,
        4,
      )
    }
  }
}

export function scenery(g, type) {
  switch (type) {
    case 'bricks':
    case 'stone':
      return masonry(g, type === 'stone')
    case 'girder':
      return girder(g)
    case 'pipe':
      return pipe(g)
    case 'logs':
      return log(g)
    case 'basket':
      return basket(g)
    case 'hay':
      return hay(g)
  }
}
