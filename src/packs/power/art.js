import * as T from 'three'
import { mat as M, standard } from '../../materials.js'
import { group, box, bolt, cyl, orb, ring, beam, rod, PI } from '../../shapes.js'

const ink = standard(0x091739, 0.25, 0.4)
const enamel = standard(0x006467, 0.22, 0.24)
const pvCell = standard(0x1931b6, 0.34, 0.2)
const phosphor = (color) => new T.MeshBasicMaterial({ color, toneMapped: false })
const green = phosphor(0x6cff43)
const aqua = phosphor(0x66edff)
const amber = phosphor(0xffec36)

// Recessed operating lamp. The unlit lens stays visible until current arrives.
function status(g, x, y, z, r = 0.083) {
  cyl(g, M.gun, x, y, z, r * 1.4, 0.065, 'z', 16)
  cyl(g, M.red, x, y, z + 0.034, r, 0.021, 'z', 16)
  const on = group(g, x, y, z + 0.049, 'powerLight')
  on.visible = false
  cyl(on, green, 0, 0, 0, r, 0.018, 'z', 16)
}

function battery(g) {
  box(g, M.gun, 0, 0.715, 0, 1.42, 1.4, 0.82, 0.074)
  box(g, M.yellow, 0, 0.721, 0, 1.446, 0.959, 0.846, 0.05)
  box(g, M.rubber, 0, 1.325, 0, 1.445, 0.22, 0.85, 0.04)
  for (const s of [-1, 1]) {
    const x = s * 0.42
    cyl(g, s < 0 ? M.iron : M.red, x, 1.461, 0, 0.234, 0.123)
    cyl(g, M.steel, x, 1.565, 0, 0.15, 0.166, 'y', 8)
    cyl(g, M.gun, x, 1.649, 0, 0.067, 0.007, 'y', 10)
    box(g, M.white, x, 1.313, 0.435, 0.23, 0.052, 0.022, 0.005)
    if (s > 0) box(g, M.white, x, 1.313, 0.435, 0.052, 0.185, 0.023, 0.005)
    for (let i = 0; i < 4; i++) box(g, M.brass, 0.603 * s, 0.424 + 0.195 * i, 0, 0.091, 0.105, 0.849, 0.015)
  }
  box(g, M.rubber, 0, 0.725, 0.427, 0.97, 0.79, 0.052, 0.064)
  for (let i = 0; i < 4; i++) {
    const y = 0.466 + 0.173 * i
    box(g, enamel, 0, y, 0.456, 0.73, 0.119, 0.022, 0.015)
    const bar = group(g, 0, y, 0.471, 'charge' + i)
    bar.visible = false
    box(bar, i < 2 ? amber : green, 0, 0, 0, 0.73, 0.119, 0.018, 0.009)
  }
  status(g, 0, 0.124, 0.4, 0.065)
}

function solar(g) {
  box(g, M.gun, 0, 0.057, 0, 1.48, 0.112, 0.796, 0.043)
  box(g, M.brass, 0, 0.146, 0, 1.365, 0.101, 0.75)
  cyl(g, M.steel, 0, 0.302, 0, 0.135, 0.36)
  const panel = group(g, 0, 0.973, 0)
  panel.rotation.x = -0.22
  box(panel, M.iron, 0, 0, 0, 2.098, 1.138, 0.168, 0.043)
  box(panel, M.steel, 0, 0, 0.079, 2.076, 1.117, 0.053)
  box(panel, ink, 0, 0, 0.111, 1.955, 1.023, 0.034, 0.014)
  for (let col = 0; col < 5; col++) {
    const x = 0.384 * (col - 2)
    const lit = group(panel, x, 0, 0.166, 'cells' + col)
    lit.visible = false
    for (const y of [-0.24, 0.24]) {
      box(panel, pvCell, x, y, 0.133, 0.35, 0.445, 0.051, 0.03)
      for (const s of [-1, 1]) box(panel, M.aqua, x + s * 0.089, y, 0.161, 0.018, 0.383, 0.008, 0)
      box(lit, aqua, 0, y, 0, 0.305, 0.055, 0.008, 0)
    }
  }
  box(panel, M.chrome, 0, 0, 0.168, 1.95, 0.03, 0.01, 0)
  for (const s of [-1, 1]) {
    bolt(g, s * 0.576, 0.206, 0, 0.062, 'y')
    cyl(g, M.brass, s * 1.014, 0.929, 0, 0.124, 0.071, 'x', 16)
  }
  status(g, 0, 0.113, 0.365, 0.071)
}

function dynamo(g) {
  box(g, M.iron, 0, 0.066, 0, 1.875, 0.129, 1.145, 0.047)
  box(g, enamel, 0, 0.695, -0.084, 1.697, 1.222, 0.894, 0.109)
  box(g, M.yellow, 0, 1.353, -0.034, 1.898, 0.193, 1.083, 0.058)
  for (let i = 0; i < 8; i++) {
    box(g, M.gun, -0.74 + i * 0.212, 1.35, 0.512, 0.087, 0.151, 0.027, 0.004).rotation.z = -0.48
  }
  box(g, M.gun, 0.564, 0.65, 0.384, 0.54, 0.983, 0.107, 0.046)
  cyl(g, M.steel, 0.565, 0.661, 0.441, 0.103, 0.79, 'y', 12)
  for (let i = 0; i < 7; i++) cyl(g, M.copper, 0.561, 0.334 + i * 0.085, 0.45, 0.15, 0.069, 'y', 18)
  status(g, 0.558, 1.015, 0.451, 0.078)
  const fly = group(g, -0.269, 0.695, 0.48, 'flywheel')
  cyl(g, M.rubber, -0.269, 0.695, 0.36, 0.57, 0.097, 'z')
  ring(fly, M.red, 0, 0, 0, 0.481, 0.087, 'z')
  ring(fly, M.chrome, 0, 0, 0.062, 0.505, 0.024, 'z')
  for (let i = 0; i < 5; i++) {
    const spoke = group(fly)
    spoke.rotation.z = i * PI * 0.4
    box(spoke, M.yellow, 0, 0.251, 0, 0.122, 0.373, 0.101)
  }
  cyl(fly, M.steel, 0, 0, 0, 0.154, 0.16, 'z')
  bolt(fly, 0, 0, 0.069, 0.083)
  orb(fly, M.white, 0, 0.472, 0.073, 0.049)
}

function relay(g) {
  box(g, M.gun, 0, 0.117, 0, 1.53, 0.234, 0.748, 0.052)
  box(g, M.red, 0, 0.771, -0.058, 1.284, 1.351, 0.621, 0.148)
  for (const s of [-1, 1]) {
    const x = 0.699 * s
    cyl(g, M.brass, x, 0.69, 0, 0.1, 0.885, 'y', 12)
    for (let y of [0.354, 1.071]) cyl(g, M.iron, x, y, 0, 0.104, 0.127, 'y', 10)
  }
  cyl(g, M.iron, 0, 0.846, 0.22, 0.612, 0.16, 'z', 40)
  ring(g, M.brass, 0, 0.846, 0.301, 0.56, 0.045, 'z')
  cyl(g, M.white, 0, 0.846, 0.304, 0.525, 0.024, 'z', 40)
  for (let i = 0; i < 12; i++) {
    const tick = group(g, 0, 0.846, 0.321)
    tick.rotation.z = (i * PI) / 6
    box(
      tick,
      i === 0 ? M.red : ink,
      0,
      0.431,
      0,
      i % 3 === 0 ? 0.069 : 0.039,
      i % 3 === 0 ? 0.123 : 0.077,
      0.021,
      0.005,
    )
  }
  const dial = group(g, 0, 0.846, 0.35, 'timeHand')
  box(dial, M.red, 0, 0.176, 0, 0.082, 0.484, 0.039, 0.015)
  cyl(g, ink, 0, 0.846, 0.367, 0.103, 0.047, 'z', 16)
  status(g, 0, 0.128, 0.365, 0.074)
}

function striker(g) {
  box(g, M.iron, -0.344, 0.099, 0, 1.312, 0.191, 0.894, 0.038)
  box(g, M.blue, -0.453, 0.597, 0, 1.09, 1.069, 0.806, 0.111)
  box(g, M.yellow, -0.46, 1.107, 0, 1.072, 0.155, 0.812, 0.064)
  for (const y of [0.25, 0.943]) {
    for (const x of [-0.871, -0.043]) bolt(g, x, y, 0.387, 0.053)
  }
  for (const s of [-1, 1])
    beam(g, M.white, [-0.674, 0.6 + 0.252 * s, 0.425], [-0.318, 0.6, 0.425], 0.149, 0.041)
  status(g, -0.815, 0.594, 0.417, 0.076)
  cyl(g, ink, 0.104, 0.604, 0, 0.413, 0.23, 'x')
  for (let i = 0; i < 6; i++) cyl(g, M.copper, 0.208 + 0.09 * i, 0.604, 0, 0.304, 0.075, 'x', 20)
  const rodGroup = group(g, 0.21, 0.604, 0, 'pushRod')
  rod(rodGroup, M.steel, [0, 0, 0], [0.572, 0, 0], 0.18, 16)
  const pad = group(g, 0.829, 0.604, 0, 'pushPad')
  cyl(pad, M.iron, -0.065, 0, 0, 0.366, 0.123, 'x')
  box(pad, M.cherry, 0.058, 0, 0, 0.223, 1.071, 0.869, 0.076)
  box(pad, M.rubber, 0.153, 0, 0, 0.036, 0.922, 0.799, 0.014)
}

const factories = { battery, solar, dynamo, relay, striker }
export function build(g, type) {
  factories[type](g)
}

export function animate(n, a, t) {
  const elapsed = n.active ? t - n.activatedAt : 0
  a.powerLight.visible = n.active
  switch (n.type) {
    case 'battery': {
      for (let i = 0; i < 4; i++) a['charge' + i].visible = n.active && elapsed > i * 0.055
      break
    }
    case 'solar': {
      for (let i = 0; i < 5; i++) {
        const band = a['cells' + i]
        band.visible = n.charge > i * 0.2
        band.position.y = 0.144 * Math.sin(t * 7 - i * 0.9)
      }
      break
    }
    case 'dynamo':
      a.flywheel.rotation.z = -9 * elapsed
      break
    case 'relay':
      a.timeHand.rotation.z = n.started === undefined ? 0 : -2 * PI * Math.min(1, t - n.started)
      break
    case 'striker': {
      const dt = t - n.pulse
      const stroke = 0.88 * Math.max(0, Math.min(dt / 0.05, (0.36 - dt) / 0.31))
      a.pushPad.position.x = 0.829 + stroke
      a.pushRod.scale.x = 1 + stroke / 0.572
      break
    }
  }
}
