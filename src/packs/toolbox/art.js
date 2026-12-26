import { mat as M, standard } from '../../materials.js'
import { PI, box, group, cyl, ring, orb, bolt, cable, beam } from '../../shapes.js'

const red = standard(0xf21712, 0.14, 0.28)
const green = standard(0x00bc38, 0.18, 0.3)
const gold = standard(0xffd80d, 0.14, 0.35)
const ice = standard(0xaff4ff, 0.12, 0.32, { emissive: 0x469fff, emissiveIntensity: 0.83 })

function drill(g) {
  // Cast aluminium shell with black cooling slots and a sloping pistol grip.
  const grip = group(g, -0.72, 0.42)
  grip.rotation.z = -0.14
  box(grip, M.rubber, 0, 0, 0, 0.43, 0.77, 0.49, 0.073)
  box(grip, red, 0.23, 0.045, 0, 0.1, 0.19, 0.25)
  box(g, M.gun, -0.74, 0.09, 0, 0.59, 0.18, 0.55, 0.05)
  cyl(g, M.steel, -0.52, 0.88, 0, 0.401, 1.28, 'x')
  cyl(g, M.iron, -1.17, 0.88, 0, 0.32, 0.15, 'x', 24, 0.27)
  cyl(g, red, -1.04, 0.88, 0, 0.413, 0.16, 'x')
  cyl(g, M.chrome, 0.17, 0.88, 0, 0.23, 0.21, 'x', 20, 0.39)
  cyl(g, M.rubber, 0.31, 0.88, 0, 0.21, 0.14, 'x')
  ring(g, M.brass, 0.397, 0.88, 0, 0.156, 0.036, 'x')
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      box(g, M.gun, -0.86 + 0.103 * i, 0.91, 0.391 * s, 0.051, 0.234, 0.046).rotation.z = -0.24
    bolt(g, -0.18, 0.88, 0.39 * s, 0.101, 'z', M.brass)
  }
  const bit = group(g, 0.4, 0.88, 0, 'toolBit')
  cyl(bit, M.steel, -0.278, 0, 0, 0.076, 0.566, 'x')
  cyl(bit, M.iron, 0.376, 0, 0, 0.071, 0.765, 'x', 12)
  cyl(bit, red, 0.796, 0, 0, 0.003, 0.129, 'x', 12, 0.095)
  for (const s of [-1, 1]) {
    const helix = Array.from({ length: 48 }, (_, i) => {
      const t = i / 47
      return [0.73 * t, s * 0.068 * Math.cos(14 * t), s * 0.068 * Math.sin(14 * t)]
    })
    cable(bit, s > 0 ? gold : red, helix, 0.043, 40)
  }
}

function saw(g) {
  // Narrow steel blade and offset teeth let the reciprocation read in profile.
  box(g, M.blue, -0.65, 0.64, 0, 1.22, 0.85, 0.72, 0.15)
  box(g, M.iron, -0.48, 0.21, 0, 1.48, 0.3, 0.76, 0.11)
  box(g, gold, -0.48, 0.69, 0, 0.88, 0.93, 0.75, 0.123)
  cyl(g, M.gun, -0.51, 0.65, 0, 0.32, 0.78, 'z')
  ring(g, M.steel, -0.51, 0.65, 0.39, 0.25, 0.019, 'z')
  const drive = group(g, -0.51, 0.65, 0.42, 'sawCrank')
  bolt(drive, 0, 0, 0, 0.105)
  cyl(drive, red, 0.16, 0, 0, 0.063, 0.05, 'z')
  for (let i = 0; i < 3; i++) box(g, M.gun, -1.125, 0.54 + 0.135 * i, 0.36, 0.169, 0.055, 0.029)
  box(g, red, 0.096, 0.63, 0, 0.296, 0.54, 0.69, 0.058)
  box(g, M.gun, 0.225, 0.62, 0, 0.08, 0.66, 0.72)
  const blade = group(g, 0, 0, 0, 'sawBlade')
  box(blade, M.steel, 0.7, 0.676, 0, 1.166, 0.286, 0.08, 0.027)
  box(blade, M.paper, 0.7, 0.782, 0.044, 1.112, 0.047, 0.012, 0)
  for (let i = 0; i < 7; i++)
    box(blade, M.iron, 0.352 + i * 0.14, 0.513, 0, 0.105, 0.118, 0.079, 0).rotation.z = -0.65
}

function vacuum(g) {
  // A squat green canister on brass-hubbed casters.
  cyl(g, green, -0.555, 0.682, 0, 0.57, 1.043, 'x')
  orb(g, M.jade, -1.047, 0.682, 0, 0.55).scale.x = 0.365
  cyl(g, M.jade, 0.062, 0.682, 0, 0.23, 0.25, 'x', 32, 0.565)
  for (const x of [-1, -0.106]) ring(g, M.brass, x, 0.682, 0, 0.556, 0.042, 'x')
  for (const x of [-0.995, -0.097]) {
    cyl(g, M.rubber, x, 0.16, 0, 0.161, 0.9, 'z')
    cyl(g, gold, x, 0.16, 0, 0.071, 0.928, 'z')
  }
  cyl(g, M.gun, -0.54, 0.74, 0.52, 0.33, 0.108, 'z')
  ring(g, M.chrome, -0.54, 0.74, 0.59, 0.304, 0.036, 'z')
  const turbine = group(g, -0.54, 0.74, 0.6, 'vacuumImpeller')
  for (let i = 0; i < 4; i++) {
    const vane = group(turbine)
    vane.rotation.z = (i * PI) / 2
    box(vane, i === 0 ? gold : M.steel, 0, 0.154, 0, 0.108, 0.206, 0.04, 0.023).rotation.z = -0.35
  }
  cyl(turbine, red, 0, 0, 0.031, 0.095, 0.06, 'z')
  cyl(g, M.rubber, 0.478, 0.681, 0, 0.177, 0.655, 'x')
  for (let i = 0; i < 5; i++) ring(g, M.steel, 0.25 + i * 0.116, 0.68, 0, 0.186, 0.023, 'x')
  cyl(g, green, 0.961, 0.68, 0, 0.546, 0.432, 'x', 32, 0.173)
  ring(g, M.gun, 1.173, 0.68, 0, 0.526, 0.06, 'x')
  cyl(g, M.rubber, 1.209, 0.68, 0, 0.501, 0.028, 'x')
}

function magnet(g) {
  // The bright end plate is the pole that attracts the load.
  cyl(g, M.iron, -0.041, 0.8, 0, 0.484, 1.85, 'x')
  for (const s of [-1, 1]) {
    box(g, M.gun, s * 0.82, 0.8, 0, 0.23, s > 0 ? 1.59 : 1.29, 0.928, 0.054)
    for (const y of [0.345, 1.255]) bolt(g, s * 0.82, y, 0.457, 0.063)
  }
  box(g, M.chrome, 0.952, 0.8, 0, 0.1, 1.52, 0.91)
  for (let i = 0; i < 9; i++) ring(g, i % 2 ? M.copper : red, -0.638 + 0.16 * i, 0.8, 0, 0.579, 0.079, 'x')
  box(g, M.gun, 0, 0.81, 0.633, 0.478, 0.59, 0.076)
  const field = group(g, 0, 0.8, 0.688, 'magnetLight')
  beam(field, ice, [0.082, 0.241, 0], [-0.098, 0, 0], 0.102, 0.034)
  beam(field, ice, [-0.098, 0, 0], [0.098, 0, 0], 0.087, 0.034)
  beam(field, ice, [0.098, 0, 0], [-0.082, -0.241, 0], 0.102, 0.034)
  field.visible = false
}

const builders = { drill, powerSaw: saw, vacuum, electromagnet: magnet }
export function build(g, type) {
  builders[type](g)
  const z = type === 'electromagnet' ? 0.51 : 0.37
  cyl(g, M.brass, -0.74, 0.22, z - 0.09, 0.101, 0.18, 'z')
  cyl(g, M.rubber, -0.74, 0.22, z, 0.063, 0.017, 'z')
}

export function animate(n, a, time) {
  if (!n.active) return
  const t = time - n.activatedAt
  if (a.toolBit) {
    a.toolBit.rotation.x = 28 * t
    a.toolBit.position.x = 0.4 + n.travel
  } else if (a.vacuumImpeller) {
    a.vacuumImpeller.rotation.z = -16 * t
  } else if (a.sawBlade) {
    a.sawCrank.rotation.z = 55 * t
    a.sawBlade.position.x = n.travel
  } else if (a.magnetLight) {
    a.magnetLight.visible = !!n.on
    a.magnetLight.scale.y = 0.94 + 0.13 * Math.sin(18 * t)
  }
}
