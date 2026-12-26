import * as T from 'three'
import { mat as M, standard, paint } from './materials.js'
import { PI, group, mesh, box, cyl, ring, orb, bolt, rod, cable, plate } from './shapes.js'

const enamel = standard(0x04c237, 0.07, 0.43)
const trim = standard(0x004831, 0.15, 0.48)
const yellow = standard(0xffd407, 0.08, 0.54)
const crimson = standard(0xed170e, 0.1, 0.48)
const oxblood = standard(0x740821, 0.15, 0.47)
const ink = standard(0x10132d, 0.12, 0.5)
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
  cyl(g, ink, x, y, z, r * 1.36, 0.035, 'z', 18)
  cyl(g, trim, x, y, z + 0.02, r, 0.015, 'z', 18)
  const lens = group(g, x, y, z + 0.03, 'powerPilot')
  lens.visible = false
  cyl(lens, green, 0, 0, 0, r, 0.012, 'z', 18)
  cyl(lens, hot, -0.2 * r, 0.19 * r, 0.008, r * 0.36, 0.007, 'z', 12)
}

function lathe(g, material, x, profile) {
  const pts = profile.map(([r, y]) => new T.Vector2(r, y))
  return mesh(g, new T.LatheGeometry(pts, 40), material, x, 0, 0)
}

// Pressed sideplates with a narrow bevel that catches the light at game size.
function casting(g, material, x, y, z, depth, profile, bevel = 0.012) {
  const shape = new T.Shape(profile.map(([u, v]) => new T.Vector2(u, v)))
  return mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
    }),
    material,
    x,
    y,
    z - depth / 2,
  )
}

function motor(g) {
  // A single arched iron cradle flares out into the mounting lugs.
  casting(g, crimson, 0, 0, 0, 0.45, [
    [-0.64, 0.12],
    [-0.45, 0.61],
    [0.45, 0.61],
    [0.64, 0.12],
    [0.35, 0.12],
    [0.28, 0.29],
    [0.16, 0.346],
    [-0.16, 0.346],
    [-0.28, 0.29],
    [-0.35, 0.12],
  ])
  for (const side of [-1, 1]) {
    const x = side * 0.49
    box(g, ink, x, 0.045, 0, 0.4, 0.09, 0.96, 0.02)
    box(g, oxblood, x, 0.126, 0, 0.382, 0.103, 0.921, 0.026)
    box(g, M.brass, x, 0.133, 0.455, 0.307, 0.044, 0.024, 0)
    rod(g, oxblood, [x, 0.17, 0.222], [side * 0.373, 0.58, 0.228], 0.058)
    for (const z of [-0.339, 0.339]) bolt(g, x, 0.175, z, 0.064, 'y')
  }

  const drum = group(g, 0.053, 0.88, -0.059, 'motorHousing')
  cyl(drum, crimson, 0, 0, 0, 0.426, 1.16, 'x', 48)
  for (const side of [-1, 1]) {
    cyl(drum, ink, side * 0.51, 0, 0, 0.458, 0.094, 'x', 48)
    cyl(drum, M.brass, side * 0.51, 0, 0, 0.462, 0.046, 'x', 48)
    ring(drum, oxblood, side * 0.421, 0, 0, 0.429, 0.028, 'x')
    orb(drum, crimson, side * 0.57, 0, 0, 0.4).scale.x = 0.404
    cyl(drum, M.iron, side * 0.71, 0, 0, 0.193, 0.075, 'x')
    cyl(drum, M.chrome, side * 0.77, 0, 0, 0.112, 0.124, 'x')
    for (let j = 0; j < 12; j++) {
      const vent = group(drum)
      vent.rotation.x = (j * PI) / 6
      box(vent, M.gun, side * 0.687, 0.264, 0, 0.018, 0.108, 0.034, 0.008).rotation.z = side * 0.35
    }
  }
  // The three stamped cooling slots and the brass flash are separate
  // shapes so the markings still wrap the drum in the orbit camera.
  for (const side of [-1, 1]) {
    const face = group(drum)
    if (side < 0) face.rotation.y = PI
    for (let i = 0; i < 3; i++) {
      const angle = 0.27 + i * 0.254
      const slot = group(face)
      slot.rotation.x = -angle
      box(slot, oxblood, 0.104, 0, 0.425, 0.536, 0.075, 0.018, 0.007)
      box(slot, ink, 0.104, 0.005, 0.435, 0.48, 0.045, 0.009, 0)
      box(slot, M.copper, 0.104, 0.044, 0.439, 0.512, 0.022, 0.023, 0.007)
    }
    const flash = [
      [-0.054, 0.125],
      [0.115, 0.125],
      [0.015, 0.008],
      [0.105, 0.008],
      [-0.097, -0.195],
      [-0.043, -0.041],
      [-0.128, -0.041],
    ]
    const badge = group(face, 0.005, -0.094, 0.419)
    badge.rotation.x = 0.235
    casting(badge, ink, 0, -0.013, 0, 0.033, flash, 0.021)
    casting(badge, yellow, 0, 0, 0.043, 0.015, flash, 0.002)
  }
  box(drum, ink, 0.23, 0.482, -0.045, 0.433, 0.164, 0.31)
  box(drum, M.brass, 0.23, 0.529, -0.045, 0.457, 0.036, 0.338)
  pilot(g, 0.31, 0.803, 0.364, 0.094)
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
  ring(pulley, ink, 0, 0, 0, 0.35, 0.048, 'z')
  for (const z of [-0.041, 0.041]) ring(pulley, M.steel, 0, 0, z, 0.354, 0.028, 'z')
  for (let j = 0; j < 5; j++) {
    const spoke = group(pulley)
    spoke.rotation.z = (j * 2 * PI) / 5
    cyl(spoke, j === 0 ? yellow : M.chrome, 0, 0.216, 0, 0.04, 0.253, 'y', 8, 0.068)
  }
  cyl(pulley, yellow, 0, 0.323, 0.051, 0.075, 0.018, 'z', 18)
  cyl(pulley, ink, 0, 0.323, 0.065, 0.032, 0.01, 'z', 8)
  cyl(pulley, ink, 0, 0, 0, 0.153, 0.084, 'z')
  cyl(pulley, M.brass, 0, 0, 0.048, 0.117, 0.024, 'z', 6)
  cyl(pulley, ink, 0, 0, 0.063, 0.06, 0.015, 'z')
}

function outlet(g) {
  // A folded zinc back and a stamped, yellow porcelain face.
  box(g, ink, 0, 0.675, -0.035, 1, 1.35, 0.34, 0.03)
  box(g, M.copper, 0, 0.677, 0.056, 0.964, 1.296, 0.185, 0.016)
  box(g, yellow, 0, 0.698, 0.123, 0.895, 1.217, 0.083, 0.019)
  box(g, M.white, 0, 1.29, 0.165, 0.864, 0.031, 0.014, 0)
  box(g, M.white, -0.433, 0.708, 0.165, 0.027, 1.155, 0.014, 0)
  pilot(g, 0.351, 0.675, 0.17, 0.087)
  bolt(g, -0.339, 0.675, 0.165, 0.072, 'z', M.chrome)
  const live = group(g, 0, 0.675, 0.201, 'socketPower')
  live.visible = false
  for (const s of [-1, 1]) {
    ring(live, green, 0, s * 0.299, 0, 0.264, 0.034, 'z')
    const face = group(g, 0, 0.675 + s * 0.299, 0.18)
    cyl(face, ink, 0, 0, -0.008, 0.287, 0.046, 'z')
    cyl(face, M.steel, 0, 0, 0.016, 0.242, 0.011, 'z')
    cyl(face, M.white, 0, -0.013, 0.024, 0.216, 0.01, 'z')
    for (const k of [-1, 1]) {
      box(face, ink, k * 0.092, 0.052, 0.033, 0.077, k === -1 ? 0.179 : 0.149, 0.01, 0)
      cyl(g, M.copper, 0.359 * k, 0.675 + 0.5 * s, 0.164, 0.043, 0.011, 'z', 8)
    }
    cyl(face, ink, 0, -0.11, 0.033, 0.066, 0.01, 'z', 20)
    box(face, ink, 0, -0.137, 0.032, 0.132, 0.062, 0.01, 0)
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
  // Turned lips, a swan neck and a horizontally spun motor shell echo
  // the streamline shape of an old counter-top mixer.
  cyl(g, ink, 0, 0.04, 0, 0.434, 0.08, 'y', 44).scale.x = 1.63
  lathe(g, enamel, 0, [
    [0.416, 0.059],
    [0.454, 0.082],
    [0.462, 0.117],
    [0.453, 0.158],
    [0.396, 0.214],
    [0, 0.214],
  ]).scale.x = 1.62
  ring(g, trim, 0, 0.111, 0, 0.444, 0.019).scale.x = 1.61
  lathe(g, enamel, 0.474, [
    [0.271, 0.115],
    [0.27, 0.283],
    [0.232, 0.391],
    [0.188, 0.536],
    [0.16, 0.771],
    [0.178, 0.95],
    [0.227, 1.093],
    [0.254, 1.32],
  ]).scale.z = 1.32
  cyl(g, trim, 0.474, 0.245, 0, 0.272, 0.062).scale.z = 1.33
  for (let i = 0; i < 3; i++) ring(g, trim, 0.474, 0.655 + 0.094 * i, 0, 0.167, 0.021).scale.y = 1.305
  const head = group(g, 0, 1.382, 0)
  head.rotation.z = -PI / 2
  head.scale.z = 1.365
  lathe(head, enamel, 0, [
    [0, -0.747],
    [0.147, -0.734],
    [0.22, -0.669],
    [0.259, -0.53],
    [0.277, -0.258],
    [0.268, 0.286],
    [0.233, 0.542],
    [0.18, 0.689],
    [0.094, 0.739],
    [0, 0.749],
  ])
  cyl(head, trim, 0, -0.564, 0, 0.265, 0.075)
  cyl(head, M.chrome, 0, -0.568, 0, 0.267, 0.034)
  cyl(head, trim, 0, 0.39, 0, 0.262, 0.071)
  cyl(head, M.chrome, 0, 0.39, 0, 0.267, 0.029)
  for (const s of [-1, 1]) {
    const cover = group(g, 0, 1.382, 0)
    if (s < 0) cover.rotation.y = PI
    const u = s > 0 ? 1 : -1
    box(cover, trim, -u * 0.11, 0, 0.352, 0.684, 0.125, 0.051, 0.021)
    box(cover, M.chrome, -u * 0.11, 0.035, 0.38, 0.611, 0.039, 0.013, 0)
    for (let i = 0; i < 3; i++) {
      box(
        cover,
        ink,
        u * (0.481 + i * 0.068),
        0.021,
        0.327 - i * 0.017,
        0.042,
        0.149,
        0.029,
        0.007,
      ).rotation.z = -0.33 * u
    }
    cyl(g, ink, 0.51, 1.201, s * 0.292, 0.142, 0.145, 'z')
    cyl(g, M.chrome, 0.51, 1.201, s * 0.365, 0.091, 0.037, 'z', 8)
  }
  const speed = group(g, 0.51, 1.201, 0.381, 'mixerSpeed')
  rod(speed, ink, [0, 0, 0], [0.136, -0.245, 0], 0.036)
  orb(speed, crimson, 0.136, -0.245, 0, 0.089)
  pilot(g, 0.474, 0.462, 0.267, 0.072)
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
  ring(g, ink, x, 0.715, 0, 0.458, 0.023)
  ring(g, M.chrome, x, 0.769, 0, 0.455, 0.031)
  ring(g, M.iron, x, 0.37, 0, 0.353, 0.028)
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
  cyl(g, trim, x, 1.12, 0, 0.22, 0.139, 'y', 36, 0.264)
  const whisk = group(g, x, 1.047, 0, 'whisk')
  cyl(whisk, M.chrome, 0, 0, 0, 0.173, 0.111)
  for (let j = 0; j < 2; j++) {
    const shaft = group(whisk, (j * 2 - 1) * 0.121, 0, 0)
    cyl(shaft, M.iron, 0, -0.134, 0, 0.047, 0.246)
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
  box(g, ink, 0, 0.109, 0, 1, 0.218, 0.85, 0.025)
  box(g, M.copper, 0, 0.136, 0, 0.946, 0.149, 0.849, 0.014)
  box(g, yellow, 0, 0.196, 0, 0.984, 0.106, 0.842, 0.022)
  box(g, M.rubber, 0, 0.249, 0, 0.76, 0.044, 0.296)
  cyl(g, M.brass, -0.298, 0.131, 0.418, 0.099, 0.021, 'z', 12)
  cyl(g, ink, -0.298, 0.131, 0.424, 0.061, 0.014, 'z')
  pilot(g, 0.326, 0.117, 0.397, 0.074)
  for (const s of [-1, 1]) {
    for (let k of [-1, 1]) bolt(g, 0.392 * k, 0.24, s * 0.299, 0.043, 'y')
    casting(g, M.brass, 0, 0.239, s * 0.174, 0.059, [
      [-0.207, 0],
      [0.207, 0],
      [0.117, 0.216],
      [-0.117, 0.216],
    ])
    cyl(g, ink, 0, 0.426, 0.184 * s, 0.132, 0.071, 'z')
    cyl(g, M.brass, 0, 0.426, 0.226 * s, 0.091, 0.049, 'z', 6)
    box(g, ink, 0, 0.426, 0.252 * s, 0.136, 0.029, 0.017, 0).rotation.z = 0.42
    box(g, s > 0 ? enamel : crimson, s * 0.284, 0.277, 0, 0.129, 0.047, 0.224)
  }
  const handle = group(g, 0, 0.426, 0, 'lever')
  for (const s of [-1, 1]) {
    rod(handle, ink, [0, 0, s * 0.075], [-0.288, 0.284, s * 0.075], 0.059)
    rod(handle, M.chrome, [-0.031, 0.024, s * 0.123], [-0.279, 0.272, s * 0.123], 0.032)
    cyl(handle, oxblood, -0.288, 0.284, 0.292 * s, 0.139, 0.077, 'z')
    cyl(handle, crimson, -0.288, 0.284, 0.338 * s, 0.112, 0.031, 'z')
    orb(handle, M.white, -0.329, 0.329, 0.354 * s, 0.035)
  }
  cyl(handle, crimson, -0.288, 0.284, 0, 0.116, 0.548, 'z')
}

const builders = { motor, outlet, lamp, mixer, switch: toggle }
export function electric(g, type) {
  builders[type](g)
}
