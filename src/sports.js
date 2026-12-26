import * as T from 'three'
import { paint, standard, mat as M } from './materials.js'
import { V, PI, group, orb, ring, cyl, cable, rod } from './shapes.js'

// Three's sphere UVs put +Z at u = 1/4. Work in unit-sphere coordinates so
// the grain, panel lines and dimples stay continuous at the texture seam.
function skin(sample, width = 512) {
  return paint(width, width / 2, (ctx, w, h) => {
    const img = ctx.createImageData(w, h)
    const pixels = img.data
    for (let j = 0; j < h; j++) {
      const theta = ((j + 0.5) * PI) / h
      const y = Math.cos(theta),
        r = Math.sin(theta)
      for (let i = 0; i < w; i++) {
        const phi = ((i + 0.5) * 2 * PI) / w
        const c = sample(-r * Math.cos(phi), y, r * Math.sin(phi), theta, phi)
        const k = 4 * (j * w + i)
        pixels[k] = c >> 16
        pixels[k + 1] = (c >> 8) & 255
        pixels[k + 2] = c & 255
        pixels[k + 3] = c == null ? 0 : 255
      }
    }
    ctx.putImageData(img, 0, 0)
  })
}

function tint(color, level) {
  return (
    (((color >> 16) * level) << 16) | ((((color >> 8) & 255) * level) << 8) | (((color & 255) * level) | 0)
  )
}

function finish(map, gloss = 0.16) {
  return new T.MeshPhysicalMaterial({
    map,
    roughness: gloss,
    clearcoat: 1,
    clearcoatRoughness: gloss * 0.65,
  })
}

function bowling(g) {
  const radius = 0.56
  const sockets = [
    [V(-0.21, 0.64, 0.74).normalize(), 0.112],
    [V(0.111, 0.763, 0.638).normalize(), 0.112],
    [V(0.17, 0.31, 0.936).normalize(), 0.135],
  ]
  const cutoffs = sockets.map(([n, r]) => n.clone().divideScalar(Math.sqrt(1 - r * r)))
  const map = skin((x, y, z) => {
    for (const n of cutoffs) {
      if (x * n.x + y * n.y + z * n.z > 1) return null
    }
    const swirl =
      8 * x +
      7 * z +
      4 * Math.sin(y * 4 + 3 * x) +
      1.7 * Math.sin(5 * z - 6 * x + 6 * y) +
      0.5 * Math.sin(18 * y + 13 * z)
    const fleck = Math.sin(69 * x + 75 * y) * Math.sin(84 * z)
    const band = Math.sin(swirl) + 0.29 * Math.sin(3 * swirl + y * 4) + 0.08 * fleck
    if (band > 0.84) return tint(0x5ae92c, 0.82 + 0.13 * band)
    return tint(0x08d132, 0.64 + 0.26 * band)
  })
  const shell = finish(map)
  shell.alphaTest = 0.45
  orb(g, shell, 0, 0, 0, radius)
  const inner = standard(0x001007, 0, 0.71, { side: T.BackSide })
  const lip = standard(0x05781b, 0, 0.2)
  for (const [n, r] of sockets) {
    const socket = group(g)
    socket.quaternion.setFromUnitVectors(V(0, 0, 1), n)
    const z = radius * Math.sqrt(1 - r * r)
    cyl(socket, inner, 0, 0, z - 0.09, r * radius, 0.18, 'z')
    ring(socket, lip, 0, 0, z - 0.003, r * radius, 0.007, 'z')
  }
}

function basketball(g) {
  const map = skin((x, y, z, theta, phi) => {
    const channel = Math.min(Math.abs(y), Math.abs(x), Math.abs(Math.abs(x) - 0.43 - 0.59 * y * y))
    if (channel < 0.031) return 0x201414
    if (channel < 0.046) return 0xa23202
    // Stagger the little rubber pebbles in adjacent rows.
    const row = 49 * theta
    const columns = Math.round(308 * Math.sin((Math.floor(row) + 0.5) / 49))
    const col = (phi * columns) / (2 * PI) + (Math.floor(row) % 2) * 0.5
    const edge = Math.hypot((row % 1) - 0.5, (col % 1) - 0.5)
    return tint(0xff8409, 1 - edge * 0.28)
  }, 768)
  const leather = standard(0xffffff, 0, 0.59, { map, bumpMap: map, bumpScale: 0.018 })
  orb(g, leather, 0, 0, 0, 0.53).rotation.set(-0.19, 0.26, -0.46)
}

// Project a truncated icosahedron onto the sphere. The two nearest face
// planes give the panel color and the distance to the stitched edge.
function soccer(g) {
  const golden = (1 + Math.sqrt(5)) / 2
  const corners = []
  for (const i of [-1, 1])
    for (const j of [-golden, golden]) {
      corners.push(V(0, i, j), V(i, j, 0), V(j, 0, i))
    }
  const d = 1 + golden ** 2
  const faces = corners.map((a) => a.clone().multiplyScalar(3 / (2 * d + golden)))
  for (const [i, a] of corners.entries()) {
    for (let j = i + 1; j < corners.length; j++) {
      const b = corners[j]
      if (a.distanceToSquared(b) > 4.01) continue
      for (let k = j + 1; k < corners.length; k++) {
        const c = corners[k]
        if (Math.max(c.distanceToSquared(a), c.distanceToSquared(b)) > 4.01) continue
        faces.push(
          a
            .clone()
            .add(b)
            .add(c)
            .divideScalar(d + 2 * golden),
        )
      }
    }
  }
  const map = skin((x, y, z) => {
    let first = 0,
      second = 0,
      panel = 0
    for (let i = 0; i < faces.length; i++) {
      const v = faces[i]
      const score = x * v.x + y * v.y + z * v.z
      if (score > first) {
        second = first
        first = score
        panel = i
      } else if (score > second) second = score
    }
    const gap = first - second
    if (gap < 0.004) return 0x181a1d
    return tint(panel < 12 ? 0x0d0d12 : 0xfffefd, Math.min(1, 0.63 + 21 * gap))
  })
  const material = standard(0xffffff, 0, 0.45, { map, bumpMap: map, bumpScale: 0.008 })
  orb(g, material, 0, 0, 0, 0.51).rotation.z = 0.22
}

function beach(g) {
  const colors = [0xff1812, 0xffda06, 0x0465ed, 0xffffff, 0x09ba62, 0xffdc03]
  const map = skin((x, y, z, theta, phi) => {
    if (Math.abs(y) > 0.95) return 0xfff8d8
    const stripe = (phi * 3) / PI
    return tint(colors[Math.floor(stripe)], Math.abs(stripe - Math.round(stripe)) < 0.014 ? 0.65 : 1)
  })
  const ball = group(g)
  ball.rotation.set(0.16, 0.64, -0.73)
  orb(ball, standard(0xffffff, 0, 0.29, { map, bumpMap: map, bumpScale: 0.003 }), 0, 0, 0, 0.47)
  cyl(ball, M.white, 0, 0.469, 0, 0.046, 0.012)
}

function eight(g) {
  const map = paint(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#08080c'
    ctx.fillRect(0, 0, w, h)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 80px Arial'
    for (const x of [w * 0.25, w * 0.75]) {
      ctx.fillStyle = '#fffff2'
      ctx.beginPath()
      ctx.arc(x, h / 2, 45, 0, 2 * PI)
      ctx.fill()
      ctx.fillStyle = '#060608'
      ctx.fillText('8', x, h / 2 + 4)
    }
  })
  orb(g, finish(map, 0.19), 0, 0, 0, 0.36).rotation.set(-0.38, 0.17, 0.27, 'YXZ')
}

// A single closed seam wraps both lobes of a baseball or a tennis ball.
function stitched(g, baseball) {
  const r = baseball ? 0.32 : 0.3
  const a = baseball ? 0.72 : 0.69,
    b = 1 - a
  const point = (t) =>
    V(
      a * Math.cos(t) + b * Math.cos(3 * t),
      a * Math.sin(t) - b * Math.sin(3 * t),
      2 * Math.sqrt(a * b) * Math.sin(2 * t),
    )
  const ball = group(g)
  ball.rotation.set(-0.21, 0.13, baseball ? -0.58 : 0.35)
  orb(ball, standard(baseball ? 0xfff7db : 0xcef514, 0, 0.87), 0, 0, 0, r)
  const path = Array.from({ length: 121 }, (_, i) =>
    point((i * PI) / 60)
      .multiplyScalar(r - (baseball ? 0.001 : 0.015))
      .toArray(),
  )
  cable(ball, baseball ? standard(0xa35136) : M.paper, path, baseball ? 0.004 : 0.021, 180)
  if (!baseball) return
  for (let i = 0; i < 78; i++) {
    const t = (i * 2 * PI) / 78
    const p = point(t),
      tangent = point(t + 0.01)
        .sub(point(t - 0.01))
        .normalize()
    const across = p.clone().cross(tangent)
    const middle = p.multiplyScalar(r + 0.001)
    for (const side of [-1, 1]) {
      const end = middle
        .clone()
        .addScaledVector(across, 0.021 * side)
        .addScaledVector(tangent, -0.013)
      rod(ball, M.red, middle.toArray(), end.toArray(), 0.0045, 5)
    }
  }
}

function marble(g) {
  const map = skin((x, y, z) => {
    const ribbon = y - 0.18 * Math.sin(2.6 * x + 3 * z)
    if (Math.abs(ribbon) < 0.163) return 0x101586
    if (Math.abs(ribbon) < 0.24) return ribbon < 0 ? 0x03edff : 0xcd20c6
    return tint(0xd1fbff, 0.81 + 0.19 * Math.cos(10 * ribbon))
  })
  const resin = finish(map, 0.09)
  resin.metalness = 0.27
  orb(g, resin, 0, 0, 0, 0.29).rotation.z = -0.45
}

function golf(g) {
  const rows = 18
  const map = skin((x, y, z, theta, phi) => {
    const row = Math.round((rows * theta) / PI)
    const columns = Math.max(1, Math.round(2 * rows * Math.sin((row * PI) / rows)))
    const col = (columns * phi) / (2 * PI) + 0.5 * (row % 2)
    const u = columns === 1 ? 0 : col - Math.round(col)
    const d = Math.hypot(u, (theta * rows) / PI - row)
    return tint(0xffffff, 0.6 + 0.4 * Math.min(1, (d / 0.445) ** 2))
  })
  orb(g, standard(0xffffff, 0, 0.42, { map, bumpMap: map, bumpScale: 0.014 }), 0, 0, 0, 0.26)
}

function superball(g) {
  const map = skin((x, y) => {
    const latitude = Math.abs(y)
    if (latitude < 0.13) return 0xffac15
    if (latitude < 0.22) return 0xfff7cf
    return 0xff3805
  }, 256)
  orb(g, finish(map, 0.24), 0, 0, 0, 0.25).rotation.set(0.28, 0, 0.57)
}

function rainbow(g) {
  const colors = [0xfc303a, 0xffef04, 0x05f67d, 0xfb33d5, 0x361fdb, 0x00efff, 0xfff5e5]
  const map = skin((x, y, z, theta, phi) => {
    const row = (theta * 16) / PI
    const j = Math.floor(row)
    const columns = Math.round(32 * Math.sin(((j + 0.5) * PI) / 16))
    const col = ((phi * columns) / (2 * PI) + 0.5 * (j % 2)) % columns
    const i = Math.floor(col)
    // A fixed hash keeps the colored flecks stable on every copy of the ball.
    const seed = Math.abs(Math.sin(i * 35.7 + j * 17.3) * 23567.8)
    const dx = col - i - 0.5 + 0.08 * Math.sin(seed)
    const dy = row - j - 0.5 + 0.08 * Math.cos(seed)
    if (dx * dx + dy * dy > 0.17) return 0x1b95ff
    return colors[Math.floor(seed) % colors.length]
  })
  orb(g, finish(map, 0.3), 0, 0, 0, 0.455).rotation.z = 0.4
}

const models = {
  bowling,
  basketball,
  soccer,
  beach,
  eight,
  marble,
  golf,
  superball,
  rainbow,
  baseball: (g) => stitched(g, true),
  tennis: (g) => stitched(g, false),
}

export function sport(g, type) {
  models[type](g)
}
