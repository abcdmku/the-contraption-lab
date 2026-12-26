import * as T from 'three'
import { paint, standard, mat as M } from './materials.js'
import { V, PI, group, orb, ring, cyl, cable, rod } from './shapes.js'

// Three's sphere UVs put +Z at u = 1/4. Work in unit-sphere coordinates so
// the grain, panel lines and dimples stay continuous at the texture seam.
function skin(sample, width = 256) {
  const map = paint(width, width / 2, (ctx, w, h) => {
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
  // Keep paint edges sharp on close-ups. Mip levels keep small stitches
  // and speckles from flickering in the parts bin and on distant rolls.
  map.anisotropy = 1
  map.magFilter = T.NearestFilter
  map.minFilter = T.NearestMipmapNearestFilter
  return map
}

function tint(color, level) {
  return (
    (((color >> 16) * level) << 16) | ((((color >> 8) & 255) * level) << 8) | (((color & 255) * level) | 0)
  )
}

function bowling(g) {
  const radius = 0.56
  const sockets = [
    [V(-0.27, 0.49, 0.83).normalize(), 0.139],
    [V(0.13, 0.62, 0.78).normalize(), 0.139],
    [V(0.17, 0.155, 0.97).normalize(), 0.165],
  ]
  const cutoffs = sockets.map(([n, r]) => ({
    n,
    hole: Math.sqrt(1 - r * r),
    lip: Math.sqrt(1 - (r + 0.057) ** 2),
  }))
  // Chips of dark jade and lime are set in the green lacquer. Use 3D
  // cells so the flecks don't narrow into pinstripes at the sphere's poles.
  const chips = [0x00631d, 0x008315, 0x00ac0b, 0x00ce0f, 0x00ce0f, 0x12e910, 0x50fb12]
  function grain(x, y, z, size) {
    const t =
      Math.sin(Math.floor(x * size) * 7.1 + Math.floor(y * size) * 13.5 + Math.floor(z * size) * 21.7) *
      1327
    return t - Math.floor(t)
  }
  const map = skin((x, y, z) => {
    for (const { n, hole, lip } of cutoffs) {
      const depth = x * n.x + y * n.y + z * n.z
      if (depth > hole) return null
      if (depth > lip) return y < n.y ? 0x79ff40 : 0x005113
    }
    const tone = 0.72 * grain(x, y, z, 7) + 0.28 * grain(x, y, z, 21)
    return chips[Math.floor(tone * chips.length)]
  })
  const shell = standard(0xffffff, 0, 0.26, { map, alphaTest: 0.45 })
  orb(g, shell, 0, 0, 0, radius)
  const inner = standard(0x010811, 0, 0.92, { side: T.BackSide })
  const lip = standard(0x00230d, 0, 0.52)
  for (const [n, r] of sockets) {
    const socket = group(g)
    socket.quaternion.setFromUnitVectors(V(0, 0, 1), n)
    const z = radius * Math.sqrt(1 - r * r)
    cyl(socket, inner, 0, 0, z - 0.09, r * radius, 0.18, 'z')
    ring(socket, lip, 0, 0, z - 0.003, r * radius, 0.011, 'z')
  }
}

function basketball(g) {
  const map = skin((x, y, z, theta, phi) => {
    const channel = Math.min(Math.abs(y), Math.abs(x), Math.abs(Math.abs(x) - 0.43 - 0.59 * y * y))
    if (channel < 0.045) return 0x2f0c0a
    if (channel < 0.071) return 0xd94a03
    if (channel < 0.093) return 0xffe151
    // Stagger the little rubber pebbles in adjacent rows.
    const row = 19 * theta
    const columns = Math.max(1, Math.round(119 * Math.sin((Math.floor(row) + 0.5) / 19)))
    const col = (phi * columns) / (2 * PI) + (Math.floor(row) % 2) * 0.5
    const edge = Math.hypot((row % 1) - 0.5, (col % 1) - 0.5)
    return edge < 0.28 ? 0xffcb27 : edge < 0.52 ? 0xffac03 : 0xf88b00
  })
  const leather = standard(0xffffff, 0, 0.53, { map })
  orb(g, leather, 0, 0, 0, 0.53).rotation.set(-0.15, 0.12, -0.38)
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
    if (panel < 12 || gap < 0.008) return 0x01030a
    return gap < 0.017 ? 0xb2bbd4 : 0xfffef6
  })
  const material = new T.MeshPhysicalMaterial({ map, roughness: 0.81, specularIntensity: 0.025 })
  orb(g, material, 0, 0, 0, 0.51).rotation.set(0.27, -0.12, 0.22)
}

function beach(g) {
  const colors = [0x075bfa, 0xff1708, 0xffec00, 0xfffdf0]
  const map = skin((x, y, z, theta, phi) => {
    if (Math.abs(y) > 0.937) return 0xfff8d8
    const stripe = (phi * 4) / PI
    return tint(colors[Math.floor(stripe) % 4], Math.abs(stripe - Math.round(stripe)) < 0.024 ? 0.64 : 1)
  })
  const ball = group(g)
  ball.rotation.set(0.52, -0.18, -0.66)
  orb(ball, standard(0xffffff, 0, 0.3, { map }), 0, 0, 0, 0.47)
  cyl(ball, M.white, 0, 0.469, 0, 0.046, 0.012)
}

function eight(g) {
  // Letter the two ivory inlays directly on the sphere. The two counters
  // stay open at board scale, independent of the user's installed fonts.
  const map = skin((x, y) => {
    const distance = x * x + y * y
    if (distance > 0.36) return 0x050719
    if (distance > 0.32) return 0x9faac7
    const u = Math.abs(x),
      v = Math.abs(y)
    const hole = u < 0.112 && Math.abs(v - 0.193) < 0.103
    const ink = u < 0.276 && v < 0.448 && u + v < 0.632 && u - v < 0.215
    return ink && !hole ? 0x020514 : 0xfffef2
  })
  // Keep the black ink and its two tiny openings distinct when the light
  // passes over the digit. The scene's coverage pass smooths the boundary.
  map.minFilter = T.NearestFilter
  map.generateMipmaps = false
  const resin = new T.MeshPhysicalMaterial({ map, roughness: 0.45, specularIntensity: 0.036 })
  orb(g, resin, 0, 0, 0, 0.36).rotation.set(-0.2, 0.04, 0.05)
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
  ball.rotation.set(-0.18, 0.12, baseball ? -0.91 : 0.35)
  orb(ball, standard(baseball ? 0xfff8e8 : 0xc4f707, 0, 0.87), 0, 0, 0, r)
  const path = Array.from({ length: 121 }, (_, i) =>
    point((i * PI) / 60)
      .multiplyScalar(r - (baseball ? 0.006 : 0.015))
      .toArray(),
  )
  cable(ball, baseball ? standard(0x8e170c) : M.paper, path, baseball ? 0.013 : 0.028, 150)
  if (!baseball) return
  // Fewer, thicker stitches keep the red chevrons readable while rolling.
  for (let i = 0; i < 38; i++) {
    const t = (i * 2 * PI) / 38
    const p = point(t),
      tangent = point(t + 0.01)
        .sub(point(t - 0.01))
        .normalize()
    const across = p.clone().cross(tangent)
    const middle = p.multiplyScalar(r + 0.001)
    for (const side of [-1, 1]) {
      const end = middle
        .clone()
        .addScaledVector(across, 0.042 * side)
        .addScaledVector(tangent, -0.023)
        .setLength(r)
      rod(ball, M.red, middle.toArray(), end.toArray(), 0.009, 5)
    }
  }
}

function marble(g) {
  const map = skin((x, y, z) => {
    const ribbon = y - 0.215 * Math.sin(2.1 * x + 3 * z)
    if (Math.abs(ribbon) < 0.2) return 0x15149c
    if (Math.abs(ribbon) < 0.333) return ribbon < 0 ? 0x00b9ff : 0xdd00cb
    return Math.abs(ribbon) < 0.51 ? 0xbbfeff : 0xfffeff
  })
  orb(g, standard(0xffffff, 0, 0.23, { map }), 0, 0, 0, 0.29).rotation.z = -0.26
}

function golf(g) {
  const rows = 18
  const map = skin((x, y, z, theta, phi) => {
    const row = Math.round((rows * theta) / PI)
    const columns = Math.max(1, Math.round(2 * rows * Math.sin((row * PI) / rows)))
    const col = (columns * phi) / (2 * PI) + 0.5 * (row % 2)
    const u = columns === 1 ? 0 : col - Math.round(col)
    const d = Math.hypot(u, (theta * rows) / PI - row)
    return d < 0.23 ? 0x7183ab : d < 0.36 ? 0xc7d6ef : 0xfffef5
  })
  orb(g, standard(0xffffff, 0, 0.42, { map }), 0, 0, 0, 0.26)
}

function superball(g) {
  const map = skin((x, y) => {
    const latitude = Math.abs(y)
    if (latitude < 0.161) return 0xffdb00
    if (latitude < 0.26) return 0xfff7cf
    if (latitude < 0.33) return 0x9e1808
    return 0xff2700
  })
  orb(g, standard(0xffffff, 0, 0.29, { map }), 0, 0, 0, 0.25).rotation.set(0.28, 0, 0.57)
}

function rainbow(g) {
  const colors = [0xff0016, 0xffed00, 0x05ff68, 0xff00db, 0x3034ff, 0x00faff, 0xff8e02]
  const rows = 13
  const map = skin((x, y, z, theta, phi) => {
    const row = (theta * rows) / PI
    const j = Math.floor(row)
    const columns = Math.round(2 * rows * Math.sin(((j + 0.5) * PI) / rows))
    const col = ((phi * columns) / (2 * PI) + 0.5 * (j % 2)) % columns
    const i = Math.floor(col)
    // A fixed hash keeps the colored flecks stable on every copy of the ball.
    const seed = Math.abs(Math.sin(i * 35.7 + j * 17.3) * 23567.8)
    const dx = col - i - 0.5 + 0.08 * Math.sin(seed)
    const dy = row - j - 0.5 + 0.08 * Math.cos(seed)
    if (Math.abs(dx) + Math.abs(dy) > 0.71) return 0x0e29bd
    if (dx < -0.19 && dy < -0.19) return 0xecfbff
    return colors[Math.floor(seed) % colors.length]
  })
  orb(g, standard(0xffffff, 0, 0.4, { map }), 0, 0, 0, 0.455).rotation.z = 0.4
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
