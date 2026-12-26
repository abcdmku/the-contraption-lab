import { box, group, cyl, bolt, ring, orb, cable, beam, PI } from '../../shapes.js'
import { mat as M, standard } from '../../materials.js'

const cyan = standard(0x8efcff, 0.1, 0.15, { emissive: 0x00eaff, emissiveIntensity: 1.2 })
const gold = standard(0xffcf0d, 0.18, 0.34)

function bearing(g, x, depth) {
  cyl(g, M.gun, x, 0.24, 0, 0.234, depth + 0.03, 'z')
  const axle = group(g, x, 0.24, 0, 'fixedBearing')
  for (const side of [-1, 1]) {
    const cap = group(axle, 0, 0, side * (depth / 2 + 0.02))
    if (side < 0) cap.rotation.y = PI
    ring(cap, M.brass, 0, 0, 0, 0.17, 0.037, 'z')
    bolt(cap, 0, 0, 0, 0.095)
  }
}

function trapDoor(g) {
  const depth = 1.2
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.52
    box(g, i % 2 ? M.oak : M.honey, x, 0.257, 0, 0.51, 0.434, depth - 0.08, 0.025)
    for (const sign of [-1, 1]) bolt(g, x, 0.48, 0.39 * sign, 0.04, 'y')
  }
  for (const sign of [-1, 1]) {
    const z = sign * 0.567
    box(g, M.gun, 0.07, 0.075, z, 3.03, 0.146, 0.066)
    box(g, M.iron, -0.82, 0.24, z, 1.12, 0.21, 0.07)
    for (const x of [-1.02, -0.53]) bolt(g, x, 0.244, z, 0.065)
    box(g, M.stripe, 0.965, 0.26, z, 1.198, 0.31, 0.073)
  }
  box(g, M.stripe, 0.96, 0.469, 0, 1.18, 0.016, 1.14, 0)
  box(g, M.iron, 1.547, 0.239, 0, 0.102, 0.458, depth)
  bearing(g, -3.2 * 0.44, depth)
  const latch = group(g, 1.18, 0.24, 0.633, 'hatchLatch')
  box(latch, M.cherry, 0.15, 0, 0, 0.51, 0.16, 0.081)
  bolt(latch, 0, 0, 0.041, 0.084, 'z', gold)
}

function springboard(g) {
  const depth = 1.15
  box(g, M.gun, 0.047, 0.07, 0, 3.254, 0.095, depth - 0.18)
  box(g, M.blue, 0.031, 0.322, 0, 3.32, 0.222, depth, 0.055)
  box(g, M.white, 0.092, 0.45, 0, 3.194, 0.05, depth)
  box(g, M.cherry, 1.386, 0.28, 0, 0.62, 0.394, depth + 0.02, 0.044)
  for (let i = 0; i < 3; i++) {
    box(g, M.white, 1.128 + i * 0.21, 0.471, 0, 0.09, 0.024, depth)
    for (const side of [-1, 1])
      box(g, M.white, 1.16 + i * 0.21, 0.283, side * 0.59, 0.096, 0.342, 0.019, 0).rotation.z = -0.3
  }
  for (const side of [-1, 1]) {
    const z = side * 0.51
    const points = Array.from({ length: 97 }, (_, i) => {
      const a = (i / 96) * 16 * PI
      return [-1.22 + (2.268 * i) / 96, 0.158 + Math.sin(a) * 0.107, z + Math.cos(a) * 0.095]
    })
    cable(g, M.brass, points, 0.038, 120)
    bolt(g, 0.867, 0.334, z, 0.061)
  }
  bearing(g, -3.4 * 0.44, depth)
}

function bikePump(g) {
  const x = -0.58
  box(g, M.gun, x, 0.078, 0, 1.25, 0.156, 0.842, 0.043)
  for (const side of [-1, 1]) {
    box(g, M.iron, x + side * 0.43, 0.163, 0, 0.305, 0.049, 0.684)
    for (let i = -1; i <= 1; i++) box(g, M.rubber, x + side * 0.43, 0.19, i * 0.172, 0.26, 0.027, 0.077)
  }
  cyl(g, M.cherry, x, 0.706, 0, 0.234, 1.057)
  for (const y of [0.24, 1.177]) cyl(g, M.brass, x, y, 0, 0.256, 0.122)
  for (const y of [0.39, 0.51]) ring(g, M.yellow, x, y, 0, 0.235, 0.026)
  cyl(g, M.gun, x, 0.84, 0.212, 0.228, 0.145, 'z')
  cyl(g, M.white, x, 0.84, 0.287, 0.183, 0.022, 'z')
  const needle = group(g, x, 0.84, 0.31, 'pressureGauge')
  box(needle, M.red, 0, 0.059, 0, 0.039, 0.187, 0.025)
  cyl(needle, M.gun, 0, 0, 0.01, 0.052, 0.027, 'z')
  const handle = group(g, x, 2.2, 0, 'pumpHandle')
  cyl(handle, M.chrome, 0, -0.53, 0, 0.091, 1.06)
  cyl(handle, M.brass, 0, 0, 0, 0.1, 1.22, 'x')
  for (const sign of [-1, 1]) {
    cyl(handle, M.rubber, 0.39 * sign, 0, 0, 0.119, 0.5, 'x')
    for (let i = 0; i < 3; i++) ring(handle, M.iron, (0.24 + i * 0.135) * sign, 0, 0, 0.118, 0.018, 'x')
  }
  cable(
    g,
    M.rubber,
    [
      [-0.37, 0.287, 0],
      [-0.097, 0.443, 0],
      [0.188, 0.121, 0],
      [0.423, 0.099, 0],
      [0.715, 0.13, 0],
      [0.76, 0.333, 0],
    ],
    0.062,
  )
  cyl(g, M.gun, 0.76, 0.408, 0, 0.204, 0.235, 'y', 12)
  cyl(g, M.brass, 0.76, 0.563, 0, 0.108, 0.181)
  ring(g, M.copper, 0.76, 0.62, 0, 0.111, 0.031)
  const skin = group(g, 0.76, 0.64, 0, 'pumpSkin')
  cyl(skin, M.lime, 0, 0.069, 0, 0.041, 0.139, 'y', 12, 0.11)
  orb(skin, M.lime, 0, 0.76, 0, 0.62).scale.y = 1.09
  skin.scale.setScalar(0.26)
}

function gravityPad(g) {
  box(g, M.gun, 0, 0.087, 0, 2.59, 0.174, 1.17, 0.042)
  box(g, M.blue, 0, 0.29, 0, 2.62, 0.293, 1.16, 0.065)
  box(g, M.aqua, 0, 0.465, 0, 2.565, 0.17, 1.17, 0.043)
  for (let i = -4; i <= 4; i++) box(g, cyan, i * 0.264, 0.546, 0, 0.144, 0.026, 1)
  for (const sign of [-1, 1]) {
    box(g, M.steel, sign * 1.166, 0.262, 0, 0.208, 0.436, 1.21)
    bolt(g, sign * 1.166, 0.26, 0.614, 0.076)
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.67
      for (const s of [-1, 1])
        beam(g, gold, [x + 0.204 * s, 0.156, sign * 0.602], [x, 0.368, sign * 0.602], 0.111, 0.05)
    }
  }
  for (let i = 0; i < 3; i++) {
    const wave = group(g, 0, 0.555, 0, 'liftWave' + i)
    ring(wave, cyan, 0, 0, 0, 0.75, 0.031).scale.y = 0.54
    wave.visible = false
  }
}

const models = { trapDoor, springboard, bikePump, gravityPad }
export function build(g, type) {
  models[type](g)
}

export function animate(n, groups, time) {
  switch (n.type) {
    case 'trapDoor':
      groups.hatchLatch.rotation.z = n.active ? -Math.min(1.26, 18 * (time - n.pulse)) : 0
      groups.fixedBearing.rotation.z = -(n.sweep || 0)
      break
    case 'springboard':
      groups.fixedBearing.rotation.z = -(n.sweep || 0)
      break
    case 'bikePump': {
      const stroke = n.stroke || 0
      groups.pumpHandle.position.y = 2.2 - 0.83 * stroke
      groups.pressureGauge.rotation.z = 1.15 - 2.3 * (n.released ? 0 : stroke)
      groups.pumpSkin.visible = !n.released
      groups.pumpSkin.scale.setScalar(0.26 + 0.74 * Math.cbrt(stroke))
      break
    }
    case 'gravityPad':
      for (let i = 0; i < 3; i++) {
        const wave = groups['liftWave' + i]
        const t = (time * 1.36 + i / 3) % 1
        wave.visible = n.lifting && t < 0.94
        wave.position.y = 0.57 + 2.4 * t
        wave.scale.set(1.4 - t, 1, 1.4 - t)
      }
      break
  }
}
