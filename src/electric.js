import * as T from 'three'
import { mat as M, standard, paint } from './materials.js'
import { PI, group, mesh, box, cyl, ring, orb, bolt, rod, cable, plate } from './shapes.js'

const enamel = standard(0x00e400, 0.04, 0.32)
const trim = standard(0x007d00, 0.09, 0.41)
const yellow = standard(0xf3cb00, 0.08, 0.47)
const crimson = standard(0xe80807, 0.07, 0.34)
const oxblood = standard(0x840405, 0.14, 0.47)
const ink = standard(0x10132d, 0.12, 0.5)
const glass = new T.MeshPhysicalMaterial({
  color: 0xbbebff,
  roughness: 0.1,
  metalness: 0.03,
  clearcoat: 1,
  opacity: 0.32,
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
  for (const x of [-0.136, 0.411]) {
    casting(g, oxblood, x, 0, 0, 0.53, [
      [-0.073, 0.09],
      [-0.1, 0.442],
      [0.071, 0.442],
      [0.105, 0.09],
    ])
    box(g, ink, x + 0.024, 0.042, 0, 0.231, 0.084, 0.725)
    box(g, crimson, x + 0.024, 0.095, 0, 0.225, 0.083, 0.716)
    bolt(g, x + 0.024, 0.185, 0.273, 0.056)
  }

  const drum = group(g, 0, 0.88, -0.05, 'motorHousing')
  const body = group(drum, 0, -0.046, 0)
  body.scale.y = 1.12
  cyl(body, crimson, 0.16, 0, 0, 0.49, 0.852, 'x', 40)
  for (const side of [-1, 1]) {
    const x = 0.16 + side * 0.426
    orb(body, crimson, x, 0, 0, 0.488).scale.x = 0.383
    cyl(body, oxblood, x, 0, 0, 0.504, 0.055, 'x', 40)
    ring(body, side < 0 ? M.brass : M.red, x, 0, 0, 0.493, 0.025, 'x')
  }
  // Blue end cap and a silver bearing at the far end of the rotor.
  cyl(body, M.blue, 0.737, 0, 0, 0.338, 0.092, 'x', 32, 0.411)
  cyl(body, ink, 0.789, 0, 0, 0.161, 0.046, 'x')
  cyl(body, M.chrome, 0.849, 0, 0, 0.096, 0.102, 'x')
  // Space the gold cooling ribs around the black collar so the stripes
  // remain distinct even with the whole motor reduced to 24 pixels.
  cyl(body, ink, 0.024, 0, 0, 0.503, 0.414, 'x', 48)
  for (let i = 0; i < 16; i++) {
    const rib = group(body)
    rib.rotation.x = ((i + 0.5) * PI) / 8
    box(rib, yellow, 0.024, 0, 0.504, 0.315, 0.092, 0.034, 0.009)
  }
  for (const x of [0.173, 0.393]) {
    cyl(drum, ink, x, 0.507, 0, 0.098, 0.088)
    cyl(drum, M.brass, x, 0.575, 0, 0.075, 0.084)
    cyl(drum, x < 0.2 ? M.red : M.chrome, x, 0.635, 0, 0.081, 0.048)
  }
  cable(
    drum,
    yellow,
    [
      [-0.24, 0.395, 0.088],
      [-0.198, 0.59, 0.078],
      [-0.045, 0.634, 0.065],
      [0.17, 0.585, 0],
    ],
    0.028,
    12,
  )
  pilot(g, 0.419, 1.101, 0.399, 0.078)

  // Keep the wheel concentric with the belt path through the silver boss.
  cyl(g, M.gun, -0.49, 0.88, 0.129, 0.216, 0.432, 'z')
  cyl(g, M.steel, -0.442, 0.88, 0, 0.184, 0.317, 'x')
  const pulley = group(g, -0.49, 0.88, 0.427, 'pulley')
  ring(pulley, ink, 0, 0, 0, 0.351, 0.052, 'z')
  for (const z of [-0.041, 0.041]) ring(pulley, M.steel, 0, 0, z, 0.346, 0.042, 'z')
  for (let j = 0; j < 4; j++) {
    const spoke = group(pulley)
    spoke.rotation.z = (j * PI) / 2
    cyl(spoke, M.chrome, 0, 0.216, 0, 0.049, 0.253, 'y', 8, 0.074)
  }
  cyl(pulley, ink, 0, 0.337, 0.082, 0.044, 0.012, 'z', 8)
  cyl(pulley, ink, 0, 0, 0, 0.159, 0.095, 'z')
  cyl(pulley, M.steel, 0, 0, 0.05, 0.129, 0.041, 'z', 6)
  cyl(pulley, ink, 0, 0, 0.074, 0.067, 0.015, 'z')
}

function outlet(g) {
  // One side of the gold faceplate holds a master switch. The other
  // side has two recessed sockets, each with its own plug location.
  box(g, ink, 0, 0.675, -0.035, 1, 1.35, 0.34, 0.012)
  box(g, M.copper, 0, 0.674, 0.056, 0.952, 1.297, 0.185, 0.014)
  box(g, yellow, 0, 0.684, 0.125, 0.896, 1.239, 0.083, 0.014)
  box(g, M.white, -0.006, 1.28, 0.165, 0.864, 0.051, 0.014, 0)
  box(g, M.white, -0.431, 0.698, 0.165, 0.041, 1.183, 0.014, 0)
  const rocker = group(g, -0.247, 0.675, 0.166)
  box(rocker, M.copper, 0, 0, 0, 0.228, 0.558, 0.042)
  box(rocker, ink, 0, 0, 0.015, 0.157, 0.443, 0.034, 0)
  box(rocker, M.white, 0, 0.11, 0.037, 0.153, 0.214, 0.034, 0)
  for (const s of [-1, 1]) bolt(rocker, 0, s * 0.406, 0, 0.048, 'z', M.brass)
  const live = group(g, 0.166, 0.675, 0.201, 'socketPower')
  live.visible = false
  box(live, ink, -0.413, 0.11, 0.019, 0.155, 0.217, 0.009, 0)
  box(live, green, -0.413, -0.11, 0.005, 0.153, 0.214, 0.034, 0)
  for (const s of [-1, 1]) {
    ring(live, green, 0, s * 0.299, 0, 0.233, 0.034, 'z')
    const face = group(g, 0.166, 0.675 + s * 0.299, 0.18)
    cyl(face, M.copper, 0, 0, -0.008, 0.244, 0.042, 'z')
    cyl(face, M.white, 0, 0, 0.012, 0.208, 0.012, 'z')
    cyl(face, yellow, 0, 0, 0.019, 0.176, 0.008, 'z')
    for (const k of [-1, 1]) {
      box(face, ink, k * 0.079, 0.038, 0.027, 0.066, k < 0 ? 0.16 : 0.132, 0.01, 0)
    }
    cyl(face, ink, 0, -0.104, 0.027, 0.054, 0.01, 'z', 16)
    box(face, ink, 0, -0.117, 0.027, 0.108, 0.052, 0.01, 0)
    cyl(g, M.iron, 0.166, 0.675 + s * 0.299, -0.202, 0.202, 0.014, 'z')
  }
}

function lamp(g) {
  cyl(g, M.iron, 0, 0.06, 0, 0.49, 0.12, 'y', 48)
  ring(g, M.chrome, 0, 0.114, 0, 0.452, 0.036)
  cyl(g, M.white, 0, 0.179, 0, 0.292, 0.118, 'y', 48, 0.418)
  cyl(g, ink, 0, 0.323, 0, 0.27, 0.212, 'y', 40)
  ring(g, yellow, 0, 0.31, 0, 0.266, 0.039)
  cyl(g, M.brass, 0, 0.49, 0, 0.218, 0.147)
  for (let i = 0; i < 3; i++) ring(g, M.chrome, 0, 0.416 + i * 0.067, 0, 0.221, 0.026)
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
  // An opaque glint keeps the unlit glass legible against the blue board.
  const glint = orb(g, hot, -0.245, 1.377, 0.271, 0.072)
  glint.scale.set(0.69, 1.86, 0.48)
  glint.rotation.z = -0.68
  glint.castShadow = false
  for (let s of [-1, 1]) {
    rod(g, ink, [0.068 * s, 0.55, 0], [0.17 * s, 1.145, 0], 0.027)
    bolt(g, 0.361 * s, 0.16, 0, 0.044, 'y')
  }
  const wire = [
    [-0.163, 1.14, 0],
    [-0.101, 1.038, 0],
    [0, 1.127, 0],
    [0.101, 1.038, 0],
    [0.163, 1.14, 0],
  ]
  cable(g, M.copper, wire, 0.032, 20)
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
  // The curved column stands to the left of an open silver mixing bowl.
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
  lathe(g, enamel, -0.474, [
    [0.271, 0.115],
    [0.27, 0.283],
    [0.232, 0.391],
    [0.188, 0.536],
    [0.16, 0.771],
    [0.178, 0.95],
    [0.227, 1.093],
    [0.204, 1.18],
    [0, 1.18],
  ]).scale.z = 1.32
  cyl(g, trim, -0.474, 0.245, 0, 0.272, 0.062).scale.z = 1.33
  cyl(g, ink, -0.52, 0.243, 0.335, 0.08, 0.063, 'z')
  pilot(g, -0.474, 0.462, 0.267, 0.067)
  const head = group(g, 0, 1.219, 0)
  head.rotation.z = -PI / 2
  head.scale.z = 1.42
  lathe(head, enamel, 0, [
    [0, -0.655],
    [0.079, -0.641],
    [0.147, -0.572],
    [0.189, -0.469],
    [0.213, -0.308],
    [0.222, 0.117],
    [0.225, 0.377],
    [0, 0.377],
  ])
  cyl(head, ink, 0, -0.529, 0, 0.177, 0.047)
  cyl(head, M.chrome, 0, -0.553, 0, 0.167, 0.045)
  cyl(head, ink, 0, 0.362, 0, 0.239, 0.077)
  cyl(head, M.steel, 0, 0.447, 0, 0.241, 0.143)
  cyl(head, M.chrome, 0, 0.5, 0, 0.252, 0.045)
  // Raised, curved carrying handle with sky visible between it and the head.
  cable(
    g,
    M.steel,
    [
      [0.449, 1.364, 0],
      [0.428, 1.581, 0],
      [0.221, 1.603, 0],
      [-0.179, 1.601, 0],
      [-0.391, 1.535, 0],
    ],
    0.052,
    20,
  )
  for (const s of [-1, 1]) {
    const z = s * 0.301
    box(g, trim, -0.035, 1.224, z, 0.7, 0.107, 0.023, 0).rotation.z = -0.04
    box(g, M.white, -0.035, 1.26, z + 0.014 * s, 0.673, 0.041, 0.015, 0).rotation.z = -0.04
    cyl(g, ink, -0.39, 1.052, s * 0.223, 0.107, 0.096, 'z')
    cyl(g, M.steel, -0.39, 1.052, s * 0.278, 0.073, 0.03, 'z', 8)
  }
  const speed = group(g, 0.446, 1.222, 0.347, 'mixerSpeed')
  cyl(speed, ink, 0, 0, 0, 0.076, 0.047, 'z')
  rod(speed, M.iron, [0, 0, 0], [0.16, -0.061, 0], 0.046)
  orb(speed, crimson, 0.16, -0.061, 0, 0.094)
  orb(speed, yellow, 0.18, -0.033, 0.075, 0.033)
  const x = 0.26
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
  box(g, ink, 0, 0.038, 0, 1, 0.076, 0.85, 0.015)
  box(g, M.copper, 0, 0.117, 0, 0.969, 0.104, 0.802, 0.014)
  box(g, yellow, 0, 0.187, 0, 0.984, 0.124, 0.842, 0.018)
  box(g, M.rubber, 0, 0.249, 0, 0.76, 0.044, 0.296)
  cyl(g, M.brass, -0.298, 0.131, 0.418, 0.099, 0.021, 'z', 12)
  cyl(g, ink, -0.298, 0.131, 0.424, 0.061, 0.014, 'z')
  pilot(g, 0.326, 0.136, 0.423, 0.082)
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
