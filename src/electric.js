import * as T from 'three'
import { mat as M, standard, paint } from './materials.js'
import { PI, group, mesh, box, cyl, ring, orb, bolt, rod, cable, plate } from './shapes.js'

const enamel = standard(0x1bb625, 0.23, 0.23)
const trim = standard(0x087124, 0.21, 0.28)
const yellow = standard(0xffca0c, 0.15, 0.31)
const glass = new T.MeshPhysicalMaterial({
  color: 0xbbebff,
  roughness: 0.1,
  metalness: 0.03,
  clearcoat: 1,
  opacity: 0.29,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
})
const light = new T.MeshBasicMaterial({ color: 0xffee52, toneMapped: false })
const hot = new T.MeshBasicMaterial({ color: 0xffffe1, toneMapped: false })
const green = new T.MeshBasicMaterial({ color: 0x57ff45, toneMapped: false })

// Recessed pilot lights use a separate lens for the energized state.
// Each clone toggles its own group without changing the shared glass.
function pilot(g, x, y, z, r) {
  cyl(g, M.gun, x, y, z, r * 1.3, 0.035, 'z', 18)
  cyl(g, M.jade, x, y, z + 0.02, r, 0.015, 'z', 18)
  const lens = group(g, x, y, z + 0.03, 'powerPilot')
  lens.visible = false
  cyl(lens, green, 0, 0, 0, r, 0.012, 'z', 18)
  cyl(lens, hot, -0.2 * r, 0.19 * r, 0.008, r * 0.36, 0.007, 'z', 12)
}

function lathe(g, material, x, profile) {
  const pts = profile.map(([r, y]) => new T.Vector2(r, y))
  return mesh(g, new T.LatheGeometry(pts, 40), material, x, 0, 0)
}

function motor(g) {
  for (let side of [-1, 1]) {
    const x = side * 0.46
    box(g, M.gun, x, 0.055, 0, 0.33, 0.11, 0.96, 0.044)
    box(g, M.red, x, 0.146, 0, 0.31, 0.13, 0.89, 0.034)
    box(g, M.red, x, 0.375, 0, 0.23, 0.44, 0.48, 0.06)
    for (let z of [-0.337, 0.337]) bolt(g, x, 0.21, z, 0.055, 'y')
  }

  const drum = group(g, 0.053, 0.88, -0.059, 'motorHousing')
  cyl(drum, M.red, 0, 0, 0, 0.426, 1.16, 'x', 48)
  for (let side of [-1, 1]) {
    cyl(drum, M.gun, side * 0.51, 0, 0, 0.435, 0.072, 'x', 48)
    ring(drum, M.brass, side * 0.452, 0, 0, 0.417, 0.023, 'x')
    orb(drum, M.red, side * 0.57, 0, 0, 0.4).scale.x = 0.404
    cyl(drum, M.iron, side * 0.71, 0, 0, 0.193, 0.075, 'x')
    cyl(drum, M.chrome, side * 0.77, 0, 0, 0.112, 0.124, 'x')
    for (let j = 0; j < 12; j++) {
      const vent = group(drum)
      vent.rotation.x = (j * PI) / 6
      box(vent, M.gun, side * 0.687, 0.264, 0, 0.018, 0.108, 0.034, 0.008).rotation.z = side * 0.35
    }
  }
  for (let i = 0; i < 5; i++) {
    box(drum, M.brass, 0, 0.13 + i * 0.043, 0.411 - i * 0.022, 0.64, 0.022, 0.052, 0.008)
  }
  box(drum, M.gun, 0.23, 0.482, -0.045, 0.433, 0.164, 0.31)
  pilot(g, 0.31, 0.825, 0.364, 0.081)
  for (let x of [0.12, 0.34]) {
    cyl(drum, M.brass, x, 0.61, -0.045, 0.063, 0.103)
    cyl(drum, x < 0.2 ? M.red : M.rubber, x, 0.65, -0.045, 0.066, 0.034)
  }
  cable(
    drum,
    M.rubber,
    [
      [0.42, 0.489, -0.056],
      [0.63, 0.482, -0.232],
      [0.68, 0.131, -0.275],
    ],
    0.032,
    16,
  )

  box(drum, M.gun, -0.536, 0, 0.313, 0.245, 0.36, 0.213)
  const pulley = group(g, -0.49, 0.88, 0.427, 'pulley')
  ring(pulley, M.rubber, 0, 0, 0, 0.35, 0.048, 'z')
  for (let z of [-0.046, 0.046]) ring(pulley, M.steel, 0, 0, z, 0.357, 0.02, 'z')
  for (let j = 0; j < 5; j++) {
    const spoke = group(pulley)
    spoke.rotation.z = (j * 2 * PI) / 5
    box(spoke, j === 0 ? M.yellow : M.chrome, 0, 0.212, 0, 0.074, 0.266, 0.057, 0.016)
  }
  cyl(pulley, M.yellow, 0, 0.327, 0.053, 0.063, 0.018, 'z', 18)
  cyl(pulley, M.gun, 0, 0.327, 0.064, 0.026, 0.01, 'z', 8)
  cyl(pulley, M.brass, 0, 0, 0, 0.131, 0.1, 'z')
  cyl(pulley, M.iron, 0, 0, 0.058, 0.074, 0.025, 'z', 6)
}

function outlet(g) {
  box(g, M.gun, 0, 0.675, -0.035, 1, 1.35, 0.34, 0.076)
  box(g, yellow, 0, 0.675, 0.048, 0.984, 1.335, 0.267, 0.074)
  pilot(g, 0.355, 0.675, 0.18, 0.085)
  const live = group(g, 0, 0.675, 0.201, 'socketPower')
  live.visible = false
  for (let s of [-1, 1]) {
    ring(live, green, 0, s * 0.299, 0, 0.272, 0.023, 'z')
    const face = group(g, 0, 0.675 + s * 0.299, 0.18)
    cyl(face, M.gun, 0, 0, 0, 0.281, 0.024, 'z')
    cyl(face, M.white, 0, 0, 0.015, 0.246, 0.026, 'z')
    for (let k of [-1, 1]) {
      box(face, M.rubber, k * 0.092, 0.052, 0.022, 0.062, k === -1 ? 0.167 : 0.134, 0.016, 0.007)
      bolt(g, 0.367 * k, 0.675 + 0.527 * s, 0.15, 0.044)
    }
    cyl(face, M.rubber, 0, -0.105, 0.022, 0.059, 0.016, 'z', 20)
    box(face, M.rubber, 0, -0.131, 0.021, 0.116, 0.06, 0.016, 0.004)
  }
  for (let i = 0; i < 4; i++) {
    box(g, M.iron, 0, 0.483 + i * 0.128, -0.203, 0.667, 0.056, 0.014)
  }
}

function lamp(g) {
  cyl(g, M.iron, 0, 0.06, 0, 0.49, 0.12, 'y', 48)
  ring(g, M.chrome, 0, 0.114, 0, 0.452, 0.036)
  cyl(g, M.white, 0, 0.179, 0, 0.292, 0.118, 'y', 48, 0.418)
  cyl(g, M.gun, 0, 0.323, 0, 0.264, 0.212, 'y', 40)
  cyl(g, M.brass, 0, 0.49, 0, 0.218, 0.147)
  for (let i = 0; i < 4; i++) ring(g, M.chrome, 0, 0.425 + i * 0.045, 0, 0.221, 0.021)
  const profile = [
    [0.189, 0.562],
    [0.204, 0.65],
    [0.227, 0.721],
    [0.28, 0.79],
    [0.35, 0.878],
    [0.408, 0.978],
    [0.444, 1.087],
    [0.45, 1.167],
    [0.44, 1.254],
    [0.415, 1.34],
    [0.364, 1.431],
    [0.283, 1.509],
    [0.197, 1.56],
    [0.105, 1.589],
    [0, 1.599],
  ]
  lathe(g, glass, 0, profile).castShadow = false
  for (let s of [-1, 1]) {
    rod(g, M.iron, [0.082 * s, 0.55, 0], [0.157 * s, 1.134, 0], 0.017)
    bolt(g, 0.361 * s, 0.16, 0, 0.044, 'y')
  }
  const wire = [
    [-0.163, 1.14, 0],
    [-0.101, 1.038, 0],
    [0, 1.127, 0],
    [0.101, 1.038, 0],
    [0.163, 1.14, 0],
  ]
  cable(g, M.copper, wire, 0.019, 20)
  const lit = group(g, 0, 0, 0, 'lit')
  lit.visible = false
  lathe(
    lit,
    light,
    0,
    profile.map(([r, y]) => [r * 0.945, y - 0.014]),
  ).castShadow = false
  orb(lit, hot, 0, 1.133, 0, 0.37).scale.set(0.84, 0.9, 1.18)
  const rays = group(lit, 0, 1.153, 0, 'lampRays')
  const halo = new T.MeshBasicMaterial({
    map: paint(128, 128, (ctx) => {
      const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      gradient.addColorStop(0, '#fff7a7')
      gradient.addColorStop(0.38, '#ffe555ab')
      gradient.addColorStop(1, '#ffc61100')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 128, 128)
    }),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  plate(rays, halo, 0, 0, -0.15, 2.15, 2.15)
  for (let i = 0; i < 9; i++) {
    const ray = group(rays)
    ray.rotation.z = (i - 4) * 0.576
    cyl(ray, light, 0, 0.591, 0, 0.004, 0.214, 'y', 6, 0.048).castShadow = false
  }
}

function mixer(g) {
  box(g, M.gun, 0, 0.047, 0, 1.39, 0.094, 0.826, 0.047)
  box(g, enamel, 0, 0.134, 0, 1.495, 0.184, 0.879, 0.09)
  box(g, trim, 0.472, 0.298, 0, 0.474, 0.287, 0.64, 0.1)
  box(g, enamel, 0.52, 0.826, 0, 0.427, 1.15, 0.595, 0.15)
  box(g, enamel, 0, 1.399, 0, 1.498, 0.519, 0.771, 0.24)
  box(g, trim, 0, 1.376, 0, 1.5, 0.145, 0.776, 0.069)
  box(g, M.chrome, 0, 1.416, 0, 1.5, 0.049, 0.783, 0.024)
  for (let s of [-1, 1]) {
    cyl(g, M.gun, 0.511, 1.256, s * 0.315, 0.127, 0.121, 'z')
    cyl(g, M.chrome, 0.511, 1.256, s * 0.374, 0.086, 0.035, 'z')
    for (let i = 0; i < 4; i++) box(g, trim, 0.52, 0.63 + i * 0.09, 0.297 * s, 0.279, 0.041, 0.015)
  }
  const speed = group(g, 0.56, 1.14, 0.21, 'mixerSpeed')
  rod(speed, M.steel, [0, 0, 0], [0.116, -0.228, 0.122], 0.031)
  orb(speed, M.red, 0.116, -0.228, 0.122, 0.073)
  pilot(g, 0.505, 0.45, 0.289, 0.069)
  const x = -0.26
  cyl(g, M.iron, x, 0.245, 0, 0.287, 0.087)
  lathe(g, M.steel, x, [
    [0, 0.265],
    [0.226, 0.265],
    [0.302, 0.293],
    [0.372, 0.389],
    [0.446, 0.622],
    [0.466, 0.769],
    [0.452, 0.78],
    [0.425, 0.624],
    [0.35, 0.394],
    [0.275, 0.319],
    [0, 0.319],
  ])
  ring(g, M.chrome, x, 0.768, 0, 0.453, 0.028)
  const batter = standard(0xffda83, 0, 0.32)
  cyl(g, batter, x, 0.69, 0, 0.414, 0.022)
  const cream = group(g, x, 0.69, 0, 'cream')
  cream.visible = false
  // The uneven ring of batter rises around the orbiting beater.
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9
    const foam = orb(
      cream,
      i % 3 === 0 ? M.white : batter,
      Math.cos(a) * 0.305,
      0.07,
      Math.sin(a) * 0.305,
      0.13,
    )
    foam.scale.y = 1 + 0.41 * Math.sin(3 * a)
    if (i % 2 === 0) orb(cream, M.white, Math.cos(a) * 0.335, 0.27, Math.sin(a) * 0.335, 0.04)
  }
  cyl(g, M.gun, x, 1.12, 0, 0.245, 0.134)
  const whisk = group(g, x, 1.047, 0, 'whisk')
  cyl(whisk, M.chrome, 0, 0, 0, 0.173, 0.111)
  for (let j = 0; j < 2; j++) {
    const shaft = group(whisk, (j * 2 - 1) * 0.121, 0, 0)
    cyl(shaft, M.steel, 0, -0.134, 0, 0.038, 0.246)
    for (let i = 0; i < 3; i++) {
      const loop = group(shaft)
      loop.rotation.y = (i * PI) / 3
      cable(
        loop,
        M.chrome,
        [
          [0, -0.163, 0],
          [0.103, -0.291, 0],
          [0.095, -0.513, 0],
          [0, -0.556, 0],
          [-0.095, -0.513, 0],
          [-0.103, -0.291, 0],
          [0, -0.163, 0],
        ],
        0.013,
        20,
      )
    }
  }
}

function toggle(g) {
  box(g, M.gun, 0, 0.084, 0, 1, 0.168, 0.85, 0.063)
  box(g, yellow, 0, 0.18, 0, 0.984, 0.129, 0.842, 0.048)
  box(g, M.rubber, 0, 0.247, 0, 0.76, 0.044, 0.296)
  pilot(g, 0.326, 0.117, 0.411, 0.059)
  for (let s of [-1, 1]) {
    for (let k of [-1, 1]) bolt(g, 0.392 * k, 0.24, s * 0.299, 0.043, 'y')
    box(g, M.brass, 0, 0.334, 0.174 * s, 0.267, 0.208, 0.079)
    cyl(g, M.brass, 0, 0.43, 0.174 * s, 0.134, 0.079, 'z')
    cyl(g, M.iron, 0, 0.426, 0.213 * s, 0.072, 0.064, 'z', 6)
    box(g, s > 0 ? M.lime : M.red, s * 0.284, 0.251, 0, 0.146, 0.021, 0.224)
  }
  const handle = group(g, 0, 0.426, 0, 'lever')
  rod(handle, M.chrome, [0, 0, 0], [-0.273, 0.275, 0], 0.048)
  cyl(handle, M.red, -0.288, 0.29, 0, 0.119, 0.596, 'z')
  for (let s of [-1, 1]) {
    ring(handle, M.cherry, -0.288, 0.29, 0.236 * s, 0.115, 0.016, 'z')
  }
}

const builders = { motor, outlet, lamp, mixer, switch: toggle }
export function electric(g, type) {
  builders[type](g)
}
