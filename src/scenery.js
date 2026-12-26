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

function masonry(g, stone) {
  const granite = ['#918ea0', '#706b84', '#9ea4b7', '#747888', '#aba8a3', '#858597']
  const fired = [
    ['#cb0e06', '#b7070a', '#d81005', '#b80805', '#c20908', '#bb0b09'],
    ['#a40610', '#8c0514', '#ab050a', '#900411', '#a70809', '#9d0613'],
  ]
  const map = pixelMap(144, 28, (c, width, height) => {
    function dab(color, x, y, w, h) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    dab(stone ? '#252436' : '#fff4c4', 0, 0, width, height)
    const gleam = stone ? '#e0dece' : '#ff6e29'
    const shade = stone ? '#44405e' : '#59031a'
    for (let row = 0; row < 2; row++) {
      // The two halves of a brick at the ends form one block across a join.
      for (let i = 0; i < 6 + row; i++) {
        const tile = i % 6
        const x = i * 24 - row * 12 + 2
        const y = row * 14 + 2
        const color = stone ? granite[(tile + row * 3) % 6] : fired[row][tile]
        const bleed = stone ? 0 : 0.15
        dab(color, x - bleed, y - bleed, 22 + 2 * bleed, 12 + 2 * bleed)
        dab(shade, x + 21, y + 1, 1, 11)
        dab(shade, x + 1, y + 10, 20, 2)
        dab(gleam, x, y, 11 + tile, 1)
        dab(gleam, x, y, 1, 6)
        if (!stone) continue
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
    float spans = max(1.0, floor(6.0 * railScale + 0.5));
    float depth = abs(normal.y) > 0.5 ? 2.0 : 1.0;
    if (abs(normal.x) > 0.5) {
      vMapUv *= vec2(2.0 / 6.0, 1.0);
    } else if (abs(railAxis.y) > abs(railAxis.x)) {
      // Stack horizontal courses even when the player turns a wall upright.
      vec2 course = railAxis.y > 0.0 ? vec2(1.0-uv.y, uv.x) : vec2(uv.y, 1.0-uv.x);
      vMapUv = course * vec2(depth / 6.0, spans);
    } else {
      vMapUv *= vec2(spans / 6.0, depth);
    }
    vMapUv += vec2(1.0 / 144.0, -1.0 / 28.0);
  `,
  )
  box(g, brick, 0, 0.28, 0, 3.2, 0.56, 1.25, 0)
}

function girder(g) {
  const stripes = pixelMap(32, 64, (c, w, h) => {
    c.fillStyle = '#ffe908'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y++) {
      for (let x = -(y % w); x < w; x += w) {
        c.fillStyle = '#0d0914'
        c.fillRect(x, y, 16, 1)
        c.fillStyle = '#fffca6'
        c.fillRect(x + 16, y, 2, 1)
        c.fillStyle = '#f7a400'
        c.fillRect(x + 30, y, 2, 1)
      }
    }
  })
  const enamel = railPaint(
    stripes,
    `
    vMapUv *= vec2(4.0 * railScale, abs(normal.y) > 0.5 ? 0.87 : 0.265625);
  `,
  )
  box(g, M.gun, 0, 0.22, 0, 3.16, 0.42, 1.211, 0.042)
  plate(g, enamel, 0, 0.432, 0, 2.68, 1.148, true)
  for (const s of [-1, 1]) {
    const face = group(g)
    if (s < 0) face.rotation.y = PI
    plate(face, enamel, 0, 0.22, 0.608, 2.68, 0.362)
    box(face, M.steel, 0, 0.395, 0.595, 2.68, 0.036, 0.044, 0.009)
    box(face, M.iron, 0, 0.042, 0.595, 2.68, 0.04, 0.044, 0.009)
    box(face, M.steel, 1.46, 0.214, 0, 0.28, 0.428, 1.216, 0.033)
    box(face, M.iron, 1.337, 0.22, 0, 0.035, 0.44, 1.24, 0.01)
    for (const z of [-0.465, 0.465]) {
      cyl(face, M.gun, 1.468, 0.429, z, 0.071, 0.005, 'y', 16)
      cyl(face, M.chrome, 1.468, 0.435, z, 0.05, 0.01, 'y', 6)
    }
    for (const x of [-1.465, 1.465])
      for (const y of [0.119, 0.321]) {
        cyl(face, M.gun, x, y, 0.609, 0.055, 0.006, 'z', 12)
        cyl(face, M.chrome, x, y, 0.618, 0.043, 0.014, 'z', 6)
      }
  }
}

function pipe(g) {
  // A slender brass tube is only eight pixels wide at the default zoom.
  // Paint a long reflection into the curved surface on both sides.
  const glint = pixelMap(64, 4, (c, w, h) => {
    const tones = [
      '#441127',
      '#87320b',
      '#cc6307',
      '#f59c09',
      '#ffcf00',
      '#fff127',
      '#fffee1',
      '#ffea20',
      '#be5808',
    ]
    for (let x = 0; x < w; x++) {
      const rise = -Math.sin(((x + 0.5) * 2 * PI) / w)
      c.fillStyle = tones[Math.floor((rise + 1) * 4.5)]
      c.fillRect(x, 0, 1, h)
    }
  })
  const gold = standard(0xffba05, 0.15, 0.51)
  const seam = standard(0x501420, 0, 0.84)
  const tube = standard(0xffffff, 0, 0.81, { map: glint })
  cyl(g, tube, 0, 0.21, 0, 0.167, 2.87, 'x', 40, 0.167, true)
  for (const s of [-1, 1]) {
    const end = group(g)
    if (s < 0) end.rotation.y = PI
    cyl(end, seam, 1.346, 0.21, 0, 0.184, 0.054, 'x')
    cyl(end, gold, 1.472, 0.21, 0, 0.206, 0.214, 'x', 12, 0.206, true)
    for (const x of [1.39, 1.554]) ring(end, tube, x, 0.21, 0, 0.187, 0.023, 'x')
    cyl(end, seam, 1.47, 0.21, 0, 0.21, 0.036, 'x', 12)
    // Recessed blackened inner wall and a polished, rounded lip.
    cyl(end, M.rubber, 1.49, 0.21, 0, 0.16, 0.154, 'x')
    cyl(end, M.brass, 1.577, 0.21, 0, 0.183, 0.037, 'x', 36, 0.183, true)
    ring(end, gold, 1.575, 0.21, 0, 0.156, 0.024, 'x')
  }
}

function log(g) {
  const bark = pixelMap(160, 96, (c, w, h) => {
    c.fillStyle = '#713514'
    c.fillRect(0, 0, w, h)
    const grain = ['#341327', '#dd813f', '#4b1b12', '#aa531d', '#ffc276', '#230f1e']
    for (let i = 0; i < 225; i++) {
      const x = Math.floor(rng() * w)
      const y = Math.floor(rng() * h)
      const len = Math.floor(6 + rng() * 47)
      c.fillStyle = grain[i % grain.length]
      for (let j = 0; j < len; j++) {
        const v = y + Math.round(1.5 * Math.sin((x + j) * 0.13 + y * 0.41))
        c.fillRect((x + j) % w, (v + h) % h, 1, j < len / 2 ? 2 : 1)
      }
    }
    // Small knots interrupt the long furrows along the grain.
    for (const [x, y] of [
      [41, 89],
      [114, 6],
      [132, 41],
      [18, 55],
    ]) {
      for (let j = -5; j <= 5; j++) {
        const dx = Math.round(11 * Math.sqrt(1 - (j / 5) ** 2))
        c.fillStyle = j < 0 ? '#eb9846' : '#451c14'
        c.fillRect(x - dx, y + j, 2 * dx + 1, 1)
        if (dx < 6) continue
        c.fillStyle = '#a74d14'
        c.fillRect(x - dx + 2, y + j, 2 * dx - 3, 1)
        c.fillStyle = '#290f17'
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
  mesh(g, trunk, textured(0xffffff, bark, 0.011), 0, 0.275, 0).rotation.z = -half
  for (const s of [-1, 1]) cyl(g, sawn, s * 1.596, 0.275, 0, 0.229, 0.008, 'x', 32)
}

function basket(g) {
  const willow = standard(0xc86c0e, 0, 0.87),
    reed = standard(0xffcb48, 0, 0.8),
    cane = standard(0x7d320e, 0, 0.87)
  const radius = (y) => 0.91 + 0.1 * y
  cyl(g, M.oak, 0, 0.09, 0, 0.934, 0.108, 'y', 48)
  ring(g, M.honey, 0, 0.063, 0, 0.91, 0.063)
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16,
      x = Math.cos(a),
      z = Math.sin(a)
    rod(g, cane, [x * 0.916, 0.063, z * 0.916], [x * 1.085, 1.765, z * 1.085], 0.04, 7)
  }
  // The horizontal splints weave around alternate uprights. Flattened
  // cross-sections keep the inside of the basket visible at the mouth.
  for (let row = 0; row < 16; row++) {
    const y = 0.155 + row * 0.102
    const band = new T.TorusGeometry(radius(y), 0.052, 4, 96)
    const pos = band.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getY(i), pos.getX(i))
      const r =
        radius(y) +
        0.048 * Math.cos(16 * a + row * PI) +
        0.36 * (Math.hypot(pos.getX(i), pos.getY(i)) - radius(y))
      pos.setX(i, r * Math.cos(a))
      pos.setY(i, r * Math.sin(a))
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
