import { box, group, cyl, bolt, ring, orb, rod, PI } from '../../shapes.js'
import { mat as M, standard } from '../../materials.js'

const glow = standard(0xffbd11, 0, 0.28, { emissive: 0xff6013, emissiveIntensity: 2 })
const green = standard(0x9aff18, 0, 0.3, { emissive: 0x48dd00, emissiveIntensity: 1.6 })

function smelter(g) {
  box(g, M.gun, 0, 0.54, 0, 1.94, 0.89, 1.23, 0.09)
  box(g, M.red, 0, 1.08, 0, 2.06, 1.1, 1.31, 0.13)
  box(g, M.iron, 0, 1.64, 0, 2.18, 0.18, 1.25)
  box(g, M.copper, 0, 1.82, 0, 1.87, 0.27, 1.1, 0.03)
  box(g, M.chrome, 0, 1.96, 0, 2.06, 0.08, 1.22, 0.02)
  box(g, M.stripe, 0, 1.82, 0.56, 1.78, 0.2, 0.04)
  cyl(g, M.gun, 0, 1.05, 0.62, 0.45, 0.12, 'z')
  cyl(g, M.copper, 0, 1.05, 0.7, 0.38, 0.055, 'z')
  cyl(g, M.rubber, 0, 1.05, 0.74, 0.31, 0.045, 'z')
  const fire = group(g, 0, 0.83, 0.78, 'millFire')
  for (const i of [-1, 0, 1]) {
    cyl(fire, glow, i * 0.117, 0.15, 0, 0.01, i === 0 ? 0.43 : 0.29, 'y', 7, 0.11)
  }
  for (let i = -1; i <= 1; i++) rod(g, M.gun, [i * 0.14, 0.79, 0.83], [i * 0.14, 1.31, 0.83], 0.025)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(g, M.gun, 0.71 * sign, 0.88 + i * 0.125, 0.663, 0.25, 0.057, 0.04)
    box(g, M.iron, 0.78 * sign, 0.125, 0, 0.5, 0.22, 1.26)
    bolt(g, 0.78 * sign, 0.4, 0.64, 0.073)
  }
  cyl(g, M.chrome, 0, 0.19, 0, 0.48, 0.34, 'y', 20, 0.38)
  ring(g, M.copper, 0, 0.08, 0, 0.41, 0.062)
}
function sizer(g) {
  box(g, M.gun, 0, 0.8, -0.355, 1.9, 1.28, 0.32, 0.11)
  cyl(g, M.jade, 0, 1.29, 0, 0.88, 0.52, 'y', 20, 0.48)
  ring(g, M.steel, 0, 1.52, 0, 0.88, 0.075)
  for (const sign of [-1, 1]) {
    const r = sign < 0 ? 0.34 : 0.54
    cyl(g, M.brass, sign * 0.77, 0.79, 0, r, 0.72, 'x')
    ring(g, M.copper, sign * 1.1, 0.79, 0, r, 0.084, 'x')
    for (const k of [-1, 1])
      box(g, M.rubber, sign * 0.88, 0.79 + k * 0.087, r, 0.095, 0.236, 0.031).rotation.z = sign * k * 0.78
  }
  box(g, M.aqua, 0, 0.666, 0, 1.35, 1.27, 1.11, 0.13)
  cyl(g, M.brass, 0, 0.69, 0.544, 0.555, 0.1, 'z')
  cyl(g, M.gun, 0, 0.69, 0.616, 0.471, 0.078, 'z')
  const needle = group(g, 0, 0.69, 0.67, 'sizePointer')
  box(needle, M.cherry, 0, 0.16, 0, 0.089, 0.44, 0.064)
  cyl(needle, M.chrome, 0, 0, 0.045, 0.105, 0.1, 'z')
  orb(g, M.white, -0.25, 0.625, 0.69, 0.072)
  orb(g, M.white, 0.25, 0.625, 0.69, 0.14)
  for (const x of [-0.53, 0.53]) for (const y of [0.18, 1.156]) bolt(g, x, y, 0.556, 0.051)
}
function weighbridge(g) {
  box(g, M.iron, 0, 0.12, 0, 2.53, 0.2, 1.13, 0.038)
  box(g, M.yellow, 0, 0.31, 0, 2.29, 0.32, 1.04, 0.05)
  const plate = group(g, 0, 0.578, 0, 'weighPlate')
  box(plate, M.chrome, 0, 0, 0, 2.6, 0.2, 1.24, 0.031)
  box(plate, M.stripe, 0, 0, 0.634, 2.52, 0.145, 0.04)
  box(g, M.gun, 0, 0.248, 0.581, 1.28, 0.38, 0.15)
  for (let i = 0; i < 6; i++) box(g, M.iron, (i - 2.5) * 0.178, 0.25, 0.666, 0.13, 0.222, 0.044)
  const lit = group(g, 0, 0.25, 0.715, 'weighLamp')
  lit.visible = false
  for (let i = 0; i < 6; i++) box(lit, green, (i - 2.5) * 0.178, 0, 0, 0.13, 0.222, 0.044)
  for (const sign of [-1, 1]) bolt(g, sign * 0.889, 0.289, 0.54, 0.085)
}
function ram(g) {
  const casework = group(g, 0, 0.63, 0, 'pistonCase')
  cyl(casework, M.blue, -0.17, 0, 0, 0.487, 1.12, 'x')
  for (const x of [-0.758, 0.36]) {
    box(casework, M.iron, x, 0, 0, 0.18, 1.12, 1.01, 0.041)
    for (const y of [-0.375, 0.375]) bolt(casework, x, y, 0.511, 0.06)
  }
  for (const y of [-0.302, 0.302]) rod(casework, M.chrome, [-0.69, y, 0.439], [0.28, y, 0.439], 0.045)
  cyl(casework, M.brass, -0.248, 0.011, 0.458, 0.261, 0.113, 'z')
  cyl(casework, M.white, -0.248, 0.011, 0.524, 0.22, 0.046, 'z')
  const needle = group(casework, -0.248, 0.011, 0.578, 'ramGauge')
  box(needle, M.red, 0, 0.077, 0, 0.055, 0.227, 0.051)
  cyl(needle, M.gun, 0, 0, 0.033, 0.056, 0.05, 'z')
  const shaft = group(g, 0.638, 0.629, 0, 'pistonShaft')
  cyl(shaft, M.chrome, -0.124, 0, 0, 0.24, 0.248, 'x')
  box(g, M.yellow, 0.743, 0.625, 0, 0.21, 1.245, 1.06, 0.046)
  box(g, M.stripe, 0.743, 0.625, 0.537, 1.128, 0.173, 0.04).rotation.z = PI / 2
}
function brakes(g) {
  box(g, M.jade, 0, 0.74, -0.439, 2.22, 1.46, 0.27, 0.1)
  for (const sign of [-1, 1]) {
    const roller = group(g, sign * 0.593, 0.807, 0, sign < 0 ? 'brakeLeft' : 'brakeRight')
    cyl(roller, M.rubber, 0, 0, 0, 0.493, 1, 'z', 24)
    for (let i = 0; i < 12; i++) {
      const angle = (i * PI) / 6
      box(
        roller,
        M.iron,
        0.485 * Math.cos(angle),
        0.485 * Math.sin(angle),
        0,
        0.045,
        0.094,
        0.998,
        0,
      ).rotation.z = angle
    }
    cyl(roller, M.steel, 0, 0, 0.49, 0.39, 0.117, 'z')
    cyl(roller, M.red, 0, 0, 0.56, 0.323, 0.047, 'z')
    for (let i = 0; i < 3; i++)
      box(roller, M.brass, 0, 0, 0.597, 0.58, 0.058, 0.052).rotation.z = (i * PI) / 3
    bolt(roller, 0, 0, 0.643, 0.089)
    box(g, M.stripe, sign * 0.751, 0.105, 0.38, 0.68, 0.16, 0.13)
    box(g, M.yellow, 0.131 * sign, 0.185, 0.649, 0.339, 0.104, 0.097).rotation.z = sign * 0.642
  }
}
const builders = { smelter, sizer, weighbridge, ramPress: ram, brakeRoll: brakes }
export function build(g, type) {
  builders[type](g)
}
export function animate(n, a, time) {
  const since = time - n.pulse
  switch (n.type) {
    case 'smelter':
      a.millFire.scale.y = (n.batch ? 1.32 : 0.68) + 0.19 * Math.sin(22 * time)
      break
    case 'sizer':
      a.sizePointer.rotation.z = n.active
        ? -n.direction * 1.19 * Math.max(0, 1 - since / 1.1)
        : 0.135 * Math.sin(3 * time)
      break
    case 'weighbridge':
      a.weighLamp.visible = n.active
      a.weighPlate.position.y = n.active ? 0.499 : 0.578
      break
    case 'ramPress': {
      const stroke = n.stroke || 0
      a.pistonCase.position.x = -stroke
      a.pistonShaft.scale.x = 1 + stroke / 0.248
      a.ramGauge.rotation.z = 1.06 - stroke * 1.14
      break
    }
    case 'brakeRoll':
      a.brakeLeft.rotation.z = -time * 3 - Math.min(0.5, since) * 4 * PI
      a.brakeRight.rotation.z = -a.brakeLeft.rotation.z
      break
  }
}
