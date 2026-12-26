import * as T from 'three'
import { mat as M, paint, standard, rng, speckle } from './materials.js'
import { PI, half, box, cyl, ring, rod, cable, mesh, plate, group } from './shapes.js'

// Keep the surface relief separate from the solid, flat collision surfaces.
function textured(color, map, bumpScale, roughness = 0.84, metalness = 0) {
  return standard(color, metalness, roughness, { map, bumpMap: map, bumpScale })
}

function masonry(g, stone) {
  const grit = paint(192, 96, (c, w, h) => {
    c.fillStyle = '#e6deda'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = rng() > 0.3 ? '#24131c29' : '#fff8eaab'
      c.fillRect(rng() * w, rng() * h, rng() * 4, 1 + rng() * 2)
    }
    speckle(c, w, h, 43)
  })
  const shades = stone ? [0x9b9ca6, 0x7c8193, 0xb6bbc2] : [0xe4300c, 0xc51807, 0xf14313]
  const faces = shades.map((color) => textured(color, grit, 0.027))
  const mortar = textured(stone ? 0x595458 : 0xffebbd, grit, 0.01)
  box(g, mortar, 0, 0.28, 0, 3.17, 0.53, 1.22)
  const runs = stone
    ? [
        [0.9, 0.73, 0.62, 0.95],
        [0.48, 0.92, 0.78, 0.66, 0.36],
      ]
    : [Array(6).fill(3.2 / 6), [3.2 / 12, ...Array(5).fill(3.2 / 6), 3.2 / 12]]
  for (let row = 0; row < 2; row++) {
    for (let lane = 0; lane < 2; lane++) {
      let x = -1.6
      const blocks = runs[(row + lane) % 2]
      blocks.forEach((w, i) => {
        const low = row === 0
        const block = box(
          g,
          faces[(i + lane + row * 2) % 3],
          x + w / 2,
          low ? 0.132 : 0.428,
          lane ? 0.32 : -0.32,
          w - 0.032,
          0.264,
          0.61,
          stone ? 0.057 : 0.018,
        )
        // Leave the two exposed ends flush when lengths are joined.
        if (i === 0 || i === blocks.length - 1) {
          block.position.x += i === 0 ? -0.008 : 0.008
          block.scale.x = (w - 0.016) / (w - 0.032)
        }
        x += w
      })
    }
  }
}

function girder(g) {
  const stripes = paint(512, 256, (c, w, h) => {
    c.fillStyle = '#ffcf00'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#101016'
    for (let x = 0; x < w + h; x += 128) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 64, 0)
      c.lineTo(x + 64 - h, h)
      c.lineTo(x - h, h)
      c.fill()
    }
    for (let i = 0; i < 600; i++) {
      c.fillStyle = rng() > 0.5 ? '#9e968ad0' : '#291d197a'
      c.fillRect(rng() * w, rng() * h, 2 + rng() * 8, rng() * 1.6)
    }
    speckle(c, w, h, 16)
  })
  const top = textured(0xffffff, stripes, 0.006, 0.38, 0.23)
  box(g, M.gun, 0, 0.22, 0, 3.16, 0.42, 1.211, 0.042)
  plate(g, top, 0, 0.432, 0, 2.68, 1.148, true)
  for (const s of [-1, 1]) {
    const face = group(g)
    if (s < 0) face.rotation.y = PI
    plate(face, M.stripe, 0, 0.22, 0.608, 2.68, 0.322)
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
  const gold = standard(0xffca18, 0.71, 0.23)
  cyl(g, gold, 0, 0.21, 0, 0.167, 2.87, 'x', 40, 0.167, true)
  for (const s of [-1, 1]) {
    const end = group(g)
    if (s < 0) end.rotation.y = PI
    cyl(end, M.copper, 1.357, 0.21, 0, 0.176, 0.04, 'x')
    cyl(end, gold, 1.472, 0.21, 0, 0.21, 0.214, 'x', 12, 0.21, true)
    for (const x of [1.376, 1.562]) ring(end, M.brass, x, 0.21, 0, 0.19, 0.02, 'x')
    // Recessed blackened inner wall and a polished, rounded lip.
    cyl(end, M.rubber, 1.49, 0.21, 0, 0.16, 0.154, 'x')
    cyl(end, M.brass, 1.577, 0.21, 0, 0.183, 0.037, 'x', 36, 0.183, true)
    ring(end, gold, 1.575, 0.21, 0, 0.156, 0.024, 'x')
  }
}

function log(g) {
  const bark = paint(512, 256, (c, w, h) => {
    c.fillStyle = '#743816'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1350; i++) {
      const x = rng() * w,
        y = rng() * h,
        len = 12 + rng() * 116
      c.strokeStyle = ['#34180ca5', '#c0733dbf', '#59250cae', '#ea9e599a'][i % 4]
      c.lineWidth = 1 + rng() * 4
      c.beginPath()
      for (let j = 0; j <= len; j += 6)
        c.lineTo(x + j, y + Math.sin((x + j) * 0.047 + y * 0.08) * 3 + rng() * 2)
      c.stroke()
    }
    speckle(c, w, h, 37)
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
  mesh(g, trunk, textured(0xffffff, bark, 0.038), 0, 0.275, 0).rotation.z = -half
  for (const s of [-1, 1]) cyl(g, sawn, s * 1.596, 0.275, 0, 0.229, 0.008, 'x', 32)
}

function basket(g) {
  const willow = standard(0xd48b38, 0, 0.66),
    reed = standard(0xffb54d, 0, 0.63)
  const radius = (y) => 0.91 + 0.1 * y
  cyl(g, M.oak, 0, 0.09, 0, 0.934, 0.108, 'y', 48)
  ring(g, M.honey, 0, 0.063, 0, 0.91, 0.063)
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16,
      x = Math.cos(a),
      z = Math.sin(a)
    rod(g, willow, [x * 0.916, 0.063, z * 0.916], [x * 1.085, 1.765, z * 1.085], 0.036, 7)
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
  ring(g, M.oak, 0, 1.763, 0, 1.09, 0.087)
  const tie = new T.TorusGeometry(0.084, 0.013, 4, 12)
  for (let i = 0; i < 32; i++) {
    const a = group(g)
    a.rotation.y = (i * PI) / 16
    mesh(a, tie, reed, 1.087, 1.763, 0).scale.set(0.95, 0.88, 1)
  }
}

function hay(g) {
  const straw = paint(384, 384, (c, w, h) => {
    c.fillStyle = '#af630b'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i++) {
      const x = rng() * w,
        y = rng() * h
      c.strokeStyle = ['#dd8610', '#ffca19', '#fff581', '#91430b', '#eba61a'][i % 5]
      c.lineWidth = 1 + rng() * 2.4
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
